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
}
