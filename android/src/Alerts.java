package app.cricpulse.monitor;

import android.app.*;
import android.content.*;
import android.media.*;
import android.os.Build;
import android.os.SystemClock;
import java.util.concurrent.atomic.AtomicInteger;

final class Alerts {
    static final String WATCH="monitor", IMPORTANT="rules", LOW="updates";
    static final int MAIN=1;
    private static final AtomicInteger counter=new AtomicInteger(200);
    static NotificationManager manager(Context c){return c.getSystemService(NotificationManager.class);}
    static void prepare(Context c){
        for(String id:new String[]{WATCH,IMPORTANT,LOW}){
            boolean watch=id.equals(WATCH), urgent=id.equals(IMPORTANT);
            NotificationChannel ch=new NotificationChannel(id,watch?"Live scoreboard":urgent?"Match alerts":"Quiet match updates",
                watch?NotificationManager.IMPORTANCE_LOW:urgent?NotificationManager.IMPORTANCE_HIGH:NotificationManager.IMPORTANCE_DEFAULT);
            ch.setSound(null,null);
            ch.setShowBadge(!watch);
            ch.setLockscreenVisibility(Notification.VISIBILITY_PRIVATE);
            manager(c).createNotificationChannel(ch);
        }
    }
    static PendingIntent open(Context c,String id){
        Intent i=new Intent(c,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP);
        i.putExtra("match",id);
        return PendingIntent.getActivity(c,id.hashCode(),i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    }
    static PendingIntent control(Context c,String action,String id,int n){
        Intent i=new Intent(c,Control.class).setAction(action).putExtra("match",id).putExtra("n",n);
        return PendingIntent.getBroadcast(c,n,i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    }
    static Notification.Builder base(Context c,String channel,String title,String text,String match){
        return new Notification.Builder(c,channel).setSmallIcon(R.drawable.ball).setColor(0xff189979)
            .setContentTitle(title).setContentText(text.replace('\n',' ')).setStyle(new Notification.BigTextStyle().bigText(text))
            .setContentIntent(open(c,match)).setVisibility(Notification.VISIBILITY_PRIVATE);
    }
    static Notification ongoing(Context c,String title,String desc,String id){
        Notification.Builder b=base(c,WATCH,title,desc,id).setOngoing(true).setOnlyAlertOnce(true)
            .setCategory(Notification.CATEGORY_SERVICE).setShowWhen(false)
            .addAction(new Notification.Action.Builder(null,"Pause",control(c,"pause","",MAIN)).build());
        if(Build.VERSION.SDK_INT>=31)b.setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE);
        return b.build();
    }
    static boolean available(Context c,String channel){
        NotificationChannel ch=manager(c).getNotificationChannel(channel);
        return manager(c).areNotificationsEnabled()&&ch!=null&&ch.getImportance()!=NotificationManager.IMPORTANCE_NONE;
    }
    static String deliver(Context c,String title,String text,String match,boolean banner,boolean desktop,int volume){
        String status="History only";
        if(banner||desktop){
            String channel=banner?IMPORTANT:LOW;
            if(!available(c,channel))status="Notifications blocked in Android settings";
            else try{
                int n=counter.getAndIncrement();
                Notification.Builder b=base(c,channel,title,text,match).setAutoCancel(true).setCategory(Notification.CATEGORY_EVENT);
                if(!match.isEmpty()){
                    b.addAction(new Notification.Action.Builder(null,"Scorecard",open(c,match)).build());
                    b.addAction(new Notification.Action.Builder(null,"Mute match",control(c,"mute",match,n)).build());
                }
                if(!desktop)b.setTimeoutAfter(11000);
                manager(c).notify(n,b.build());
                status="Notification posted";
            }catch(RuntimeException e){status="Notification unavailable";}
        }
        if(volume<=0)return status+" · Sound muted";
        AudioManager a=c.getSystemService(AudioManager.class);
        if(a.getRingerMode()!=AudioManager.RINGER_MODE_NORMAL||a.getStreamVolume(AudioManager.STREAM_NOTIFICATION)==0||
           manager(c).getCurrentInterruptionFilter()!=NotificationManager.INTERRUPTION_FILTER_ALL)return status+" · Sound silenced by phone";
        MediaPlayer m=null;
        try{
            AudioAttributes attrs=new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build();
            m=MediaPlayer.create(c,R.raw.chime,attrs,0);
            if(m==null)return status+" · Chime unavailable";
            float level=Math.min(100,volume)/100f;
            m.setVolume(level,level);m.setOnCompletionListener(MediaPlayer::release);
            m.setOnErrorListener((player,what,extra)->{player.release();return true;});
            m.start();return status+" · Chime started";
        }catch(RuntimeException e){if(m!=null)m.release();return status+" · Chime unavailable";}
    }
}
