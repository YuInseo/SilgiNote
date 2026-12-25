package io.github.yuinseo.silginote;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import android.webkit.*;
import android.widget.Toast;
import org.json.JSONObject;
import java.io.*;
import java.nio.charset.StandardCharsets;

public final class MainActivity extends Activity {
    private WebView view;
    private SharedPreferences data;
    private Updates updates;
    private volatile boolean checking;
    private boolean installing;
    private static final int INSTALL_PERMISSION = 9;
    private static final String ROOT = "https://appassets.androidplatform.net/";
    private static final int EXPORT = 1, IMPORT = 2, LIMIT = 4 * 1024 * 1024;

    @SuppressLint("SetJavaScriptEnabled")
    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        data = getSharedPreferences("study", MODE_PRIVATE);
        updates = new Updates(this);
        updates.configure(updates.enabled());
        view = new WebView(this);
        view.setBackgroundColor(0xff181a20);
        WebSettings settings = view.getSettings();
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setJavaScriptEnabled(true);
        settings.setBlockNetworkLoads(true);
        view.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest request) {
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest request) {
                String url = request.getUrl().toString();
                if (url.startsWith(ROOT)) {
                    String name = url.substring(ROOT.length());
                    if (name.matches("[a-z]+\\.(html|css|js)")) {
                        String type = name.endsWith(".js") ? "application/javascript" :
                            name.endsWith(".css") ? "text/css" : "text/html";
                        try {
                            return new WebResourceResponse(type, "UTF-8", getAssets().open(name));
                        } catch (IOException ignored) { }
                    }
                }
                return new WebResourceResponse("text/plain", "UTF-8", null);
            }
        });
        view.addJavascriptInterface(new Store(), "Silgi");
        setContentView(view);
        view.loadUrl(ROOT + "index.html");
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::onBackPressed);
        }
    }

    @Override protected void onResume() {
        super.onResume();
        notifyVersion();
        if (updates.enabled() && !checking) checkUpdate(false);
    }

    private void notifyVersion() {
        if (view != null && !isDestroyed())
            view.evaluateJavascript("if(window.updateStatus) window.updateStatus()",null);
    }
    private void message(String text) {
        Toast.makeText(this, text, Toast.LENGTH_LONG).show();
    }
    private void checkUpdate(boolean manual) {
        if (checking) { if(manual) message("업데이트를 확인하고 있어요."); return; }
        checking=true;
        notifyVersion();
        Updates.worker.execute(()->{
            String status;
            try {
                updates.check(manual);
                status=updates.available()>0 ? "새 버전 설치를 준비했어요." : "최신 버전입니다.";
            } catch(FileNotFoundException e) {
                status="배포 파일이 아직 준비되지 않았어요. 잠시 후 다시 확인해 주세요.";
            } catch(SecurityException e) {
                status="업데이트 검증에 실패해 설치를 중단했어요.";
            } catch(Exception e) {
                status="새 버전을 확인하지 못했어요. 연결 상태를 확인해 주세요.";
            }
            String result=status;
            runOnUiThread(()->{
                if(isDestroyed())return;
                checking=false;
                notifyVersion();
                if(manual)message(result);
            });
        });
    }
    private void installUpdate() {
        if(installing || updates.available()==0) return;
        if(!getPackageManager().canRequestPackageInstalls()) {
            try {
                startActivityForResult(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                        Uri.parse("package:"+getPackageName())), INSTALL_PERMISSION);
            } catch(Exception e) {message("기기 설정에서 실기노트의 앱 설치 권한을 확인해 주세요.");}
            return;
        }
        installing=true;
        Updates.worker.execute(()->{
            try {
                File apk=updates.verified();
                Uri uri=FileProvider.getUriForFile(this,getPackageName()+".updates",apk);
                runOnUiThread(()->{
                    installing=false;
                    if(isDestroyed() || !hasWindowFocus())return;
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW)
                            .setDataAndType(uri,"application/vnd.android.package-archive")
                            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
                    } catch(Exception e){message("설치 화면을 열 수 없어요.");}
                });
            } catch(Exception e) {
                runOnUiThread(()->{installing=false;message("파일 확인에 실패했어요. 업데이트를 다시 확인해 주세요.");});
            }
        });
    }

    public final class Store {
        @JavascriptInterface public String version(){return updates.currentName();}
        @JavascriptInterface public String ready(){return updates.ready();}
        @JavascriptInterface public boolean automatic(){return updates.enabled();}
        @JavascriptInterface public boolean checking(){return checking;}
        @JavascriptInterface public void toggleAuto(){
            runOnUiThread(()->{
                updates.configure(!updates.enabled());
                if(updates.enabled())checkUpdate(false);
                notifyVersion();
            });
        }
        @JavascriptInterface public void check(){runOnUiThread(()->checkUpdate(true));}
        @JavascriptInterface public void install(){runOnUiThread(MainActivity.this::installUpdate);}
        @JavascriptInterface public void appearance(boolean light) {
            runOnUiThread(() -> {
                getWindow().setStatusBarColor(light ? 0xfff4f7f8 : 0xff181a20);
                getWindow().setNavigationBarColor(light ? 0xffffffff : 0xff20232a);
                getWindow().getDecorView().setSystemUiVisibility(light ?
                    android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR |
                    android.view.View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR : 0);
            });
        }
        @JavascriptInterface public String read() { return data.getString("v1", ""); }
        @JavascriptInterface public boolean write(String json) {
            if (json.length() > LIMIT) return false;
            data.edit().putString("v1", json).apply();
            return true;
        }
        @JavascriptInterface public void document(boolean export) {
            runOnUiThread(() -> {
                Intent intent = new Intent(export ? Intent.ACTION_CREATE_DOCUMENT : Intent.ACTION_OPEN_DOCUMENT);
                intent.setType("application/json").addCategory(Intent.CATEGORY_OPENABLE);
                if (export) intent.putExtra(Intent.EXTRA_TITLE, "SilgiNote.json");
                startActivityForResult(intent, export ? EXPORT : IMPORT);
            });
        }
    }

    @Override protected void onActivityResult(int code, int result, Intent intent) {
        super.onActivityResult(code, result, intent);
        if (code == INSTALL_PERMISSION) {
            if(getPackageManager().canRequestPackageInstalls()) view.postDelayed(this::installUpdate, 500);
            else message("설치 권한을 허용하지 않아 업데이트를 보류했어요.");
            return;
        }
        if (result != RESULT_OK || intent == null || intent.getData() == null) return;
        Uri uri = intent.getData();
        try {
            if (code == EXPORT) {
                try (OutputStream out = getContentResolver().openOutputStream(uri, "wt")) {
                    out.write(data.getString("v1", "{}").getBytes(StandardCharsets.UTF_8));
                }
                Toast.makeText(this, "백업을 저장했어요.", Toast.LENGTH_SHORT).show();
            } else if (code == IMPORT) {
                try (InputStream in = getContentResolver().openInputStream(uri)) {
                    ByteArrayOutputStream bytes = new ByteArrayOutputStream();
                    byte[] buffer = new byte[8192];
                    int n;
                    while ((n = in.read(buffer)) != -1) {
                        if (bytes.size() + n > LIMIT) throw new IOException();
                        bytes.write(buffer, 0, n);
                    }
                    String text = bytes.toString("UTF-8");
                    view.evaluateJavascript("window.offerRestore(" + JSONObject.quote(text) + ")", null);
                }
            }
        } catch (Exception e) {
            Toast.makeText(this, "파일을 처리할 수 없어요. 파일과 저장 공간을 확인해 주세요.", Toast.LENGTH_LONG).show();
        }
    }

    @Override public void onBackPressed() {
        view.evaluateJavascript("window.goBack && window.goBack()", value -> {
            if (!"true".equals(value)) moveTaskToBack(true);
        });
    }
}
