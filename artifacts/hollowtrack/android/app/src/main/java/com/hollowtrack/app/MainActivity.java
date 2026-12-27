package com.hollowtrack.app;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(android.os.Bundle state) {
        registerPlugin(BackupPlugin.class);
        super.onCreate(state);
    }
}
