package com.myuoccjgc.shouyixing

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PointF
import android.graphics.RectF
import android.graphics.Typeface
import android.util.AttributeSet
import android.view.GestureDetector
import android.view.MotionEvent
import android.view.ScaleGestureDetector
import android.view.View
import kotlin.math.ceil
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * 原生画布地图：底图一次性栅格化到 Bitmap，拖动/双指缩放只重绘少量路线、标记和文字。
 * 不再依赖 WebView、backdrop-filter 或逐帧高成本模糊。
 */
class CampusMapView @JvmOverloads constructor(context: Context, attrs: AttributeSet? = null) : View(context, attrs) {
    var onPlaceTap: (String) -> Unit = {}
    var onZoomChange: (Int) -> Unit = {}

    private val density = resources.displayMetrics.density
    private val tileScale = 2f
    private var campus: CampusData? = null
    private var base: Bitmap? = null
    private var route: RouteResult? = null
    private var fromId: String = ""
    private var toId: String = ""
    private var userWorld: PointF? = null
    private var userAccuracy: Float = 0f
    private var baseScale = 1f
    private var zoom = 1f
    private var centerX = 0f
    private var centerY = 0f
    private var lastPercent = -1

    private val fill = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.FILL }
    private val stroke = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeCap = Paint.Cap.ROUND
        strokeJoin = Paint.Join.ROUND
    }
    private val textFill = Paint(Paint.ANTI_ALIAS_FLAG).apply { textAlign = Paint.Align.CENTER }
    private val textHalo = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        textAlign = Paint.Align.CENTER
        style = Paint.Style.STROKE
        strokeJoin = Paint.Join.ROUND
    }
    private val bitmapPaint = Paint(Paint.FILTER_BITMAP_FLAG or Paint.DITHER_FLAG)

    private val scaleDetector = ScaleGestureDetector(context, object : ScaleGestureDetector.SimpleOnScaleGestureListener() {
        override fun onScaleBegin(detector: ScaleGestureDetector): Boolean = true
        override fun onScale(detector: ScaleGestureDetector): Boolean {
            val fx = detector.focusX
            val fy = detector.focusY
            val wx = screenToWorldX(fx)
            val wy = screenToWorldY(fy)
            zoomAt(wx, wy, fx, fy, zoom * detector.scaleFactor)
            return true
        }
    })
    private val gestureDetector = GestureDetector(context, object : GestureDetector.SimpleOnGestureListener() {
        override fun onDown(e: MotionEvent): Boolean = true
        override fun onScroll(e1: MotionEvent?, e2: MotionEvent, distanceX: Float, distanceY: Float): Boolean {
            if (e2.pointerCount > 1 || scaleDetector.isInProgress) return false
            centerX += distanceX / zoom
            centerY += distanceY / zoom
            clampCenter()
            invalidate()
            return true
        }
        override fun onSingleTapUp(e: MotionEvent): Boolean {
            val c = campus ?: return false
            var best: Place? = null
            var bestD = 24f * density
            for (p in c.places) {
                val dx = screenX(p.x) - e.x
                val dy = screenY(p.y) - e.y
                val d = kotlin.math.sqrt(dx * dx + dy * dy)
                if (d < bestD) { bestD = d; best = p }
            }
            best?.let { onPlaceTap(it.id); return true }
            return true
        }
        override fun onDoubleTap(e: MotionEvent): Boolean {
            val wx = screenToWorldX(e.x)
            val wy = screenToWorldY(e.y)
            zoomAt(wx, wy, e.x, e.y, zoom * 1.55f)
            return true
        }
    })

    init {
        isClickable = true
        isFocusable = true
        contentDescription = "可拖动、双指缩放的离线校园地图"
    }

    fun setCampus(next: CampusData) {
        if (campus?.id == next.id && base != null) return
        campus = next
        route = null
        fromId = ""
        toId = ""
        base?.recycle()
        base = renderBase(next)
        if (width > 0 && height > 0) fit()
    }

    fun setRouteInfo(result: RouteResult?, from: String, to: String) {
        route = result
        fromId = from
        toId = to
        invalidate()
    }

    fun setUserLocation(campusId: String, location: UserLocation?) {
        userWorld = if (location != null && campusId == campus?.id) CampusGeo.toMap(campusId, location.latitude, location.longitude) else null
        userAccuracy = location?.accuracy ?: 0f
        invalidate()
    }

    fun zoomBy(factor: Float) = zoomAt(screenToWorldX(width / 2f), screenToWorldY(height / 2f), width / 2f, height / 2f, zoom * factor)
    fun resetView() = fit()

    override fun onSizeChanged(w: Int, h: Int, oldw: Int, oldh: Int) {
        super.onSizeChanged(w, h, oldw, oldh)
        if (campus != null && w > 0 && h > 0) fit()
    }

    private fun fit() {
        val c = campus ?: return
        if (width <= 0 || height <= 0) return
        val vb = c.viewBox
        val left = 16f * density
        val right = 58f * density
        val top = 58f * density
        val bottom = 32f * density
        baseScale = min((width - left - right) / vb.width(), (height - top - bottom) / vb.height()).coerceAtLeast(0.001f)
        zoom = baseScale
        val targetX = (left + width - right) / 2f
        val targetY = (top + height - bottom) / 2f
        centerX = vb.centerX() - (targetX - width / 2f) / zoom
        centerY = vb.centerY() - (targetY - height / 2f) / zoom
        notifyZoom()
        invalidate()
    }

    private fun currentPercent(): Int = (zoom / baseScale * 100f).roundToInt()
    private fun notifyZoom() {
        val p = currentPercent()
        if (p != lastPercent) { lastPercent = p; onZoomChange(p) }
    }

    private fun screenX(wx: Float) = (wx - centerX) * zoom + width / 2f
    private fun screenY(wy: Float) = (wy - centerY) * zoom + height / 2f
    private fun screenToWorldX(x: Float) = centerX + (x - width / 2f) / zoom
    private fun screenToWorldY(y: Float) = centerY + (y - height / 2f) / zoom

    private fun zoomAt(wx: Float, wy: Float, screenX: Float, screenY: Float, target: Float) {
        if (baseScale <= 0f) return
        val next = target.coerceIn(baseScale * 0.82f, baseScale * 4.2f)
        zoom = next
        centerX = wx - (screenX - width / 2f) / zoom
        centerY = wy - (screenY - height / 2f) / zoom
        clampCenter()
        notifyZoom()
        invalidate()
    }

    private fun clampCenter() {
        val c = campus ?: return
        val vb = c.viewBox
        val halfW = width / 2f / zoom
        val halfH = height / 2f / zoom
        centerX = centerX.coerceIn(vb.left + halfW, vb.right - halfW).takeIf { vb.width() > halfW * 2f } ?: vb.centerX()
        centerY = centerY.coerceIn(vb.top + halfH, vb.bottom - halfH).takeIf { vb.height() > halfH * 2f } ?: vb.centerY()
    }

    override fun onTouchEvent(event: MotionEvent): Boolean {
        parent?.requestDisallowInterceptTouchEvent(true)
        if (event.actionMasked == MotionEvent.ACTION_DOWN) performClick()
        scaleDetector.onTouchEvent(event)
        gestureDetector.onTouchEvent(event)
        if (event.actionMasked == MotionEvent.ACTION_UP || event.actionMasked == MotionEvent.ACTION_CANCEL) {
            parent?.requestDisallowInterceptTouchEvent(false)
        }
        return true
    }

    override fun performClick(): Boolean {
        super.performClick()
        return true
    }

    // ---------- 一次性底图渲染 ----------
    private fun buildPath(points: List<PointF>, holes: List<List<PointF>>, vb: RectF): Path {
        val path = Path().apply { fillType = Path.FillType.EVEN_ODD }
        fun addPoly(poly: List<PointF>) {
            if (poly.isEmpty()) return
            path.moveTo((poly[0].x - vb.left) * tileScale, (poly[0].y - vb.top) * tileScale)
            for (i in 1 until poly.size) path.lineTo((poly[i].x - vb.left) * tileScale, (poly[i].y - vb.top) * tileScale)
            path.close()
        }
        addPoly(points)
        holes.forEach { addPoly(it) }
        return path
    }

    private fun areaColor(kind: String, sport: String): Int = when (kind) {
        "water" -> 0xFF173C50.toInt()
        "forest", "grove" -> if (kind == "forest") 0xFF19342C.toInt() else 0xFF203C30.toInt()
        "grass" -> 0xFF20392E.toInt()
        "track" -> 0xFF704737.toInt()
        "track_inner" -> 0xFF203D31.toInt()
        "sports_centre" -> 0xFF202B31.toInt()
        "pitch" -> when {
            sport.contains("tennis") || sport.contains("badminton") -> 0xFF2A414A.toInt()
            sport.contains("basketball") -> 0xFF2E3C47.toInt()
            else -> 0xFF223C38.toInt()
        }
        "court_base" -> 0xFF654236.toInt()
        "court_blue" -> 0xFF25546A.toInt()
        "court_small" -> 0xFF246577.toInt()
        "asphalt", "parking" -> 0xFF1B2128.toInt()
        "pathway", "garden_path" -> 0xFF252D33.toInt()
        "plaza" -> 0xFF222A30.toInt()
        "plaza_soft" -> 0xFF1E282E.toInt()
        "terrace" -> 0xFF1B252B.toInt()
        else -> 0xFF1E282D.toInt()
    }

    private fun renderBase(c: CampusData): Bitmap {
        val vb = c.viewBox
        val w = ceil(vb.width() * tileScale).toInt().coerceAtLeast(1)
        val h = ceil(vb.height() * tileScale).toInt().coerceAtLeast(1)
        val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val cv = Canvas(bmp)
        cv.drawColor(0xFF151B20.toInt())
        val m = c.map
        // 校园轮廓
        stroke.strokeWidth = 1.5f * tileScale
        for (poly in m.bounds) {
            val path = buildPath(poly, emptyList(), vb)
            fill.color = 0xFF151C20.toInt()
            cv.drawPath(path, fill)
            stroke.color = 0xFF314044.toInt()
            cv.drawPath(path, stroke)
        }
        // 绿地、水面、运动场地
        for (a in m.areas) {
            val path = buildPath(a.poly, a.holes, vb)
            fill.color = areaColor(a.kind, a.sport)
            cv.drawPath(path, fill)
            if (a.kind == "water") {
                stroke.color = 0xFF26526A.toInt()
                stroke.strokeWidth = 1.6f * tileScale
                cv.drawPath(path, stroke)
            } else if (a.kind == "plaza" || a.kind == "plaza_soft" || a.kind == "pathway" || a.kind == "garden_path") {
                stroke.color = 0x33102028
                stroke.strokeWidth = 0.8f * tileScale
                cv.drawPath(path, stroke)
            }
        }
        // 绿植颗粒（底图只画一次）
        val treeColors = intArrayOf(0xFF2B5745.toInt(), 0xFF32624B.toInt(), 0xFF28503F.toInt())
        for (t in m.trees) {
            fill.color = treeColors[t.tone.coerceIn(0, 2)]
            fill.alpha = 205
            cv.drawCircle((t.x - vb.left) * tileScale, (t.y - vb.top) * tileScale, max(0.85f, t.r) * tileScale, fill)
        }
        fill.alpha = 255
        // 道路：先描深色边缘，再描路面
        val drawOrder = listOf("footway", "cycleway", "service", "residential")
        for (kind in drawOrder) {
            for (r in m.roads) if (r.kind == kind && r.points.size > 1) {
                val p = Path()
                p.moveTo((r.points[0].x - vb.left) * tileScale, (r.points[0].y - vb.top) * tileScale)
                for (i in 1 until r.points.size) p.lineTo((r.points[i].x - vb.left) * tileScale, (r.points[i].y - vb.top) * tileScale)
                stroke.color = 0xFF141A20.toInt()
                stroke.strokeWidth = max(1.8f, r.width * tileScale + 2.2f)
                cv.drawPath(p, stroke)
                stroke.color = when (kind) {
                    "residential" -> 0xFF3B4851.toInt()
                    "cycleway" -> 0xFF2D5B55.toInt()
                    "footway" -> 0xFF4A575D.toInt()
                    else -> 0xFF303C43.toInt()
                }
                stroke.strokeWidth = max(1.2f, r.width * tileScale)
                if (r.synthetic) {
                    stroke.color = 0xFF45545B.toInt()
                    stroke.pathEffect = android.graphics.DashPathEffect(floatArrayOf(5.5f * tileScale, 3.5f * tileScale), 0f)
                } else stroke.pathEffect = null
                cv.drawPath(p, stroke)
                stroke.pathEffect = null
            }
        }
        // 建筑
        for (b in m.buildings) {
            val path = buildPath(b.poly, b.holes, vb)
            fill.color = 0xFF27313A.toInt()
            cv.drawPath(path, fill)
            stroke.pathEffect = null
            stroke.color = 0xFF3C4A55.toInt()
            stroke.strokeWidth = 1.2f * tileScale
            cv.drawPath(path, stroke)
        }
        return bmp
    }

    // ---------- 每帧叠加 ----------
    override fun onDraw(canvas: Canvas) {
        super.onDraw(canvas)
        val c = campus ?: return
        val b = base ?: return
        val vb = c.viewBox
        val dest = RectF(
            (vb.left - centerX) * zoom + width / 2f, (vb.top - centerY) * zoom + height / 2f,
            (vb.right - centerX) * zoom + width / 2f, (vb.bottom - centerY) * zoom + height / 2f
        )
        canvas.drawBitmap(b, null, dest, bitmapPaint)

        val ratio = zoom / baseScale
        // 路线
        val r = route
        if (r != null && r.path.size > 1) {
            val p = Path()
            p.moveTo(screenX(r.path[0].x), screenY(r.path[0].y))
            for (i in 1 until r.path.size) p.lineTo(screenX(r.path[i].x), screenY(r.path[i].y))
            canvas.drawPath(p, Paint(Paint.ANTI_ALIAS_FLAG).apply {
                style = Paint.Style.STROKE; strokeCap = Paint.Cap.ROUND; strokeJoin = Paint.Join.ROUND
                color = 0xFFFF8463.toInt(); alpha = 48; strokeWidth = 10f * density
            })
            canvas.drawPath(p, Paint(Paint.ANTI_ALIAS_FLAG).apply {
                style = Paint.Style.STROKE; strokeCap = Paint.Cap.ROUND; strokeJoin = Paint.Join.ROUND
                color = 0xFF181B20.toInt(); alpha = 210; strokeWidth = 6.6f * density
            })
            canvas.drawPath(p, Paint(Paint.ANTI_ALIAS_FLAG).apply {
                style = Paint.Style.STROKE; strokeCap = Paint.Cap.ROUND; strokeJoin = Paint.Join.ROUND
                color = 0xFFFF8C68.toInt(); strokeWidth = 4.2f * density
            })
        }
        // 建筑/分区标注，按缩放分级显示
        for (l in c.map.labels) {
            if (l.text.isBlank()) continue
            val major = l.size == "major" || l.kind == "major"
            val water = l.kind == "water"
            if (!major && !water && ratio < 0.92f) continue
            val x = screenX(l.x)
            val y = screenY(l.y)
            if (x < -80 || x > width + 80 || y < -30 || y > height + 30) continue
            val sp = if (major) 12.6f else if (water) 11.5f else 10.2f
            textFill.textSize = sp * resources.displayMetrics.scaledDensity
            textHalo.textSize = textFill.textSize
            textFill.typeface = if (major) Typeface.create("sans-serif-medium", Typeface.NORMAL) else Typeface.create("sans-serif", Typeface.NORMAL)
            textHalo.typeface = textFill.typeface
            val color = when {
                water -> 0xFF9BD5E4.toInt()
                major -> 0xFFE5EEEB.toInt()
                l.kind == "district" -> 0xFF9CB5AB.toInt()
                else -> 0xFFC5D3D0.toInt()
            }
            val baseline = y - (textFill.ascent() + textFill.descent()) / 2f
            if (major) {
                val tw = textFill.measureText(l.text)
                val bg = Paint(Paint.ANTI_ALIAS_FLAG).apply { this.color = 0xE61A222A.toInt() }
                val padH = 6.5f * density
                val boxH = 20f * density
                canvas.drawRoundRect(RectF(x - tw / 2 - padH, y - boxH / 2, x + tw / 2 + padH, y + boxH / 2), 7f * density, 7f * density, bg)
            } else {
                textHalo.style = Paint.Style.STROKE
                textHalo.strokeWidth = 2.6f * density
                textHalo.color = 0xCC13191E.toInt()
                canvas.drawText(l.text, x, baseline, textHalo)
            }
            textFill.color = color
            canvas.drawText(l.text, x, baseline, textFill)
        }
        // 地点标记
        for (p in c.places) {
            val activeStart = p.id == fromId
            val activeEnd = p.id == toId
            if (activeStart || activeEnd) continue
            val x = screenX(p.x)
            val y = screenY(p.y)
            if (x < -20 || x > width + 20 || y < -20 || y > height + 20) continue
            fill.color = 0x338DC4D1
            canvas.drawCircle(x, y, 6.8f * density, fill)
            fill.color = 0xFFE6C58C.toInt()
            canvas.drawCircle(x, y, 3.0f * density, fill)
            stroke.color = 0xFF1A242A.toInt()
            stroke.strokeWidth = 1.5f * density
            stroke.pathEffect = null
            canvas.drawCircle(x, y, 3.0f * density, stroke)
        }
        // 起终点标记
        fun drawEndpoint(p: Place, label: String, color: Int) {
            val x = screenX(p.x)
            val y = screenY(p.y)
            fill.color = color
            fill.alpha = 36
            canvas.drawCircle(x, y, 23f * density, fill)
            fill.alpha = 255
            fill.color = color
            canvas.drawCircle(x, y, 14.5f * density, fill)
            stroke.color = 0xFFEDF3F8.toInt()
            stroke.strokeWidth = 2.2f * density
            canvas.drawCircle(x, y, 14.5f * density, stroke)
            textFill.color = 0xFF10171D.toInt()
            textFill.textSize = 12.5f * density
            textFill.typeface = Typeface.create("sans-serif", Typeface.BOLD)
            val baseline = y - (textFill.ascent() + textFill.descent()) / 2f
            canvas.drawText(label, x, baseline, textFill)
            val tagPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { this.color = 0xF21B242D.toInt() }
            val tag = if (label == "起") "起点 · ${p.title}" else "终点 · ${p.title}"
            val tagText = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                this.color = 0xFFF0F4F7.toInt(); textSize = 10.5f * density; textAlign = Paint.Align.CENTER
                typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
            }
            val tw = tagText.measureText(tag)
            val cy = y - 30f * density
            canvas.drawRoundRect(RectF(x - tw / 2 - 8f * density, cy - 10f * density, x + tw / 2 + 8f * density, cy + 10f * density), 10f * density, 10f * density, tagPaint)
            canvas.drawText(tag, x, cy - (tagText.ascent() + tagText.descent()) / 2f, tagText)
        }
        if (r != null) {
            val from = c.place(r.fromId)
            val to = c.place(r.toId)
            if (from != null && to != null && from.id != to.id) {
                drawEndpoint(from, "起", 0xFF9FC2FF.toInt())
                drawEndpoint(to, "终", 0xFFFF9876.toInt())
            } else if (to != null) drawEndpoint(to, "终", 0xFFFF9876.toInt())
        }
        // 本机定位：精度圈 + 蓝点；位置不会离开设备。
        userWorld?.let { w ->
            val x = screenX(w.x)
            val y = screenY(w.y)
            if (x in -90f..width + 90f && y in -90f..height + 90f) {
                val radius = (userAccuracy.coerceIn(3f, 500f) * zoom).coerceAtLeast(14f * density)
                fill.color = 0x552F9BFF
                canvas.drawCircle(x, y, radius, fill)
                stroke.color = 0x883D9BFF.toInt()
                stroke.strokeWidth = 1.2f * density
                stroke.pathEffect = null
                canvas.drawCircle(x, y, radius, stroke)
                fill.color = 0xFFF5FAFF.toInt()
                canvas.drawCircle(x, y, 11.5f * density, fill)
                fill.color = 0xFF2487F5.toInt()
                canvas.drawCircle(x, y, 8f * density, fill)
                fill.color = 0xFFF5FAFF.toInt()
                canvas.drawCircle(x, y, 2.5f * density, fill)
            }
        }
    }
}
