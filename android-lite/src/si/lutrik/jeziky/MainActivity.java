package si.lutrik.jeziky;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.view.View;
import android.view.Window;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.Iterator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/**
 * Jeziky Android shell. The web app (Vite build in assets/public) is served from the
 * virtual origin https://jezik.local/ so it gets a stable, secure origin for IndexedDB,
 * camera and microphone. Native features are exposed to JS as window.JezikAndroid:
 *   http()  – LAN sync requests (no CORS / mixed-content limits), async with a JS callback
 *   tts*()  – Android's built-in text-to-speech
 *   stt*()  – Android's speech recogniser (B-001); the web app asks the user before the first use
 */
public class MainActivity extends Activity {
    static final String ORIGIN = "https://jezik.local/";
    static final int REQ_PERMS = 7;
    static final int REQ_STT = 8;

    WebView web;
    TextToSpeech tts;
    volatile boolean ttsReady = false;
    PermissionRequest pendingPermission;
    SpeechRecognizer stt;
    String pendingSttLang;
    final Handler main = new Handler(Looper.getMainLooper());

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        Window w = getWindow();
        w.getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR);

        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setSupportMultipleWindows(false);
        s.setUserAgentString(s.getUserAgentString() + " JezikAndroid/0.2");

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                String url = req.getUrl().toString();
                if (!url.startsWith(ORIGIN)) return null;
                String path = req.getUrl().getPath();
                if (path == null || path.equals("/") || path.isEmpty()) path = "/index.html";
                try {
                    InputStream in = getAssets().open("public" + path);
                    WebResourceResponse r = new WebResourceResponse(mime(path), mime(path).startsWith("text/") || path.endsWith(".js") ? "utf-8" : null, in);
                    Map<String, String> h = new HashMap<>();
                    h.put("Cache-Control", "no-cache");
                    r.setResponseHeaders(h);
                    return r;
                } catch (Exception e) {
                    return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", new HashMap<String, String>(), null);
                }
            }

            @Override
            @SuppressWarnings("deprecation")
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                if (url.startsWith(ORIGIN)) return false;
                openExternal(url);
                return true;
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                main.post(new Runnable() { public void run() { handlePermission(request); } });
            }
        });

        web.addJavascriptInterface(new Bridge(), "JezikAndroid");
        setContentView(web);

        tts = new TextToSpeech(this, new TextToSpeech.OnInitListener() { public void onInit(int status) { ttsReady = status == TextToSpeech.SUCCESS; } });

        if (state != null) web.restoreState(state);
        else web.loadUrl(ORIGIN + "index.html");
    }

    static String mime(String p) {
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".js")) return "application/javascript";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".svg")) return "image/svg+xml";
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".json")) return "application/json";
        if (p.endsWith(".woff2")) return "font/woff2";
        return "application/octet-stream";
    }

    void openExternal(String url) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
        } catch (Exception ignored) {
        }
    }

    // ---------- camera / microphone for getUserMedia ----------
    void handlePermission(PermissionRequest request) {
        List<String> need = new ArrayList<>();
        for (String r : request.getResources()) {
            if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(r) && checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED)
                need.add(Manifest.permission.CAMERA);
            if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(r) && checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED)
                need.add(Manifest.permission.RECORD_AUDIO);
        }
        if (need.isEmpty()) {
            request.grant(request.getResources());
        } else {
            pendingPermission = request;
            requestPermissions(need.toArray(new String[0]), REQ_PERMS);
        }
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] results) {
        if (code == REQ_STT) {
            boolean granted = results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED;
            String lang = pendingSttLang;
            pendingSttLang = null;
            if (granted && lang != null) startStt(lang);
            else sttCallback("error", "permission");
            return;
        }
        if (code != REQ_PERMS || pendingPermission == null) return;
        boolean ok = true;
        for (int r : results) ok &= r == PackageManager.PERMISSION_GRANTED;
        if (ok) pendingPermission.grant(pendingPermission.getResources());
        else pendingPermission.deny();
        pendingPermission = null;
    }

    // ---------- speech to text ----------
    void sttCallback(String kind, String text) {
        callback("window.__jezikSttCb && window.__jezikSttCb(" + JSONObject.quote(kind) + "," + JSONObject.quote(text) + ")");
    }

    static String first(Bundle b) {
        ArrayList<String> m = b == null ? null : b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
        return m == null || m.isEmpty() ? "" : m.get(0);
    }

    void startStt(String lang) {
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            pendingSttLang = lang;
            requestPermissions(new String[] { Manifest.permission.RECORD_AUDIO }, REQ_STT);
            return;
        }
        if (stt != null) stt.destroy();
        stt = SpeechRecognizer.createSpeechRecognizer(this);
        stt.setRecognitionListener(new RecognitionListener() {
            String last = "";
            public void onReadyForSpeech(Bundle p) {}
            public void onBeginningOfSpeech() {}
            public void onRmsChanged(float v) {}
            public void onBufferReceived(byte[] b) {}
            public void onEndOfSpeech() {}
            public void onEvent(int t, Bundle p) {}
            public void onPartialResults(Bundle b) {
                String t = first(b);
                if (!t.isEmpty()) { last = t; sttCallback("partial", t); }
            }
            public void onResults(Bundle b) {
                String t = first(b);
                sttCallback("final", t.isEmpty() ? last : t);
            }
            public void onError(int error) {
                if (error == SpeechRecognizer.ERROR_NO_MATCH || error == SpeechRecognizer.ERROR_SPEECH_TIMEOUT) sttCallback("final", last);
                else sttCallback("error", "speech error " + error);
            }
        });
        Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang);
        i.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
        i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
        stt.startListening(i);
    }

    // ---------- lifecycle ----------
    @Override
    public void onBackPressed() {
        web.evaluateJavascript("(window.__jezikBack ? window.__jezikBack() : 'exit')", new android.webkit.ValueCallback<String>() {
            public void onReceiveValue(String value) {
                if (value != null && value.contains("exit")) moveTaskToBack(true);
            }
        });
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    protected void onPause() {
        super.onPause();
        web.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override
    protected void onDestroy() {
        if (tts != null) tts.shutdown();
        if (stt != null) stt.destroy();
        web.destroy();
        super.onDestroy();
    }

    void callback(final String js) {
        main.post(new Runnable() { public void run() { web.evaluateJavascript(js, null); } });
    }

    // ---------- JS bridge ----------
    class Bridge {
        /** Async HTTP: result delivered to window.__jezikHttpCb(id, status, bodyText). */
        @JavascriptInterface
        public void http(final String id, final String method, final String url, final String headersJson, final String body, final int timeoutMs) {
            new Thread(new Runnable() { public void run() {
                int status = 0;
                String text;
                HttpURLConnection c = null;
                try {
                    c = (HttpURLConnection) new URL(url).openConnection();
                    c.setRequestMethod(method);
                    c.setConnectTimeout(Math.min(timeoutMs, 5000));
                    c.setReadTimeout(timeoutMs);
                    c.setUseCaches(false);
                    JSONObject h = new JSONObject(headersJson == null || headersJson.isEmpty() ? "{}" : headersJson);
                    Iterator<String> keys = h.keys();
                    while (keys.hasNext()) {
                        String k = keys.next();
                        c.setRequestProperty(k, h.getString(k));
                    }
                    if (body != null && !body.isEmpty()) {
                        byte[] b = body.getBytes("UTF-8");
                        c.setDoOutput(true);
                        c.setFixedLengthStreamingMode(b.length);
                        OutputStream os = c.getOutputStream();
                        os.write(b);
                        os.close();
                    }
                    status = c.getResponseCode();
                    InputStream in = status >= 400 ? c.getErrorStream() : c.getInputStream();
                    text = in == null ? "" : readAll(in);
                } catch (Exception e) {
                    status = 0;
                    text = e.getClass().getSimpleName() + ": " + e.getMessage();
                } finally {
                    if (c != null) c.disconnect();
                }
                callback("window.__jezikHttpCb && window.__jezikHttpCb(" + JSONObject.quote(id) + "," + status + "," + JSONObject.quote(text) + ")");
            } }).start();
        }

        /** JSON array of BCP-47 tags the TTS engine can speak, or "" while still starting. */
        @JavascriptInterface
        public String ttsLanguages() {
            if (!ttsReady) return "";
            JSONArray a = new JSONArray();
            try {
                Set<Locale> ls = tts.getAvailableLanguages();
                if (ls != null) for (Locale l : ls) a.put(l.toLanguageTag());
            } catch (Exception ignored) {
            }
            return a.toString();
        }

        @JavascriptInterface
        public boolean ttsSpeak(String text, String lang, float rate) {
            if (!ttsReady) return false;
            Locale loc = Locale.forLanguageTag(lang);
            int r = tts.setLanguage(loc);
            if (r == TextToSpeech.LANG_MISSING_DATA || r == TextToSpeech.LANG_NOT_SUPPORTED) return false;
            tts.setSpeechRate(rate);
            tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "jezik");
            return true;
        }

        @JavascriptInterface
        public void ttsStop() {
            if (ttsReady) tts.stop();
        }

        @JavascriptInterface
        public boolean sttAvailable() {
            return SpeechRecognizer.isRecognitionAvailable(MainActivity.this);
        }

        /** Results go to window.__jezikSttCb(kind, text), kind = partial | final | error. */
        @JavascriptInterface
        public void sttStart(final String lang) {
            main.post(new Runnable() { public void run() { startStt(lang); } });
        }

        @JavascriptInterface
        public void sttStop() {
            main.post(new Runnable() { public void run() { if (stt != null) stt.stopListening(); } });
        }

        @JavascriptInterface
        public void openUrl(final String url) {
            main.post(new Runnable() { public void run() { openExternal(url); } });
        }

        @JavascriptInterface
        public void exitApp() {
            main.post(new Runnable() { public void run() { moveTaskToBack(true); } });
        }
    }

    static String readAll(InputStream in) throws Exception {
        ByteArrayOutputStream bo = new ByteArrayOutputStream();
        byte[] buf = new byte[16384];
        int n;
        while ((n = in.read(buf)) > 0) bo.write(buf, 0, n);
        in.close();
        return bo.toString("UTF-8");
    }
}
