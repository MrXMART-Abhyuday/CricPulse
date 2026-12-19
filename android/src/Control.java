package app.cricpulse.monitor;

import android.app.*;
import android.content.*;
import org.json.*;

public final class Control extends BroadcastReceiver {
    static SharedPreferences prefs(Context c){return c.getSharedPreferences("pulse",Context.MODE_PRIVATE);}
    static boolean enabled(Context c){
        try{return new JSONObject(prefs(c).getString("prefs","{}")).optBoolean("on",true);}
        catch(Exception e){return false;}
    }
    static void sync(Context c,boolean calendar){
        Intent i=new Intent(c,Monitor.class).putExtra("calendar",calendar);
        if(!enabled(c)){c.stopService(i);return;}
        try{c.startForegroundService(i);}
        catch(RuntimeException e){prefs(c).edit().putBoolean("_blocked",true).apply();}
    }
    @Override public void onReceive(Context c,Intent i){
        String action=i.getAction();
        if(Intent.ACTION_BOOT_COMPLETED.equals(action)){
            if(prefs(c).getBoolean("_started",false)&&enabled(c))sync(c,false);
            return;
        }
        try{
            SharedPreferences db=prefs(c);
            JSONObject p=new JSONObject(db.getString("prefs","{}"));
            if("pause".equals(action))p.put("on",false);
            else if("mute".equals(action)){
                String id=i.getStringExtra("match");
                if(id==null||!id.matches("[0-9]{1,20}"))return;
                JSONArray a=p.optJSONArray("muted");if(a==null)a=new JSONArray();
                boolean exists=false;for(int j=0;j<a.length();j++)if(id.equals(a.optString(j)))exists=true;
                if(!exists){if(a.length()>=500)a.remove(0);a.put(id);}
                p.put("muted",a);Alerts.manager(c).cancel(i.getIntExtra("n",0));
            }else return;
            db.edit().putString("prefs",p.toString()).apply();
            if(!enabled(c))c.stopService(new Intent(c,Monitor.class));
        }catch(JSONException ignored){}
    }
}
