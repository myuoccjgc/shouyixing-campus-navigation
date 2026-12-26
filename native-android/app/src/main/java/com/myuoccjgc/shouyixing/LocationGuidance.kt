package com.myuoccjgc.shouyixing

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.pm.PackageManager
import android.graphics.PointF
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.Bundle
import android.os.Looper
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.core.content.ContextCompat
import kotlinx.coroutines.flow.MutableStateFlow
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.roundToInt

/** 一次真实系统定位；经纬度只在本机内存中用于换算地图坐标。 */
data class UserLocation(
    val latitude: Double, val longitude: Double, val accuracy: Float, val timestamp: Long
)

data class LiveProgress(
    val along: Float, val total: Float, val remaining: Float, val offRoute: Float,
    val nearest: PointF, val stepIndex: Int, val percent: Int
)

/** 与网页版 geolocation.js 使用完全相同的 WGS-84 → 校园米制坐标。 */
object CampusGeo {
    private data class Origin(val lat: Double, val lon: Double, val blender: Boolean = false)
    private val origins = mapOf(
        "wuchang" to Origin(30.49, 114.3025),
        "jiayu" to Origin(29.9584, 113.95248, blender = true)
    )

    fun toMap(campusId: String, lat: Double, lon: Double): PointF {
        val o = origins[campusId] ?: origins.getValue("wuchang")
        val de = (lon - o.lon) * 111320.0 * cos(Math.toRadians(o.lat))
        val dn = (lat - o.lat) * 110574.0
        return if (o.blender) PointF((-0.81604214 * de - 0.57799241 * dn).toFloat(), (-0.57799241 * de + 0.81604214 * dn).toFloat())
        else PointF(de.toFloat(), dn.toFloat())
    }

    fun distanceMeters(lat1: Double, lon1: Double, lat2: Double, lon2: Double): Float {
        val dLat = Math.toRadians(lat2 - lat1)
        val dLon = Math.toRadians(lon2 - lon1)
        val a = kotlin.math.sin(dLat / 2) * kotlin.math.sin(dLat / 2) +
            cos(Math.toRadians(lat1)) * cos(Math.toRadians(lat2)) * kotlin.math.sin(dLon / 2) * kotlin.math.sin(dLon / 2)
        return (6371008.8 * 2 * kotlin.math.atan2(kotlin.math.sqrt(a), kotlin.math.sqrt((1 - a).coerceAtLeast(0.0)))).toFloat()
    }

    fun distanceToOrigin(campusId: String, loc: UserLocation): Float {
        val o = origins[campusId] ?: origins.getValue("wuchang")
        return distanceMeters(loc.latitude, loc.longitude, o.lat, o.lon)
    }

    fun nearestCampus(loc: UserLocation): String = origins.keys.minByOrNull { distanceToOrigin(it, loc) } ?: "wuchang"
}

/** 只在打开应用期间订阅系统位置；退出页面即停止，不写存储、不上传。 */
class LocationController(context: Context) {
    private val appContext = context.applicationContext
    private val manager = appContext.getSystemService(Context.LOCATION_SERVICE) as LocationManager
    var fix by mutableStateOf<UserLocation?>(null)
        private set
    var tracking by mutableStateOf(false)
        private set
    var message by mutableStateOf<String?>(null)
        private set

    private val listener = object : LocationListener {
        override fun onLocationChanged(location: Location) = accept(location)
        @Deprecated("Deprecated in Java")
        override fun onStatusChanged(provider: String?, status: Int, extras: Bundle?) {}
        override fun onProviderEnabled(provider: String) {}
        override fun onProviderDisabled(provider: String) {}
    }

    private fun hasPermission(): Boolean = ContextCompat.checkSelfPermission(appContext, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED ||
        ContextCompat.checkSelfPermission(appContext, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED

    private fun accept(location: Location) {
        val old = fix
        if (old != null && location.time < old.timestamp && old.timestamp - location.time < 60_000L) return
        fix = UserLocation(location.latitude, location.longitude, if (location.hasAccuracy()) location.accuracy else 0f, location.time)
        message = null
    }

    @SuppressLint("MissingPermission")
    fun start() {
        if (!hasPermission()) { message = "需要定位权限才能使用当前位置"; return }
        val providers = buildList {
            if (manager.allProviders.contains(LocationManager.GPS_PROVIDER)) add(LocationManager.GPS_PROVIDER)
            if (manager.allProviders.contains(LocationManager.NETWORK_PROVIDER)) add(LocationManager.NETWORK_PROVIDER)
        }
        if (providers.isEmpty()) { message = "此设备未开启定位服务，请到系统设置中开启"; return }
        runCatching {
            for (provider in providers) {
                manager.getLastKnownLocation(provider)?.let(::accept)
                manager.requestLocationUpdates(provider, 1000L, 1f, listener, Looper.getMainLooper())
            }
            tracking = true
        }.onFailure {
            message = if (it is SecurityException) "定位权限不可用，请重新授予权限" else "暂时无法读取系统定位"
            tracking = false
        }
    }

    fun refresh() {
        stop()
        start()
    }

    fun onPermissionDenied() {
        tracking = false
        message = "未获得定位权限；地图与步行路线仍可离线使用"
    }

    fun stop() {
        runCatching { manager.removeUpdates(listener) }
        tracking = false
    }
}

/** 把 GPS 投影到当前路线：用于进度、剩余距离、偏航检测和自动推进步骤。 */
object LiveNavigation {
    fun project(route: RouteResult, world: PointF): LiveProgress {
        val path = route.path
        if (path.size < 2) return LiveProgress(0f, 0f, 0f, hypot(world.x - (path.firstOrNull()?.x ?: world.x), world.y - (path.firstOrNull()?.y ?: world.y)), world, 0, 100)
        var cumulative = 0f
        var best = Float.POSITIVE_INFINITY
        var bestAlong = 0f
        var nearest = path[0]
        for (i in 1 until path.size) {
            val a = path[i - 1]
            val b = path[i]
            val dx = b.x - a.x
            val dy = b.y - a.y
            val len2 = dx * dx + dy * dy
            val len = kotlin.math.sqrt(len2)
            if (len < 0.0001f) continue
            val t = (((world.x - a.x) * dx + (world.y - a.y) * dy) / len2).coerceIn(0f, 1f)
            val px = a.x + dx * t
            val py = a.y + dy * t
            val d = hypot(world.x - px, world.y - py)
            if (d < best) { best = d; bestAlong = cumulative + len * t; nearest = PointF(px, py) }
            cumulative += len
        }
        val total = cumulative
        val along = bestAlong.coerceIn(0f, total)
        var walked = 0f
        var stepIndex = 0
        for (i in route.steps.indices) {
            val step = route.steps[i]
            if (step.type == "finish") { stepIndex = i; break }
            walked += step.distance
            if (along <= walked + 0.5f) { stepIndex = i; break }
            stepIndex = (i + 1).coerceAtMost(route.steps.lastIndex)
        }
        return LiveProgress(along, total, (total - along).coerceAtLeast(0f), best, nearest, stepIndex, if (total <= 0.01f) 100 else ((along / total) * 100f).roundToInt().coerceIn(0, 100))
    }

    fun arrived(route: RouteResult, loc: UserLocation, progress: LiveProgress): Boolean {
        if (progress.remaining > 22f) return false
        val dest = route.path.lastOrNull() ?: return false
        val world = CampusGeo.toMap(route.campusId, loc.latitude, loc.longitude)
        val tolerance = maxOf(18f, loc.accuracy.coerceAtMost(35f))
        return hypot(world.x - dest.x, world.y - dest.y) <= tolerance
    }
}
