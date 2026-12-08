package app.theultimatewhiteboard;

import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.provider.OpenableColumns;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.tasks.Tasks;
import com.google.mlkit.common.model.DownloadConditions;
import com.google.mlkit.common.model.RemoteModelManager;
import com.google.mlkit.vision.digitalink.DigitalInkRecognition;
import com.google.mlkit.vision.digitalink.DigitalInkRecognitionModel;
import com.google.mlkit.vision.digitalink.DigitalInkRecognitionModelIdentifier;
import com.google.mlkit.vision.digitalink.DigitalInkRecognizer;
import com.google.mlkit.vision.digitalink.DigitalInkRecognizerOptions;
import com.google.mlkit.vision.digitalink.Ink;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.TimeUnit;
import org.json.JSONArray;

/** Lo que la app web no puede hacer sola: instalar un APK nuevo y leer un archivo que viene de otra app. */
@CapacitorPlugin(name = "TuwNative")
public class TuwNativePlugin extends Plugin {

    private static final String RELEASES = "https://github.com/dapagella/The-Ultimate-Whiteboard/releases/download/";
    private static final int MAX_SHEET_BYTES = 50 * 1024 * 1024;

    @PluginMethod
    public void installApk(PluginCall call) {
        String url = call.getString("url", "");
        if (!url.startsWith(RELEASES)) {
            call.reject("Dirección de descarga no válida.");
            return;
        }
        if (Build.VERSION.SDK_INT >= 26 && !getContext().getPackageManager().canRequestPackageInstalls()) {
            Uri app = Uri.parse("package:" + getContext().getPackageName());
            getActivity().startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, app));
            call.reject("Activá \"Permitir de esta fuente\", volvé y tocá Actualizar otra vez.");
            return;
        }
        new Thread(() -> {
            try {
                File apk = new File(getContext().getCacheDir(), "update.apk");
                HttpURLConnection con = (HttpURLConnection) new URL(url).openConnection();
                con.setConnectTimeout(20000);
                con.setReadTimeout(30000);
                if (con.getResponseCode() != 200) {
                    throw new IOException("HTTP " + con.getResponseCode());
                }
                long total = con.getContentLengthLong();
                try (InputStream in = con.getInputStream(); OutputStream out = new FileOutputStream(apk)) {
                    byte[] buf = new byte[65536];
                    long done = 0;
                    int last = -1;
                    for (int n; (n = in.read(buf)) > 0; ) {
                        out.write(buf, 0, n);
                        done += n;
                        int percent = total > 0 ? (int) (done * 100 / total) : 0;
                        if (percent != last) {
                            last = percent;
                            notifyListeners("progress", new JSObject().put("percent", percent));
                        }
                    }
                }
                Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", apk);
                Intent install = new Intent(Intent.ACTION_VIEW)
                    .setDataAndType(uri, "application/vnd.android.package-archive")
                    .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(install);
                call.resolve();
            } catch (Exception e) {
                call.reject("No se pudo descargar la actualización. Revisá internet y probá de nuevo.");
            }
        }).start();
    }

    /** Letra a mano → texto con ML Kit. La primera vez baja el modelo en español (necesita internet). */
    @PluginMethod
    public void recognizeInk(PluginCall call) {
        JSArray lines = call.getArray("lines");
        new Thread(() -> {
            try {
                DigitalInkRecognitionModelIdentifier id = DigitalInkRecognitionModelIdentifier.fromLanguageTag("es-AR");
                if (id == null) id = DigitalInkRecognitionModelIdentifier.fromLanguageTag("es-ES");
                DigitalInkRecognitionModel model = DigitalInkRecognitionModel.builder(id).build();
                RemoteModelManager models = RemoteModelManager.getInstance();
                if (!Tasks.await(models.isModelDownloaded(model))) {
                    Tasks.await(models.download(model, new DownloadConditions.Builder().build()), 90, TimeUnit.SECONDS);
                }
                JSArray text = new JSArray();
                try (DigitalInkRecognizer recognizer = DigitalInkRecognition.getClient(DigitalInkRecognizerOptions.builder(model).build())) {
                    for (int i = 0; i < lines.length(); i++) {
                        JSONArray line = lines.getJSONArray(i);
                        Ink.Builder ink = Ink.builder();
                        for (int s = 0; s < line.length(); s++) {
                            JSONArray points = line.getJSONArray(s);
                            Ink.Stroke.Builder stroke = Ink.Stroke.builder();
                            for (int p = 0; p < points.length(); p++) {
                                JSONArray xy = points.getJSONArray(p);
                                stroke.addPoint(Ink.Point.create((float) xy.getDouble(0), (float) xy.getDouble(1)));
                            }
                            ink.addStroke(stroke.build());
                        }
                        text.put(Tasks.await(recognizer.recognize(ink.build()), 30, TimeUnit.SECONDS).getCandidates().get(0).getText());
                    }
                }
                call.resolve(new JSObject().put("text", text));
            } catch (Exception e) {
                call.reject("No se pudo reconocer la letra. La primera vez hace falta internet para bajar el español.");
            }
        }).start();
    }

    @PluginMethod
    public void readSharedFile(PluginCall call) {
        try {
            Uri uri = Uri.parse(call.getString("uri", ""));
            // solo content:// (así ninguna app puede hacernos leer nuestros propios archivos por ruta)
            if (!"content".equals(uri.getScheme())) {
                call.reject("Archivo no válido.");
                return;
            }
            String name = "";
            try (Cursor c = getContext().getContentResolver().query(uri, null, null, null, null)) {
                if (c != null && c.moveToFirst()) {
                    int i = c.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                    if (i >= 0) name = c.getString(i);
                }
            }
            ByteArrayOutputStream bytes = new ByteArrayOutputStream();
            try (InputStream in = getContext().getContentResolver().openInputStream(uri)) {
                byte[] buf = new byte[65536];
                for (int n; (n = in.read(buf)) > 0; ) {
                    bytes.write(buf, 0, n);
                    if (bytes.size() > MAX_SHEET_BYTES) throw new IOException("demasiado grande");
                }
            }
            call.resolve(new JSObject().put("name", name).put("content", bytes.toString("UTF-8")));
        } catch (Exception e) {
            call.reject("No se pudo leer el archivo.");
        }
    }
}
