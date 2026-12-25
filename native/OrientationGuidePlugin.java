package com.myuoccjgc.shouyixing;

import android.content.Context;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * 首义行 · 手机朝向传感器。
 *
 * 只读取本机方向传感器，不访问网络、不需要运行时权限。
 * 把融合后的旋转矢量换算成“手机顶部指向”的罗盘航向（0°=北，90°=东，顺时针增加），
 * 持续通过 heading 事件交给页面做平滑与地图旋转。没有指南针的设备会明确返回不可用，
 * 页面据此退回北朝上并使用 GPS 行进方向。
 */
@CapacitorPlugin(name = "OrientationGuide")
public class OrientationGuidePlugin extends Plugin implements SensorEventListener {
    private SensorManager sensorManager;
    private Sensor rotationSensor;
    private boolean listening = false;
    private int sensorAccuracy = SensorManager.SENSOR_STATUS_ACCURACY_HIGH;
    private final float[] rotationMatrix = new float[9];

    @Override
    public void load() {
        try {
            sensorManager = (SensorManager) getContext().getSystemService(Context.SENSOR_SERVICE);
            if (sensorManager != null) {
                // TYPE_ROTATION_VECTOR 融合加速度计、陀螺仪和磁力计，稳定且省电；
                // 个别设备只提供地磁旋转矢量，作为兼容后备。
                rotationSensor = sensorManager.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR);
                if (rotationSensor == null) {
                    rotationSensor = sensorManager.getDefaultSensor(Sensor.TYPE_GEOMAGNETIC_ROTATION_VECTOR);
                }
            }
        } catch (RuntimeException error) {
            sensorManager = null;
            rotationSensor = null;
        }
    }

    @PluginMethod
    public void start(PluginCall call) {
        if (sensorManager == null || rotationSensor == null) {
            call.reject("此设备没有可用的方向传感器，可以继续使用北朝上地图。", "SENSOR_UNAVAILABLE");
            return;
        }
        if (!listening) {
            sensorAccuracy = SensorManager.SENSOR_STATUS_ACCURACY_HIGH;
            boolean registered;
            try {
                registered = sensorManager.registerListener(this, rotationSensor, SensorManager.SENSOR_DELAY_UI);
            } catch (RuntimeException error) {
                registered = false;
            }
            if (!registered) {
                call.reject("方向传感器暂时无法启动，请稍后重试。", "SENSOR_UNAVAILABLE");
                return;
            }
            listening = true;
        }
        JSObject result = new JSObject();
        result.put("active", true);
        result.put("sensor", rotationSensor.getName());
        call.resolve(result);
    }

    @PluginMethod
    public void stop(PluginCall call) {
        removeSensorListener();
        JSObject result = new JSObject();
        result.put("active", false);
        call.resolve(result);
    }

    @PluginMethod
    public void getStatus(PluginCall call) {
        JSObject result = new JSObject();
        result.put("available", rotationSensor != null);
        result.put("active", listening);
        result.put("accuracy", sensorAccuracy);
        call.resolve(result);
    }

    private void removeSensorListener() {
        if (listening && sensorManager != null) {
            try { sensorManager.unregisterListener(this); } catch (RuntimeException ignored) { /* Activity 可能已销毁 */ }
        }
        listening = false;
    }

    @Override
    public void onSensorChanged(SensorEvent event) {
        if (!listening || event == null || event.values == null || event.values.length < 3) return;
        try {
            SensorManager.getRotationMatrixFromVector(rotationMatrix, event.values);
            // 旋转矩阵把设备坐标转换到世界坐标（东、北、上）。
            // 手机顶部方向是设备 +Y：取它的东向、北向分量即可得到水平面航向，
            // 无论手机是平放还是竖直举起都有效。0°=北、90°=东。
            double east = rotationMatrix[1];
            double north = rotationMatrix[4];
            if (!Double.isFinite(east) || !Double.isFinite(north) || Math.hypot(east, north) < 0.01) return;
            double heading = Math.toDegrees(Math.atan2(east, north));
            heading %= 360.0;
            if (heading < 0) heading += 360.0;

            JSObject data = new JSObject();
            data.put("heading", heading);
            data.put("accuracy", sensorAccuracy);
            data.put("accuracyDeg", estimatedErrorDegrees(sensorAccuracy));
            data.put("usable", sensorAccuracy != SensorManager.SENSOR_STATUS_UNRELIABLE);
            data.put("timestamp", System.currentTimeMillis());
            notifyListeners("heading", data);
        } catch (RuntimeException ignored) {
            // 个别厂商传感器偶发异常读数：丢弃这一帧，下一次正常读数会继续更新。
        }
    }

    private double estimatedErrorDegrees(int accuracy) {
        if (accuracy == SensorManager.SENSOR_STATUS_ACCURACY_HIGH) return 8.0;
        if (accuracy == SensorManager.SENSOR_STATUS_ACCURACY_MEDIUM) return 25.0;
        if (accuracy == SensorManager.SENSOR_STATUS_ACCURACY_LOW) return 60.0;
        return 0.0;
    }

    @Override
    public void onAccuracyChanged(Sensor sensor, int accuracy) {
        if (sensor != null && sensor.getType() == rotationSensorType()) sensorAccuracy = accuracy;
    }

    private int rotationSensorType() {
        return rotationSensor == null ? Sensor.TYPE_ROTATION_VECTOR : rotationSensor.getType();
    }

    @Override
    protected void handleOnDestroy() {
        removeSensorListener();
        super.handleOnDestroy();
    }
}
