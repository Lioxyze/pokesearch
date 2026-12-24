package io.github.lioxyze.pokesearch;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle state) {
        registerPlugin(ApkUpdater.class);
        super.onCreate(state);
    }
}
