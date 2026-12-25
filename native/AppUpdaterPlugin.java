package com.myuoccjgc.shouyixing;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;

import androidx.core.content.FileProvider;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.SocketTimeoutException;
import java.net.UnknownHostException;
import java.net.URL;
import java.security.MessageDigest;
import java.util.Locale;

/**
 * 首义行安卓更新器：从官方 GitHub Release 下载安装包、校验 SHA-256，
 * 再通过系统安装器完成覆盖安装。安装确认始终由安卓系统弹窗交给用户。
 */
@CapacitorPlugin(name = "AppUpdater")
public class AppUpdaterPlugin extends Plugin {
    private static final String RELEASE_PREFIX =
        "https://github.com/myuoccjgc/shouyixing-campus-navigation/releases/download/";
    private static final String APK_NAME = "shouyixing-android.apk";
    private static final long MAX_APK_BYTES = 80L * 1024L * 1024L;

    @PluginMethod
    public void getVersion(PluginCall call) {
        try {
            PackageManager manager = getContext().getPackageManager();
            PackageInfo info = manager.getPackageInfo(getContext().getPackageName(), 0);
            long versionCode = Build.VERSION.SDK_INT >= Build.VERSION_CODES.P
                ? info.getLongVersionCode()
                : (long) info.versionCode;
            JSObject result = new JSObject();
            result.put("versionName", info.versionName == null ? "0.0.0" : info.versionName);
            result.put("versionCode", versionCode);
            result.put("packageName", getContext().getPackageName());
            call.resolve(result);
        } catch (PackageManager.NameNotFoundException error) {
            call.reject("无法读取应用版本信息", "VERSION_UNAVAILABLE");
        }
    }

    @PluginMethod
    public void downloadAndInstall(PluginCall call) {
        final String url = call.getString("url");
        final String expectedSha = call.getString("sha256");
        if (url == null || !url.startsWith(RELEASE_PREFIX) || !url.endsWith("/" + APK_NAME)) {
            call.reject("更新地址不是首义行的官方发布地址", "INVALID_UPDATE_URL");
            return;
        }
        final String sha = expectedSha == null ? "" : expectedSha.trim().toLowerCase(Locale.ROOT);
        if (!sha.matches("^[a-f0-9]{64}$")) {
            call.reject("缺少有效的安装包校验值", "CHECKSUM_REQUIRED");
            return;
        }
        if (needsInstallPermission()) {
            openInstallPermissionSettings();
            JSObject result = new JSObject();
            result.put("status", "permission_required");
            call.resolve(result);
            return;
        }
        final Context context = getContext();
        new Thread(new Runnable() {
            @Override
            public void run() {
                performDownload(call, context, url, sha);
            }
        }, "shouyixing-update").start();
    }

    private boolean needsInstallPermission() {
        return Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
            && !getContext().getPackageManager().canRequestPackageInstalls();
    }

