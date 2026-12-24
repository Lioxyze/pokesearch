package io.github.lioxyze.pokesearch;

import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.activity.result.ActivityResult;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;

/** Télécharge la nouvelle APK depuis notre dépôt, vérifie son empreinte, puis ouvre l'installation d'Android. */
@CapacitorPlugin(name = "ApkUpdater")
public class ApkUpdater extends Plugin {
    private static final String SOURCE = "https://github.com/Lioxyze/pokesearch/releases/download/";
    private boolean busy = false;

    @PluginMethod
    public void install(PluginCall call) {
        String url = call.getString("url", "");
        if (!url.startsWith(SOURCE) || url.contains("..") || call.getString("sha256", "").length() != 64) { call.reject("Adresse refusée", "source"); return; }
        if (Build.VERSION.SDK_INT >= 26 && !getContext().getPackageManager().canRequestPackageInstalls()) {
            // Android demande une seule fois l'accord du joueur pour que PokéSearch installe ses mises à jour.
            startActivityForResult(call, new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getContext().getPackageName())), "allowed");
            return;
        }
        download(call);
    }

    @ActivityCallback
    private void allowed(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (getContext().getPackageManager().canRequestPackageInstalls()) download(call);
        else call.reject("Autorisation refusée", "permission");
    }

    private synchronized void download(PluginCall call) {
        if (busy) { call.reject("Déjà en cours", "busy"); return; }
        busy = true;
        new Thread(() -> {
            File apk = new File(getContext().getCacheDir(), "update.apk");
            try {
                fetch(call.getString("url"), call.getString("sha256"), apk);
                Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", apk);
                Intent open = new Intent(Intent.ACTION_VIEW).setDataAndType(uri, "application/vnd.android.package-archive").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                getActivity().runOnUiThread(() -> {
                    try { getActivity().startActivity(open); call.resolve(); } catch (Exception e) { call.reject("Installation impossible", "install"); }
                });
            } catch (Exception e) {
                apk.delete();
                call.reject("Téléchargement impossible", "download");
            } finally { busy = false; }
        }).start();
    }

    private void fetch(String url, String sha256, File target) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(15000); c.setReadTimeout(30000);
        try {
            if (c.getResponseCode() != 200) throw new Exception("HTTP " + c.getResponseCode());
            long total = c.getContentLength(), done = 0;
            int shown = -1;
            MessageDigest hash = MessageDigest.getInstance("SHA-256");
            try (InputStream in = c.getInputStream(); OutputStream out = new FileOutputStream(target)) {
                byte[] buffer = new byte[65536];
                for (int n; (n = in.read(buffer)) > 0; ) {
                    out.write(buffer, 0, n); hash.update(buffer, 0, n); done += n;
                    int percent = total > 0 ? (int) (100 * done / total) : 0;
                    if (percent != shown) { shown = percent; notifyListeners("progress", new JSObject().put("percent", percent)); }
                }
            }
            StringBuilder hex = new StringBuilder();
            for (byte b : hash.digest()) hex.append(String.format("%02x", b));
            if (!hex.toString().equals(sha256)) throw new Exception("Empreinte différente");
        } finally { c.disconnect(); }
    }
}
