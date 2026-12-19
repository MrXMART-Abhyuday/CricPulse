package app.cricpulse.monitor;

import android.annotation.SuppressLint;
import android.content.*;
import android.net.Uri;
import android.os.*;
import android.webkit.*;
import java.io.*;
import java.net.URL;
import java.util.*;
import javax.net.ssl.HttpsURLConnection;
import org.json.JSONArray;

// Serve only bundled resources. Remote responses are data and cannot become pages.
final class LocalPage extends WebViewClient {
    static final String ROOT="https://appassets.androidplatform.net/";
    private static final String HOSTS="site(?:\\.web)?\\.api\\.espn\\.com";
    private static final String SITE="/apis/site/v2/sports/cricket/";
    private static final String PATH="(?:"+SITE+"(?:scorepanel(?:\\?dates=[0-9]{8})?|[0-9]{1,20}/(?:summary\\?event=[0-9]{1,20}|playbyplay\\?event=[0-9]{1,20}&period=[0-9]+&page=[0-9]+&limit=40))|/apis/v2/scoreboard/header\\?sport=cricket(?:&dates=[0-9]{8})?)";
    private static final String KEY="prefs|calendar|board|memory|history|next|savedCard_[0-9]{1,20}";
    private final Context app;
    private final SharedPreferences storage;
    private final MainActivity screen;
    private final Handler main=new Handler(Looper.getMainLooper());
    private final WebView view;
    private boolean destroyed=false;
    private final SharedPreferences.OnSharedPreferenceChangeListener listener=(db,key)->{
        if(key!=null&&key.matches(KEY))eval("window.pulseChanged?.('"+key+"')");
    };

