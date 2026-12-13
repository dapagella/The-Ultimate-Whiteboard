package app.theultimatewhiteboard;

import android.os.Bundle;
import android.view.MotionEvent;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    private boolean penButton = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(TuwNativePlugin.class);
        super.onCreate(savedInstanceState);
        // nada queda debajo de la barra de estado, la de navegación ni el teclado
        ViewCompat.setOnApplyWindowInsetsListener(findViewById(android.R.id.content), (view, insets) -> {
            Insets bars = insets.getInsets(
                WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout() | WindowInsetsCompat.Type.ime()
            );
            view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            return WindowInsetsCompat.CONSUMED;
        });
    }

    @Override
    public boolean dispatchTouchEvent(MotionEvent event) {
        readPenButton(event);
        return super.dispatchTouchEvent(event);
    }

    // con el lápiz en el aire (hover) los eventos llegan por acá
    @Override
    public boolean dispatchGenericMotionEvent(MotionEvent event) {
        readPenButton(event);
        return super.dispatchGenericMotionEvent(event);
    }

    // El WebView no le cuenta a la página que el botón del S Pen está apretado: se le avisa a mano.
    private void readPenButton(MotionEvent event) {
        if (event.getPointerCount() == 0 || event.getToolType(0) != MotionEvent.TOOL_TYPE_STYLUS) {
            return;
        }
        boolean pressed =
            (event.getButtonState() & (MotionEvent.BUTTON_STYLUS_PRIMARY | MotionEvent.BUTTON_SECONDARY)) != 0;
        // One UI viejo manda el toque con el botón como acciones propias (211–214)
        int action = event.getActionMasked();
        if (action >= 211 && action <= 214) {
            pressed = true;
            int[] normal = { MotionEvent.ACTION_DOWN, MotionEvent.ACTION_UP, MotionEvent.ACTION_MOVE, MotionEvent.ACTION_CANCEL };
            event.setAction(normal[action - 211]);
        }
        if (pressed != penButton) {
            penButton = pressed;
            bridge.getWebView().evaluateJavascript("window.__tuwPenButton=" + pressed, null);
        }
    }
}
