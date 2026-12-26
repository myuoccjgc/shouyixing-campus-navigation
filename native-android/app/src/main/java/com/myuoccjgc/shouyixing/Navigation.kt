package com.myuoccjgc.shouyixing

import android.graphics.PointF
import java.util.Locale
import kotlin.math.atan2
import kotlin.math.ceil
import kotlin.math.roundToInt
import kotlin.math.sqrt

data class RouteMode(val id: String, val label: String, val hint: String, val weight: Float)
data class RouteStep(
    val index: Int, val type: String, val title: String, val detail: String,
    val distance: Float, val distanceText: String, val points: List<PointF>, val synthetic: Boolean
)
data class RouteResult(
    val campusId: String, val fromId: String, val toId: String, val modeId: String, val modeLabel: String,
    val distance: Float, val distanceText: String, val minutes: Int, val minutesText: String,
    val kcal: Int, val shadePct: Int, val shadeLabel: String, val steps: List<RouteStep>,
    val path: List<PointF>, val syntheticPct: Int, val samePlace: Boolean
)

/** 离线路线引擎，权重和文案与已在网页版验证的 navigation.js 保持一致。 */
object CampusNavigator {
    val modes = listOf(
        RouteMode("recommended", "推荐", "均衡距离与树荫，适合大多数时候。", 0.38f),
        RouteMode("shade", "林荫优先", "宁可多走一点，也尽量走在树荫下。", 3.4f),
        RouteMode("shortest", "最短", "只计算距离，不绕路。", 0f)
    )
    private const val WALK_SPEED = 72f

    private data class Group(
        var accessType: String = "", var edges: Int = 0, val points: MutableList<PointF> = mutableListOf(),
        var length: Float = 0f, var weighted: Float = 0f, var shade: Float = 0f,
        var synthetic: Boolean = false, var name: String = "", var kind: String = ""
    )

    fun formatDistance(m: Float): String = when {
        m.isNaN() -> "—"
        m < 100f -> "${m.roundToInt()} m"
        m < 1000f -> "${(m / 10f).roundToInt() * 10} m"
        else -> {
            val km = m / 1000f
            if (km >= 10f) "${km.roundToInt()} km" else "${String.format(Locale.US, "%.2f", km).trimEnd('0').trimEnd('.')} km"
        }
    }

    fun formatMinutes(minutes: Int): String = if (minutes < 60) "$minutes 分钟" else {
        val h = minutes / 60
        val m = minutes % 60
        if (m == 0) "$h 小时" else "$h 小时 $m 分钟"
    }

    fun shadeLabel(shade: Float): String = when {
        shade >= 0.78f -> "绿荫相伴"
        shade >= 0.62f -> "树荫较多"
        shade >= 0.48f -> "有一些树荫"
        else -> "遮荫较少"
    }

    private fun direction(campus: CampusData, points: List<PointF>): String {
        val names = arrayOf("北", "东北", "东", "东南", "南", "西南", "西", "西北")
        var dx = 0f
        var dy = 0f
        for (i in 1 until points.size) {
            dx = points[i].x - points[i - 1].x
            dy = campus.northSign * (points[i].y - points[i - 1].y)
            if (sqrt(dx * dx + dy * dy) > 0.5f) break
        }
        val bearing = ((atan2(dx.toDouble(), dy.toDouble()) * 180.0 / Math.PI + 360.0) % 360.0).toFloat()
        return "向${names[(bearing / 45f).roundToInt() % 8]}"
    }

    private fun appendPoint(list: MutableList<PointF>, p: PointF) {
        val last = list.lastOrNull()
        if (last == null || kotlin.math.abs(last.x - p.x) >= 0.01f || kotlin.math.abs(last.y - p.y) >= 0.01f) {
            list.add(PointF(p.x, p.y))
        }
    }

    fun route(campus: CampusData, fromId: String, toId: String, modeId: String): RouteResult =
        routed(campus, fromId, null, toId, modeId)