    @SuppressLint({"SetJavaScriptEnabled","AddJavascriptInterface"})
    LocalPage(Context context,WebView v){
        screen=context instanceof MainActivity?(MainActivity)context:null;
        app=context.getApplicationContext();view=v;storage=Control.prefs(app);
        WebSettings s=v.getSettings();
        s.setJavaScriptEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setSupportMultipleWindows(false);s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        CookieManager.getInstance().setAcceptCookie(false);
        v.setBackgroundColor(0xff0b1320);
        v.setWebViewClient(this);
        v.addJavascriptInterface(new Device(),"PulseDevice");
        if(screen!=null)storage.registerOnSharedPreferenceChangeListener(listener);
        v.loadUrl(ROOT+(screen==null?"background.html":"popup.html"));
    }
    void eval(String script){main.post(()->{if(!destroyed)view.evaluateJavascript(script,null);});}
    void destroy(){
        destroyed=true;storage.unregisterOnSharedPreferenceChangeListener(listener);
        view.removeJavascriptInterface("PulseDevice");view.stopLoading();view.destroy();
    }
    @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest req){return true;}
    @Override public boolean onRenderProcessGone(WebView v,RenderProcessGoneDetail d){
        if(screen!=null)screen.recreate();else Monitor.restart();
        return true;
    }
    private static WebResourceResponse reply(int code,String type,InputStream body,Map<String,String> headers){
        headers.put("Cache-Control","no-store");
        headers.put("X-Content-Type-Options","nosniff");
        headers.put("Content-Security-Policy","default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'none'");
        return new WebResourceResponse(type,type.equals("image/png")?null:"UTF-8",code,code==200?"OK":"Unavailable",headers,body);
    }
    private static WebResourceResponse error(int code){
        return reply(code,"application/json",new ByteArrayInputStream(new byte[]{123,125}),new HashMap<>());
    }
    @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
        String u=r.getUrl().toString();
        if(!r.getMethod().equals("GET")||!u.startsWith(ROOT))return error(403);
        String key=u.substring(ROOT.length());
        try{
            if(key.startsWith("data/")&&!r.isForMainFrame()){
                String endpoint=key.substring(5);
                if(endpoint.length()>300||!endpoint.matches(HOSTS+PATH))return error(403);
                return feed(endpoint);
            }
            if(!key.matches("[a-z0-9-]+\\.(js|html|css|svg|png|json)"))return error(403);
            if(r.isForMainFrame()&&!key.equals(screen==null?"background.html":"popup.html"))return error(403);
            String type=key.endsWith(".js")?"application/javascript":key.endsWith(".html")?"text/html":key.endsWith(".css")?"text/css":
                key.endsWith(".svg")?"image/svg+xml":key.endsWith(".json")?"application/json":"image/png";
            return reply(200,type,app.getAssets().open(key),new HashMap<>());
        }catch(Exception e){return error(503);}
    }
    private WebResourceResponse feed(String path)throws IOException{
        HttpsURLConnection c=(HttpsURLConnection)new URL("https://"+path).openConnection();
        c.setConnectTimeout(7000);c.setReadTimeout(12000);c.setInstanceFollowRedirects(false);
        c.setUseCaches(false);c.setRequestProperty("Accept","application/json");
        try{
            if(c.getResponseCode()!=200)return error(503);
            Map<String,String> headers=new HashMap<>();
            String date=c.getHeaderField("Date");if(date!=null)headers.put("Date",date);
            try(InputStream in=c.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()){
                byte[] block=new byte[16384];int n;
                while((n=in.read(block))!=-1){
                    if(out.size()+n>8*1024*1024)return error(413);
                    out.write(block,0,n);
                }
                return reply(200,"application/json",new ByteArrayInputStream(out.toByteArray()),headers);
            }
        }finally{c.disconnect();}
    }
    final class Device {
        @JavascriptInterface public String read(String k){return k!=null&&k.matches(KEY)?storage.getString(k,null):null;}
        @JavascriptInterface public String keys(){
            JSONArray a=new JSONArray();
            for(String k:storage.getAll().keySet())if(k.matches(KEY))a.put(k);
            return a.toString();
        }
        @JavascriptInterface public boolean write(String k,String value){
            if(k==null||!k.matches(KEY)||value==null||value.length()>4000000)return false;
            if(screen!=null&&!k.matches("prefs|history|savedCard_[0-9]+"))return false;
            storage.edit().putString(k,value).apply();
            if(k.equals("prefs"))main.post(()->Control.sync(app,false));
            return true;
        }
        @JavascriptInterface public void remove(String k){
            if(k!=null&&k.matches("savedCard_[0-9]{1,20}"))storage.edit().remove(k).apply();
        }
        @JavascriptInterface public String alert(String t,String body,String id,boolean banner,boolean desktop,int volume){
            if(id==null||!id.matches("[0-9]{0,20}")||t==null||body==null||t.length()>200||body.length()>300)return "Invalid alert";
            return Alerts.deliver(app,t,body,id,banner,desktop,volume);
        }
        @JavascriptInterface public void refresh(boolean calendar){
            if(screen!=null)main.post(()->{if(!destroyed)Control.sync(app,calendar);});
        }
        @JavascriptInterface public void score(String title,String body,String match,boolean fast){
            if(screen==null&&match!=null&&match.matches("[0-9]{0,20}"))main.post(()->{if(!destroyed)Monitor.show(title,body,match,fast);});
        }
        @JavascriptInterface public boolean blocked(){return storage.getBoolean("_blocked",false);}
        @JavascriptInterface public void settings(){
            if(screen!=null)main.post(()->{
                Intent settings=new Intent(android.provider.Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                    .putExtra(android.provider.Settings.EXTRA_APP_PACKAGE,app.getPackageName());
                try{screen.startActivity(settings);}catch(ActivityNotFoundException e){screen.toast("Open Settings → Apps → CricPulse");}
            });
        }
        @JavascriptInterface public boolean allowed(){return Alerts.manager(app).areNotificationsEnabled();}
        @JavascriptInterface public void ready(){if(screen!=null)main.post(()->{if(!destroyed)screen.ready();});}
        @JavascriptInterface public void minimize(){if(screen!=null)main.post(()->screen.moveTaskToBack(true));}
        @JavascriptInterface public void backup(String value){if(screen!=null&&value!=null&&value.length()<=1000000)main.post(()->screen.exportData(value));}
        @JavascriptInterface public void restore(){if(screen!=null)main.post(screen::importData);}
        @JavascriptInterface public String takeImport(){return screen==null?null:screen.takeImport();}
    }
}
