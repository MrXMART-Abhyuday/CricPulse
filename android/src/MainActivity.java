package app.cricpulse.monitor;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.graphics.Insets;
import android.net.Uri;
import android.os.*;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.Executors;
import java.util.concurrent.ExecutorService;

public final class MainActivity extends Activity {
    private LocalPage page;
    private FrameLayout container;
    private boolean loaded=false;
    private String pending="",outgoing;
    private volatile String incoming;
    private final ExecutorService files=Executors.newSingleThreadExecutor();
    private static final int SAVE=71,OPEN=72,ASK=73;
    @Override protected void onCreate(Bundle state){
        super.onCreate(state);
        Alerts.prepare(this);
        container=new FrameLayout(this);container.setBackgroundColor(0xff0b1320);
        setContentView(container);
        if(Build.VERSION.SDK_INT>=30){
            getWindow().setDecorFitsSystemWindows(false);
            container.setOnApplyWindowInsetsListener((v,i)->{
                Insets e=i.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.ime()|WindowInsets.Type.displayCutout());
                v.setPadding(e.left,e.top,e.right,e.bottom);return WindowInsets.CONSUMED;
            });
            container.requestApplyInsets();
        }
        WebView browser=new WebView(this);container.addView(browser);
        page=new LocalPage(this,browser);
        browser.postDelayed(()->{
            if(!loaded&&!isDestroyed()&&!isFinishing())toast("Update Android System WebView and reopen CricPulse if the page stays blank.");
        },7000);
        if(Build.VERSION.SDK_INT>=33)getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
            android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT,this::handleBack);
        accept(getIntent());
        SharedPreferences settings=Control.prefs(this);
        boolean first=!settings.getBoolean("_started",false);
        settings.edit().putBoolean("_started",true).apply();
        if(Build.VERSION.SDK_INT>=33&&first&&checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED){
            requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS},ASK);
        }
    }
    @Override protected void onResume(){
        super.onResume();Control.sync(this,false);
        if(loaded)page.eval("window.deviceStatus?.()");
    }
    @Override public void onRequestPermissionsResult(int request,String[] names,int[] grants){
        super.onRequestPermissionsResult(request,names,grants);
        if(request==ASK&&loaded)page.eval("window.deviceStatus?.()");
    }
    @Override protected void onNewIntent(Intent i){super.onNewIntent(i);setIntent(i);accept(i);}
    private void accept(Intent i){
        String id=i.getStringExtra("match");
        if(id!=null&&id.matches("[0-9]{1,20}")){pending=id;if(loaded)ready();}
    }
    void ready(){
        loaded=true;
        if(!pending.isEmpty()){page.eval("window.openFixture?.('"+pending+"')");pending="";}
        page.eval("window.deviceStatus?.()");
    }
    @Override public void onBackPressed(){handleBack();}
    private void handleBack(){
        if(!loaded)finish();
        else page.eval("window.phoneBack?.()");
    }
    void exportData(String value){
        outgoing=value;
        Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
            .setType("application/json").putExtra(Intent.EXTRA_TITLE,"CricPulse-settings.json");
        try{startActivityForResult(i,SAVE);}catch(ActivityNotFoundException e){toast("No document picker installed");}
    }
    void importData(){
        Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
            .setType("*/*").putExtra(Intent.EXTRA_MIME_TYPES,new String[]{"application/json","text/plain","application/octet-stream"});
        try{startActivityForResult(i,OPEN);}catch(ActivityNotFoundException e){toast("No document picker installed");}
    }
    String takeImport(){String value=incoming;incoming=null;return value;}
    void toast(String text){runOnUiThread(()->Toast.makeText(this,text,Toast.LENGTH_SHORT).show());}
    @Override protected void onActivityResult(int r,int status,Intent result){
        super.onActivityResult(r,status,result);
        if(status!=RESULT_OK||result==null||result.getData()==null)return;
        Uri uri=result.getData();
        if(!"content".equals(uri.getScheme()))return;
        final String backup=outgoing;outgoing=null;
        files.execute(()->{
            try{
                if(r==SAVE&&backup!=null){
                    try(OutputStream stream=getContentResolver().openOutputStream(uri,"wt")){
                        if(stream==null)throw new IOException();
                        stream.write(backup.getBytes(StandardCharsets.UTF_8));
                    }
                    toast("Settings exported");
                }else if(r==OPEN){
                    try(InputStream stream=getContentResolver().openInputStream(uri);ByteArrayOutputStream data=new ByteArrayOutputStream()){
                        if(stream==null)throw new IOException();
                        byte[] b=new byte[8192];int n;
                        while((n=stream.read(b))!=-1){
                            if(data.size()+n>1000000)throw new IOException();
                            data.write(b,0,n);
                        }
                        incoming=data.toString("UTF-8");
                    }
                    page.eval("window.importBackup?.()");
                }
            }catch(Exception e){toast("Could not read or write settings. Use a CricPulse JSON backup.");}
        });
    }
    @Override protected void onDestroy(){
        files.shutdown();container.removeAllViews();page.destroy();super.onDestroy();
    }
}