    /** 从任意地图坐标出发：先直线接驳到最近步道节点，再按原路网寻路。 */
    fun routeFromPoint(campus: CampusData, start: PointF, toId: String, modeId: String): RouteResult =
        routed(campus, "", start, toId, modeId)

    private fun routed(campus: CampusData, fromId: String, start: PointF?, toId: String, modeId: String): RouteResult {
        val fromHere = start != null
        val from = campus.place(fromId)
        val to = campus.place(toId) ?: campus.places.last()
        val mode = modes.firstOrNull { it.id == modeId } ?: modes[0]
        if (!fromHere && from?.id == to.id) {
            val p = campus.graph.nodes[from?.node ?: 0]
            return RouteResult(
                campus.id, from?.id ?: "", to.id, mode.id, mode.label, 0f, "0 m", 0, "0 分钟", 0, 100, "就在此处",
                listOf(RouteStep(0, "finish", "到达${to.title}", to.fact.ifBlank { "你已在这里" }, 0f, "", listOf(PointF(p.x, p.y)), false)),
                listOf(PointF(p.x, p.y)), 0, true
            )
        }
        val nodes = campus.graph.nodes
        val edges = campus.graph.edges
        val n = nodes.size
        val adjacency = Array(n) { mutableListOf<Pair<Int, Int>>() }
        edges.forEachIndexed { i, e ->
            adjacency[e.a].add(e.b to i)
            adjacency[e.b].add(e.a to i)
        }
        fun cost(e: MapEdge): Float {
            val deficit = 1f - e.shade.coerceIn(0f, 1f)
            return e.length * (1f + mode.weight * deficit * deficit)
        }
        val startNode = if (fromHere && start != null) nodes.indices.minByOrNull { i ->
            val dx = nodes[i].x - start.x; val dy = nodes[i].y - start.y
            dx * dx + dy * dy
        } ?: 0 else from!!.node
        val dist = FloatArray(n) { Float.POSITIVE_INFINITY }
        val prevNode = IntArray(n) { -1 }
        val prevEdge = IntArray(n) { -1 }
        val used = BooleanArray(n)
        dist[startNode] = 0f
        repeat(n) {
            var u = -1
            var best = Float.POSITIVE_INFINITY
            for (i in 0 until n) if (!used[i] && dist[i] < best) { best = dist[i]; u = i }
            if (u == -1) return@repeat
            used[u] = true
            for ((v, ei) in adjacency[u]) {
                val cand = dist[u] + cost(edges[ei])
                if (cand < dist[v] - 0.0000001f) {
                    dist[v] = cand
                    prevNode[v] = u
                    prevEdge[v] = ei
                }
            }
        }
        if (prevNode[to.node] == -1) error("暂未找到可步行路线")
        val edgeIndices = mutableListOf<Int>()
        var back = to.node
        while (back != startNode) {
            val pe = prevEdge[back]
            if (pe < 0) error("暂未找到可步行路线")
            edgeIndices.add(pe)
            back = prevNode[back]
        }
        edgeIndices.reverse()

        var cur = startNode
        val accessLength = if (fromHere && start != null) {
            kotlin.math.sqrt((nodes[startNode].x - start.x) * (nodes[startNode].x - start.x) + (nodes[startNode].y - start.y) * (nodes[startNode].y - start.y))
        } else 0f
        val path = mutableListOf<PointF>().apply {
            if (fromHere && start != null) add(PointF(start.x, start.y))
            add(PointF(nodes[cur].x, nodes[cur].y))
        }
        var total = accessLength
        var weighted = 0f
        var syntheticLength = accessLength
        for (ei in edgeIndices) {
            val e = edges[ei]
            val next = if (e.a == cur) e.b else e.a
            appendPoint(path, PointF(nodes[next].x, nodes[next].y))
            total += e.length
            weighted += e.length * e.shade
            if (e.synthetic) syntheticLength += e.length
            cur = next
        }

        val groups = mutableListOf<Group>()
        cur = startNode
        if (fromHere && start != null && accessLength > 0.35f) {
            groups.add(Group(accessType = "access-start", edges = 1, points = mutableListOf(PointF(start.x, start.y), PointF(nodes[cur].x, nodes[cur].y)), length = accessLength, shade = 0f, synthetic = true, name = "接驳步道", kind = "access"))
        }
        for (ei in edgeIndices) {
            val e = edges[ei]
            val next = if (e.a == cur) e.b else e.a
            val fromPoint = PointF(nodes[cur].x, nodes[cur].y)
            val toPoint = PointF(nodes[next].x, nodes[next].y)
            if (e.access) {
                val g = Group(
                    accessType = if (groups.isEmpty()) "access-start" else "access-end",
                    edges = 1, points = mutableListOf(fromPoint, toPoint), length = e.length,
                    shade = e.shade, name = e.name, kind = e.kind
                )
                groups.add(g)
            } else {
                val last = groups.lastOrNull()
                val g = if (last != null && last.accessType.isEmpty() && last.name == e.name && last.kind == e.kind) last
                else Group(points = mutableListOf(fromPoint), name = e.name, kind = e.kind, synthetic = e.synthetic).also { groups.add(it) }
                g.edges += 1
                appendPoint(g.points, toPoint)
                g.length += e.length
                g.weighted += e.length * e.shade
                g.shade = g.weighted / maxOf(g.length, 0.001f)
            }
            cur = next
        }
        val roads = groups.filter { it.accessType.isEmpty() }
        val firstRoadName = roads.firstOrNull()?.name?.ifBlank { "步行道" } ?: "步行道"
        val prevRoadName = roads.lastOrNull()?.name?.ifBlank { "步行道" } ?: "步行道"
        val steps = mutableListOf<RouteStep>()
        for (g in groups) {
            when (g.accessType) {
                "access-start" -> if (g.length > 0.35f) steps.add(
                    if (fromHere) RouteStep(steps.size, "depart", "从我的位置出发", "直线接驳至最近步道 · 仅作示意", g.length, formatDistance(g.length), g.points.toList(), true)
                    else RouteStep(steps.size, "depart", "从${from?.title ?: "起点"}出发", "接驳至$firstRoadName", g.length, formatDistance(g.length), g.points.toList(), false)
                )
                "" -> {
                    val dir = direction(campus, g.points)
                    val detail = shadeLabel(g.shade) + if (g.synthetic) " · 示意步道" else ""
                    steps.add(
                        RouteStep(steps.size, "walk", "沿${g.name}${dir}步行", detail, g.length, formatDistance(g.length), g.points.toList(), g.synthetic)
                    )
                }
                "access-end" -> if (g.length > 0.35f) steps.add(
                    RouteStep(steps.size, "arrive", "步行至${to.title}", "从$prevRoadName 接入 · 示意入口", g.length, formatDistance(g.length), g.points.toList(), false)
                )
            }
        }
        val lastPoint = path.lastOrNull() ?: PointF(to.x, to.y)
        steps.add(
            RouteStep(steps.size, "finish", "到达${to.title}", to.fact.ifBlank { "已到达目的地" }, 0f, "", listOf(lastPoint), false)
        )
        val minutes = maxOf(1, ceil(total / WALK_SPEED).toInt())
        val shadeAvg = weighted / maxOf(total, 0.001f)
        return RouteResult(
            campusId = campus.id, fromId = if (fromHere) "" else from?.id ?: "", toId = to.id, modeId = mode.id, modeLabel = mode.label,
            distance = total, distanceText = formatDistance(total), minutes = minutes, minutesText = formatMinutes(minutes),
            kcal = maxOf(1, (total * 0.062f).roundToInt()), shadePct = (shadeAvg * 100f).roundToInt().coerceIn(0, 100),
            shadeLabel = shadeLabel(shadeAvg), steps = steps, path = path,
            syntheticPct = (syntheticLength / maxOf(total, 0.001f) * 100f).roundToInt(), samePlace = false
        )
    }
}
