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
        MotionEvent clean = withoutPenButton(event);
        return super.dispatchTouchEvent(clean == null ? event : clean);
    }

    // con el lápiz en el aire (hover) los eventos llegan por acá
    @Override
    public boolean dispatchGenericMotionEvent(MotionEvent event) {
        MotionEvent clean = withoutPenButton(event);
        return super.dispatchGenericMotionEvent(clean == null ? event : clean);
    }

    /**
     * Avisa a la página si el botón del S Pen está apretado y le saca el botón al evento: con el botón puesto,
     * el WebView no lo trata como un toque de lápiz común y la goma no borra. null = dejar el evento como está.
     */
    private MotionEvent withoutPenButton(MotionEvent event) {
        if (event.getPointerCount() == 0 || event.getToolType(0) != MotionEvent.TOOL_TYPE_STYLUS) {
            return null;
        }
        int buttons = MotionEvent.BUTTON_STYLUS_PRIMARY | MotionEvent.BUTTON_SECONDARY;
        boolean pressed = (event.getButtonState() & buttons) != 0;
        int action = event.getAction();
        // One UI viejo manda el toque con el botón como acciones propias (211–214)
        if (action >= 211 && action <= 214) {
            pressed = true;
            int[] normal = { MotionEvent.ACTION_DOWN, MotionEvent.ACTION_UP, MotionEvent.ACTION_MOVE, MotionEvent.ACTION_CANCEL };
            action = normal[action - 211];
        }
        if (pressed != penButton) {
            penButton = pressed;
            bridge.getWebView().evaluateJavascript("window.__tuwPenButton=" + pressed, null);
        }
        if (!pressed) {
            return null;
        }
        // "apretar/soltar botón" no es un movimiento: se deja pasar como movimiento en el aire
        if (action == MotionEvent.ACTION_BUTTON_PRESS || action == MotionEvent.ACTION_BUTTON_RELEASE) {
            action = MotionEvent.ACTION_HOVER_MOVE;
        }
        int count = event.getPointerCount();
        MotionEvent.PointerProperties[] props = new MotionEvent.PointerProperties[count];
        MotionEvent.PointerCoords[] coords = new MotionEvent.PointerCoords[count];
        for (int i = 0; i < count; i++) {
            props[i] = new MotionEvent.PointerProperties();
            coords[i] = new MotionEvent.PointerCoords();
            event.getPointerProperties(i, props[i]);
            event.getPointerCoords(i, coords[i]);
        }
        return MotionEvent.obtain(
            event.getDownTime(), event.getEventTime(), action, count, props, coords, event.getMetaState(), 0,
            event.getXPrecision(), event.getYPrecision(), event.getDeviceId(), event.getEdgeFlags(),
            event.getSource(), event.getFlags()
        );
    }
}