    private void openInstallPermissionSettings() {
        Context context = getContext();
        Intent intent = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES);
        intent.setData(Uri.parse("package:" + context.getPackageName()));
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            context.startActivity(intent);
        } catch (ActivityNotFoundException firstError) {
            Intent fallback = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
            fallback.setData(Uri.parse("package:" + context.getPackageName()));
            fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            context.startActivity(fallback);
        }
    }

    private void performDownload(PluginCall call, Context context, String urlText, String expectedSha) {
        File temp = null;
        HttpURLConnection connection = null;
        try {
            File folder = new File(context.getCacheDir(), "updates");
            if (!folder.isDirectory() && !folder.mkdirs()) {
                throw new IOException("无法创建更新缓存目录");
            }
            File apk = new File(folder, APK_NAME);
            if (apk.isFile() && expectedSha.equals(sha256(apk))) {
                emitProgress(100, apk.length(), apk.length());
                installApk(call, context, apk);
                return;
            }
            if (apk.exists() && !apk.delete()) {
                throw new IOException("无法清理上一版安装包");
            }
            temp = new File(folder, APK_NAME + ".download");
            if (temp.exists() && !temp.delete()) {
                throw new IOException("无法清理未完成的下载");
            }

            URL url = new URL(urlText);
            connection = (HttpURLConnection) url.openConnection();
            connection.setInstanceFollowRedirects(true);
            connection.setConnectTimeout(20000);
            connection.setReadTimeout(45000);
            connection.setRequestProperty("Accept", "application/octet-stream");
            connection.setRequestProperty("User-Agent", "ShouyixingUpdater/" + versionName(context));
            int status = connection.getResponseCode();
            if (status < 200 || status >= 300) {
                throw new IOException("下载服务器返回 HTTP " + status);
            }
            long total = connection.getContentLengthLong();
            if (total > MAX_APK_BYTES) {
                throw new IOException("安装包大小异常，已停止下载");
            }

            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            long received = 0;
            long lastNotice = 0;
            byte[] buffer = new byte[64 * 1024];
            try (InputStream input = connection.getInputStream();
                 FileOutputStream output = new FileOutputStream(temp)) {
                int count;
                while ((count = input.read(buffer)) != -1) {
                    output.write(buffer, 0, count);
                    digest.update(buffer, 0, count);
                    received += count;
                    if (received > MAX_APK_BYTES) {
                        throw new IOException("安装包大小异常，已停止下载");
                    }
                    long now = System.currentTimeMillis();
                    if (now - lastNotice >= 160) {
                        int percent = total > 0 ? (int) Math.min(100, received * 100 / total) : -1;
                        emitProgress(percent, received, total);
                        lastNotice = now;
                    }
                }
            }
            emitProgress(100, received, total > 0 ? total : received);

            String actual = hex(digest.digest());
            if (!expectedSha.equals(actual)) {
                throw new IOException("安装包校验失败，请重新下载");
            }
            if (total > 0 && received != total) {
                throw new IOException("安装包下载不完整，请重试");
            }
            if (!temp.renameTo(apk)) {
                throw new IOException("无法保存下载的安装包");
            }
            temp = null;
            installApk(call, context, apk);
        } catch (Exception error) {
            if (temp != null) temp.delete();
            String message = friendlyError(error);
            resolveOnUi(new Runnable() {
                @Override
                public void run() {
                    call.reject(message, "UPDATE_FAILED");
                }
            });
        } finally {
            if (connection != null) connection.disconnect();
        }
    }

    private void installApk(PluginCall call, Context context, File apk) {
        if (needsInstallPermission()) {
            runOnUi(new Runnable() {
                @Override
                public void run() {
                    openInstallPermissionSettings();
                    JSObject result = new JSObject();
                    result.put("status", "permission_required");
                    call.resolve(result);
                }
            });
            return;
        }
        final Uri uri;
        try {
            uri = FileProvider.getUriForFile(
                context,
                context.getPackageName() + ".fileprovider",
                apk
            );
        } catch (Exception error) {
            call.reject("无法准备安装文件：" + error.getMessage(), "INSTALL_FILE_ERROR");
            return;
        }
        final Intent intent = new Intent(Intent.ACTION_VIEW);
        intent.setDataAndType(uri, "application/vnd.android.package-archive");
        intent.setClipData(ClipData.newRawUri("shouyixing-update", uri));
        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
        runOnUi(new Runnable() {
            @Override
            public void run() {
                try {
                    context.startActivity(intent);
                    JSObject result = new JSObject();
                    result.put("status", "installer_opened");
                    result.put("size", apk.length());
                    call.resolve(result);
                } catch (ActivityNotFoundException error) {
                    call.reject("系统没有可用的安装程序", "INSTALL_UNAVAILABLE");
                } catch (SecurityException error) {
                    call.reject("系统未允许打开安装程序，请检查安装未知应用权限", "INSTALL_FORBIDDEN");
                }
            }
        });
    }

    private void emitProgress(final int percent, final long received, final long total) {
        runOnUi(new Runnable() {
            @Override
            public void run() {
                JSObject data = new JSObject();
                data.put("percent", percent);
                data.put("received", received);
                data.put("total", total);
                notifyListeners("downloadProgress", data);
            }
        });
    }

    private void runOnUi(Runnable action) {
        Activity activity = getActivity();
        if (activity != null) activity.runOnUiThread(action);
        else action.run();
    }

    private void resolveOnUi(Runnable action) {
        runOnUi(action);
    }

    private static String friendlyError(Exception error) {
        if (error instanceof UnknownHostException) {
            return "网络不可用，请检查连接后重试";
        }
        if (error instanceof SocketTimeoutException) {
            return "下载超时，请稍后重试";
        }
        String message = error.getMessage();
        return message == null || message.trim().isEmpty() ? "更新下载失败，请稍后重试" : message;
    }

    private static String versionName(Context context) {
        try {
            PackageInfo info = context.getPackageManager().getPackageInfo(context.getPackageName(), 0);
            return info.versionName == null ? "unknown" : info.versionName;
        } catch (PackageManager.NameNotFoundException error) {
            return "unknown";
        }
    }

    private static String sha256(File file) throws Exception {
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        byte[] buffer = new byte[64 * 1024];
        try (FileInputStream input = new FileInputStream(file)) {
            int count;
            while ((count = input.read(buffer)) != -1) {
                digest.update(buffer, 0, count);
            }
        }
        return hex(digest.digest());
    }

    private static String hex(byte[] bytes) {
        StringBuilder builder = new StringBuilder(bytes.length * 2);
        for (byte value : bytes) {
            builder.append(String.format(Locale.ROOT, "%02x", value & 0xff));
        }
        return builder.toString();
    }
}
