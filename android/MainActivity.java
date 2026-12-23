package com.xieke.yuelian;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.*;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.io.*;
import java.nio.charset.StandardCharsets;
import org.json.JSONObject;

public final class MainActivity extends Activity {
    private static final String ROOT = "https://appassets.androidplatform.net/";
    private WebView web;
    private String pendingExport;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        int paper = Color.WHITE;
        getWindow().setStatusBarColor(paper);
        getWindow().setNavigationBarColor(Color.WHITE);
        getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        FrameLayout frame = new FrameLayout(this);
        frame.setBackgroundColor(paper);
        if (android.os.Build.VERSION.SDK_INT >= 35) {
            frame.setOnApplyWindowInsetsListener((v, insets) -> {
                android.graphics.Insets pad = insets.getInsets(WindowInsets.Type.systemBars()
                        | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(pad.left, pad.top, pad.right, pad.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        web = new WebView(this);
        web.setBackgroundColor(paper);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                String url = req.getUrl().toString();
                if (url.startsWith(ROOT)) {
                    String name = url.substring(ROOT.length());
                    if (name.matches("[a-z]+\\.(html|css|js|svg|png|webp)|media/[a-z0-9-]+\\.webp")) {
                        String mime = name.endsWith(".webp") ? "image/webp" :
                            name.endsWith(".js") ? "application/javascript" :
                            name.endsWith(".css") ? "text/css" : name.endsWith(".svg") ?
                            "image/svg+xml" : name.endsWith(".png") ? "image/png" : "text/html";
                        try {
                            return new WebResourceResponse(mime, mime.startsWith("image/") ? null : "UTF-8", getAssets().open(name));
                        } catch (IOException ignored) {}
                    }
                }
                return new WebResourceResponse("text/plain", "UTF-8", null);
            }
        });
        web.addJavascriptInterface(new Storage(), "Diary");
        frame.addView(web);
        setContentView(frame);
        web.loadUrl(ROOT + "index.html");
    }

    public class Storage {
        @JavascriptInterface public String read() {
            return getSharedPreferences("workout", 0).getString("data", "");
        }
        @JavascriptInterface public boolean write(String json) {
            return getSharedPreferences("workout", 0).edit().putString("data", json).commit();
        }
        @JavascriptInterface public void backup(String json) {
            runOnUiThread(() -> {
                pendingExport = json;
                pick(new Intent(Intent.ACTION_CREATE_DOCUMENT).putExtra(Intent.EXTRA_TITLE, "yuelian.json"), 1);
            });
        }
        @JavascriptInterface public void restore() {
            runOnUiThread(() -> pick(new Intent(Intent.ACTION_OPEN_DOCUMENT), 2));
        }
        @JavascriptInterface public void leave() {
            runOnUiThread(() -> moveTaskToBack(true));
        }
    }

    private void pick(Intent intent, int code) {
        try {
            startActivityForResult(intent.addCategory(Intent.CATEGORY_OPENABLE).setType("application/json"), code);
        } catch (android.content.ActivityNotFoundException e) {
            Toast.makeText(this, "未找到系统文件选择器", Toast.LENGTH_SHORT).show();
        }
    }

    @Override protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        if (result != RESULT_OK || data == null || data.getData() == null) return;
        try {
            if (code == 1 && pendingExport != null) {
                try (OutputStream out = getContentResolver().openOutputStream(data.getData(), "wt")) {
                    out.write(pendingExport.getBytes(StandardCharsets.UTF_8));
                }
                pendingExport = null;
                Toast.makeText(this, "备份已保存", Toast.LENGTH_SHORT).show();
            } else if (code == 2) {
                try (InputStream in = getContentResolver().openInputStream(data.getData())) {
                    ByteArrayOutputStream bytes = new ByteArrayOutputStream();
                    byte[] buf = new byte[8192];
                    int len;
                    while ((len = in.read(buf)) != -1) {
                        if (bytes.size() + len > 16 * 1024 * 1024) throw new IOException();
                        bytes.write(buf, 0, len);
                    }
                    web.evaluateJavascript("window.restoreBackup(" + JSONObject.quote(bytes.toString("UTF-8")) + ")", null);
                }
            } else throw new IOException();
        } catch (Exception e) {
            Toast.makeText(this, "文件操作失败，请重试", Toast.LENGTH_SHORT).show();
        }
    }

    @Override public void onBackPressed() {
        web.evaluateJavascript("typeof goBack==='function' ? goBack() : Diary.leave()", null);
    }
    @Override protected void onPause() { web.onPause(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }
    @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
}
