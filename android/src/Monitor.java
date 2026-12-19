package app.cricpulse.monitor;

import android.app.*;
import android.content.*;
import android.os.*;
import android.webkit.WebView;

public final class Monitor extends Service {
    private static Monitor current;
    private LocalPage page;
    private final Handler handler=new Handler(Looper.getMainLooper());
    private long last;
    private boolean fast;
    private final Runnable poll=new Runnable(){
        public void run(){
            if(!Control.enabled(Monitor.this)){stopSelf();return;}
            if(SystemClock.elapsedRealtime()-last>145000)reload();
            page.eval("window.phoneTick?.(false)");
            handler.postDelayed(this,fast?16000:30000);
        }
    };
    private void reload(){
        if(page!=null)page.destroy();
        last=SystemClock.elapsedRealtime();
        page=new LocalPage(this,new WebView(getApplicationContext()));
    }
    @Override public void onCreate(){
        super.onCreate();current=this;
        Alerts.prepare(this);
        startForeground(Alerts.MAIN,Alerts.ongoing(this,"CricPulse • Monitoring","Checking favourite teams…",""));
        Control.prefs(this).edit().putBoolean("_blocked",false).apply();
        reload();handler.postDelayed(poll,16000);
    }
    @Override public int onStartCommand(Intent i,int flags,int startId){
        if(!Control.enabled(this)){stopSelf();return START_NOT_STICKY;}
        boolean calendar=i!=null&&i.getBooleanExtra("calendar",false);
        page.eval("window.phoneTick?.("+calendar+")");
        return START_STICKY;
    }
    static void restart(){if(current!=null)current.handler.post(()->{if(current!=null)current.reload();});}
    static void show(String title,String body,String id,boolean fast){
        Monitor m=current;if(m==null)return;
        m.last=SystemClock.elapsedRealtime();m.fast=fast;
        Alerts.manager(m).notify(Alerts.MAIN,Alerts.ongoing(m,title,body,id));
    }
    @Override public void onDestroy(){
        current=null;handler.removeCallbacksAndMessages(null);
        if(page!=null)page.destroy();
        stopForeground(STOP_FOREGROUND_REMOVE);super.onDestroy();
    }
    @Override public IBinder onBind(Intent i){return null;}
}
