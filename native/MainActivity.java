package com.myuoccjgc.shouyixing;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(AppUpdaterPlugin.class);
        registerPlugin(VoiceGuidePlugin.class);
        registerPlugin(OrientationGuidePlugin.class);
        super.onCreate(savedInstanceState);
    }
}
