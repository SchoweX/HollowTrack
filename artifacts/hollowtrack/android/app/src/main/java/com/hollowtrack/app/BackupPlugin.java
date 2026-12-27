package com.hollowtrack.app;

import android.app.Activity;
import android.content.Intent;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.*;
import com.getcapacitor.annotation.*;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

@CapacitorPlugin(name="HollowBackup")
public class BackupPlugin extends Plugin {
    @PluginMethod
    public void save(PluginCall call) {
        if(android.os.Build.VERSION.SDK_INT>=29 &&
           call.getString("filename","").startsWith("HollowTrack-vor-")){
            saveDirect(call);
            return;
        }

        Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT);
        i.addCategory(Intent.CATEGORY_OPENABLE);
        i.setType("application/json");
        i.putExtra(Intent.EXTRA_TITLE,call.getString("filename"));
        startActivityForResult(call,i,"writeBackup");
    }

    @ActivityCallback
    private void writeBackup(PluginCall call, ActivityResult result) {
        if(call==null) return;
        Intent data=result.getData();

        if(result.getResultCode()==Activity.RESULT_CANCELED){
            call.reject("Abgebrochen","CANCEL");
            return;
        }

        if(result.getResultCode()!=Activity.RESULT_OK || data==null || data.getData()==null){
            call.reject("Kein Speicherziel");
            return;
        }

        getBridge().execute(()->{
            try(OutputStream out=getContext().getContentResolver()
                    .openOutputStream(data.getData(),"wt")){
                out.write(call.getString("content").getBytes(StandardCharsets.UTF_8));
            }catch(Exception e){
                call.reject("Speichern fehlgeschlagen",e);
                return;
            }
            call.resolve();
        });
    }

    private void saveDirect(PluginCall call){
        android.content.ContentResolver cr=getContext().getContentResolver();
        android.net.Uri uri=null;

        try{
            String json=call.getString("content");
            org.json.JSONObject data=new org.json.JSONObject(json);

            if(!"HollowTrack".equals(data.getString("app")) ||
               data.getJSONArray("tage").length()==0)
                throw new java.io.IOException();

            data.getJSONObject("struktur");

            byte[] bytes=json.getBytes(StandardCharsets.UTF_8);

            android.content.ContentValues meta=new android.content.ContentValues();

            meta.put("_display_name",call.getString("filename"));
            meta.put("mime_type","application/json");
            meta.put("relative_path","Download/HollowTrack/");
            meta.put("is_pending",1);

            uri=cr.insert(android.provider.MediaStore.Downloads.EXTERNAL_CONTENT_URI,meta);

            if(uri==null)throw new java.io.IOException();

            try(OutputStream out=cr.openOutputStream(uri,"w")){
                out.write(bytes);
            }

            try(java.io.InputStream in=cr.openInputStream(uri)){
                byte[] buf=new byte[8192];
                int n,pos=0;

                while((n=in.read(buf))!=-1){
                    for(int i=0;i<n;i++)
                        if(pos>=bytes.length||buf[i]!=bytes[pos++])
                            throw new java.io.IOException();
                }

                if(pos!=bytes.length)
                    throw new java.io.IOException();
            }

            meta.clear();
            meta.put("is_pending",0);

            if(cr.update(uri,meta,null,null)!=1)
                throw new java.io.IOException();

        }catch(Exception e){
            if(uri!=null){
                try{cr.delete(uri,null,null);}catch(Exception ignored){}
            }
            call.reject("Sicherung fehlgeschlagen",e);
            return;
        }

        call.resolve();
    }
}
