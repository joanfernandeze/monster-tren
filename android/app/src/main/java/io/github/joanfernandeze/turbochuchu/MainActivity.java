package io.github.joanfernandeze.turbochuchu;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.DisplayCutout;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.TextView;
import android.window.OnBackInvokedDispatcher;

import androidx.webkit.WebViewAssetLoader;

/**
 * El juego a pantalla completa. Los archivos van dentro de la app (assets/www) y se sirven desde una
 * dirección interna; la página no puede salir a internet ni abrir otras.
 */
public class MainActivity extends Activity {
    private static final String HOST = WebViewAssetLoader.DEFAULT_DOMAIN;
    private static final String START = "https://" + HOST + "/www/index.html";
    /** Únicas páginas que la zona de padres puede abrir en el navegador. */
    private static final String PAGES = "https://joanfernandeze.github.io/monster-tren/";
    /** El nombre de la app en Google Play (el de publicación, también en las pruebas). */
    private static final String APP = "io.github.joanfernandeze.turbochuchu";
    private static final long AWAKE_MS = 5 * 60 * 1000;

    private WebView web;
    private Shop shop;
    private volatile String insets = "0,0,0,0";
    private final Runnable letSleep = () -> getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.layoutInDisplayCutoutMode = Build.VERSION.SDK_INT >= 30
                    ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
                    : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(lp);
        }
        shop = new Shop(this, this::send);
        start();
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
        }
    }

    private void start() {
        try {
            web = new WebView(this);
        } catch (RuntimeException e) {
            // Sin WebView (se está actualizando o está desactivado): se dice y no se cierra de golpe.
            TextView t = new TextView(this);
            t.setText(R.string.old_webview);
            t.setTextSize(20);
            t.setPadding(80, 80, 80, 80);
            t.setTextColor(Color.BLACK);
            setContentView(t);
            return;
        }
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);
        web.setBackgroundColor(getColor(R.color.cielo));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        web.setHapticFeedbackEnabled(false);
        web.setLongClickable(false);
        web.setOnLongClickListener(v -> true);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true); // el progreso se guarda aquí, en el aparato
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setSupportZoom(false);
        s.setTextZoom(100);

        WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .addPathHandler("/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                WebResourceResponse res = loader.shouldInterceptRequest(r.getUrl());
                // Lo que no esté en la app no se busca fuera.
                return res != null ? res : new WebResourceResponse("text/plain", "utf-8", 404, "Not found", null, null);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return !HOST.equals(r.getUrl().getHost());
            }

            @Override
            public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                // El sistema ha cerrado la página (por falta de memoria): se vuelve a cargar.
                ((ViewGroup) v.getParent()).removeView(v);
                v.destroy();
                start();
                return true;
            }
        });
        web.addJavascriptInterface(new Bridge(), "TurboApp");
        web.setOnApplyWindowInsetsListener((v, in) -> {
            readInsets(in);
            return v.onApplyWindowInsets(in);
        });
        setContentView(web);
        web.requestFocus();
        fullscreen();
        web.loadUrl(START);
    }

    /** Lo que el juego puede pedir a la app. Llega por otro hilo. */
    private final class Bridge {
        @JavascriptInterface
        public String version() {
            return BuildConfig.VERSION_NAME;
        }

        @JavascriptInterface
        public boolean debug() {
            return BuildConfig.DEBUG;
        }

        /** ¿Lleva esta versión «Invítame a un café»? */
        @JavascriptInterface
        public boolean cafes() {
            return Shop.CAFES;
        }

        /** Hueco de la cámara: izquierda, arriba, derecha y abajo, en píxeles de la página. */
        @JavascriptInterface
        public String insets() {
            return insets;
        }

        @JavascriptInterface
        public void ready() {
            runOnUiThread(shop::ready);
        }

        @JavascriptInterface
        public void refresh() {
            runOnUiThread(shop::refresh);
        }

        @JavascriptInterface
        public void buy(String id) {
            runOnUiThread(() -> shop.buy(id));
        }

        @JavascriptInterface
        public void open(String url) {
            if (url == null || !url.startsWith(PAGES)) return;
            runOnUiThread(() -> launch(new Intent(Intent.ACTION_VIEW, Uri.parse(url))));
        }

        /** La ficha del juego en Google Play (o en el navegador, si no hay tienda). */
        @JavascriptInterface
        public void rate() {
            runOnUiThread(() -> {
                Intent store = new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=" + APP)).setPackage("com.android.vending");
                if (!launch(store)) launch(new Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/apps/details?id=" + APP)));
            });
        }

        @JavascriptInterface
        public void share(String text) {
            if (text == null) return;
            Intent send = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text);
            runOnUiThread(() -> launch(Intent.createChooser(send, null)));
        }
    }

    /** Abre otra app. Devuelve false si no hay ninguna que sepa hacerlo. */
    private boolean launch(Intent i) {
        try {
            startActivity(i);
            return true;
        } catch (ActivityNotFoundException e) {
            return false;
        }
    }

    /** Avisa al juego (ver js/bridge.js). json ya viene bien formado. */
    private void send(String json) {
        runOnUiThread(() -> {
            if (web != null) web.evaluateJavascript("window.turboEvent&&window.turboEvent(" + json + ")", null);
        });
    }

    /** Botón o gesto de atrás: lo decide el juego (pausa, volver...). En la portada, sale de la app. */
    private void back() {
        if (web == null) {
            finish();
            return;
        }
        web.evaluateJavascript("window.turboBack?window.turboBack():'exit'", r -> {
            if ("\"exit\"".equals(r)) moveTaskToBack(true);
        });
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        back(); // Android 12 y anteriores
    }

    @Override
    public boolean dispatchTouchEvent(MotionEvent e) {
        if (e.getActionMasked() == MotionEvent.ACTION_DOWN) stayAwake();
        return super.dispatchTouchEvent(e);
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent e) {
        stayAwake();
        return super.dispatchKeyEvent(e);
    }

    /** La pantalla no se apaga mientras se juega; sin tocar nada en 5 minutos, sí. */
    private void stayAwake() {
        View v = getWindow().getDecorView();
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        v.removeCallbacks(letSleep);
        v.postDelayed(letSleep, AWAKE_MS);
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
        fullscreen();
        stayAwake();
        shop.resumed();
    }

    @Override
    protected void onPause() {
        if (web != null) web.onPause();
        super.onPause();
    }

    @Override
    public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) fullscreen();
    }

    @Override
    protected void onDestroy() {
        shop.close();
        if (web != null) {
            ((ViewGroup) web.getParent()).removeView(web);
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }

    @SuppressWarnings("deprecation")
    private void fullscreen() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                c.hide(WindowInsets.Type.systemBars());
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                    | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    private void readInsets(WindowInsets in) {
        if (Build.VERSION.SDK_INT < 28) return;
        DisplayCutout c = in.getDisplayCutout();
        float d = getResources().getDisplayMetrics().density;
        String now = c == null ? "0,0,0,0" : Math.round(c.getSafeInsetLeft() / d) + "," + Math.round(c.getSafeInsetTop() / d)
                + "," + Math.round(c.getSafeInsetRight() / d) + "," + Math.round(c.getSafeInsetBottom() / d);
        if (now.equals(insets)) return;
        insets = now;
        if (web != null) web.evaluateJavascript("window.dispatchEvent(new Event('resize'))", null);
    }
}
