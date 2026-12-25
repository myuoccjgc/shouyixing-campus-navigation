package com.myuoccjgc.shouyixing;

import android.media.AudioAttributes;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.Locale;

/**
 * 首义行离线语音提醒：使用手机自带的 TextToSpeech 引擎播报转弯、重算和到达。
 * 只接收页面传入的简短提醒文字，不读取页面内容，也不访问网络。
 * 如果设备没有可用的中文语音引擎，会把错误交还页面，由页面降级到震动和文字。
 */
@CapacitorPlugin(name = "VoiceGuide")
public class VoiceGuidePlugin extends Plugin {
    private final Object lock = new Object();
    private TextToSpeech engine;
    private boolean ready = false;
    private boolean unavailable = false;
    private PluginCall pendingCall;
    private String pendingText;
    private float pendingRate = 1.02f;

    @Override
    public void load() {
        engine = new TextToSpeech(getContext(), status -> onEngineReady(status));
    }

    private void onEngineReady(int status) {
        boolean ok = false;
        if (status == TextToSpeech.SUCCESS && engine != null) {
            try {
                int language = engine.setLanguage(Locale.SIMPLIFIED_CHINESE);
                if (language == TextToSpeech.LANG_MISSING_DATA || language == TextToSpeech.LANG_NOT_SUPPORTED) {
                    language = engine.setLanguage(Locale.CHINESE);
                }
                ok = language != TextToSpeech.LANG_MISSING_DATA && language != TextToSpeech.LANG_NOT_SUPPORTED;
                if (ok) {
                    engine.setSpeechRate(1.02f);
                    engine.setAudioAttributes(new AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_ASSISTANCE_NAVIGATION_GUIDANCE)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                        .build());
                }
            } catch (RuntimeException error) {
                ok = false;
            }
        }

        PluginCall queuedCall;
        String queuedText;
        float queuedRate;
        synchronized (lock) {
            ready = ok;
            unavailable = !ok;
            queuedCall = pendingCall;
            queuedText = pendingText;
            queuedRate = pendingRate;
            pendingCall = null;
            pendingText = null;
        }
        if (queuedCall == null) return;
        if (ok) {
            speakNow(queuedCall, queuedText, queuedRate);
        } else {
            queuedCall.reject("此手机没有可用的语音引擎，请改用文字或震动提醒。", "TTS_UNAVAILABLE");
        }
    }

    @PluginMethod
    public void speak(PluginCall call) {
        String text = call.getString("text", "").trim();
        if (text.isEmpty()) {
            call.reject("没有可播报的提醒文字", "EMPTY_TEXT");
            return;
        }
        if (text.length() > 400) text = text.substring(0, 400);
        float rate = (float) call.getData().optDouble("rate", 1.02d);
        if (Double.isNaN(rate) || Double.isInfinite(rate)) rate = 1.02f;
        rate = Math.max(0.6f, Math.min(1.5f, rate));

        PluginCall replaced = null;
        boolean canSpeakNow = false;
        boolean failed = false;
        synchronized (lock) {
            if (ready) {
                canSpeakNow = true;
            } else if (unavailable) {
                failed = true;
            } else {
                replaced = pendingCall;
                pendingCall = call;
                pendingText = text;
                pendingRate = rate;
            }
        }
        if (failed) {
            call.reject("此手机没有可用的语音引擎，请改用文字或震动提醒。", "TTS_UNAVAILABLE");
            return;
        }
        if (canSpeakNow) {
            speakNow(call, text, rate);
            return;
        }
        if (replaced != null) {
            // A newer reminder replaced the one still waiting for the engine.
            JSObject result = new JSObject();
            result.put("status", "superseded");
            replaced.resolve(result);
        }
    }

    private void speakNow(PluginCall call, String text, float rate) {
        try {
            engine.setSpeechRate(rate);
            int result = engine.speak(text, TextToSpeech.QUEUE_FLUSH, new Bundle(), "shouyixing-" + System.nanoTime());
            if (result == TextToSpeech.SUCCESS) {
                JSObject response = new JSObject();
                response.put("status", "speaking");
                call.resolve(response);
            } else {
                call.reject("系统语音未能开始播报", "TTS_FAILED");
            }
        } catch (RuntimeException error) {
            call.reject("系统语音暂不可用", "TTS_FAILED");
        }
    }

    @PluginMethod
    public void stop(PluginCall call) {
        PluginCall waiting;
        synchronized (lock) {
            waiting = pendingCall;
            pendingCall = null;
            pendingText = null;
        }
        if (waiting != null) {
            JSObject result = new JSObject();
            result.put("status", "cancelled");
            waiting.resolve(result);
        }
        try {
            if (engine != null) engine.stop();
        } catch (RuntimeException ignored) {
            // Stopping an engine that has not finished starting is harmless.
        }
        call.resolve();
    }

    @Override
    protected void handleOnDestroy() {
        synchronized (lock) {
            ready = false;
            unavailable = true;
        }
        try {
            if (engine != null) {
                engine.stop();
                engine.shutdown();
            }
        } catch (RuntimeException ignored) {
            // The activity and its speech engine are already being torn down.
        }
        engine = null;
        super.handleOnDestroy();
    }
}
