package app.theultimatewhiteboard;

import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.provider.OpenableColumns;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;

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
