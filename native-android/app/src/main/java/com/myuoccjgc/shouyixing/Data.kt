package com.myuoccjgc.shouyixing

import android.content.Context
import android.graphics.PointF
import android.graphics.RectF
import org.json.JSONArray
import org.json.JSONObject

data class SourceLink(val label: String, val url: String)
data class Category(val id: String, val label: String)
data class MapNode(val x: Float, val y: Float)
data class MapEdge(
    val a: Int, val b: Int, val length: Float, val roadId: String, val name: String,
    val kind: String, val shade: Float, val synthetic: Boolean, val access: Boolean
)
data class MapGraph(val nodes: List<MapNode>, val edges: List<MapEdge>)
data class Place(
    val id: String, val title: String, val fullName: String, val category: String,
    val group: String, val buildingId: String, val node: Int, val x: Float, val y: Float,
    val description: String, val fact: String, val floors: Int, val aliases: List<String>,
    val attachedTo: String
)
data class Building(
    val id: String, val name: String, val x: Float, val y: Float, val poly: List<PointF>,
    val holes: List<List<PointF>>, val floors: Int
)
data class Area(
    val kind: String, val sport: String, val name: String, val x: Float, val y: Float,
    val poly: List<PointF>, val holes: List<List<PointF>>
)
data class Road(
    val id: String, val name: String, val kind: String, val width: Float,
    val points: List<PointF>, val synthetic: Boolean
)
data class MapLabel(val text: String, val x: Float, val y: Float, val kind: String, val size: String, val labelSize: Float)
data class Tree(val x: Float, val y: Float, val r: Float, val tone: Int)
data class MapData(
    val bounds: List<List<PointF>>, val buildings: List<Building>, val areas: List<Area>,
    val roads: List<Road>, val labels: List<MapLabel>, val roadLabels: List<MapLabel>, val trees: List<Tree>
)
data class CampusData(
    val id: String, val appName: String, val school: String, val campus: String, val city: String,
    val address: String, val tagline: String, val edition: String, val northSign: Float,
    val viewBox: RectF, val generatedFrom: String, val sources: List<SourceLink>, val disclaimer: String,
    val categories: List<Category>, val places: List<Place>, val graph: MapGraph, val map: MapData
) {
    val landmark: String get() = if (id == "jiayu") "在嘉鱼，慢慢走。" else "在首义，慢慢走。"
    fun place(id: String?): Place? = places.firstOrNull { it.id == id }
    fun categoryLabel(id: String): String = categories.firstOrNull { it.id == id }?.label ?: "地点"
}

private fun JSONArray.points(): List<PointF> = buildList {
    for (i in 0 until length()) {
        val p = optJSONArray(i) ?: continue
        add(PointF(p.optDouble(0).toFloat(), p.optDouble(1).toFloat()))
    }
}
private fun JSONArray.polys(): List<List<PointF>> = buildList {
    for (i in 0 until length()) optJSONArray(i)?.let { add(it.points()) }
}
private fun JSONObject.float(key: String, fallback: Float = 0f) = optDouble(key, fallback.toDouble()).toFloat()

object CampusStore {
    @Volatile private var cached: List<CampusData>? = null
    fun load(context: Context): List<CampusData> {
        cached?.let { return it }
        synchronized(this) {
            cached?.let { return it }
            val text = context.assets.open("campus.json").bufferedReader(Charsets.UTF_8).use { it.readText() }
            val root = JSONObject(text).getJSONObject("campuses")
            val list = listOf("wuchang", "jiayu").map { id -> parse(id, root.getJSONObject(id)) }
            cached = list
            return list
        }
    }

    private fun parse(id: String, o: JSONObject): CampusData {
        val meta = o.getJSONObject("meta")
        val vb = meta.optJSONObject("viewBox")
        val viewBox = if (vb != null) RectF(vb.float("x"), vb.float("y"), vb.float("x") + vb.float("w"), vb.float("y") + vb.float("h"))
        else RectF(-420f, -558f, 520f, 570f)
        val sources = buildList {
            val arr = meta.optJSONArray("sources") ?: JSONArray()
            for (i in 0 until arr.length()) arr.getJSONObject(i).let { add(SourceLink(it.optString("label"), it.optString("url"))) }
        }
        val categories = buildList {
            val arr = o.getJSONArray("categories")
            for (i in 0 until arr.length()) arr.getJSONObject(i).let { add(Category(it.getString("id"), it.getString("label"))) }
        }
        val places = buildList {
            val arr = o.getJSONArray("places")
            for (i in 0 until arr.length()) {
                val p = arr.getJSONObject(i)
                val pin = p.getJSONArray("pin")
                val aliases = p.optJSONArray("aliases") ?: JSONArray()
                add(Place(
                    id = p.getString("id"), title = p.optString("title"), fullName = p.optString("fullName", p.optString("title")),
                    category = p.optString("category"), group = p.optString("group"), buildingId = p.optString("buildingId"),
                    node = p.optInt("node"), x = pin.optDouble(0).toFloat(), y = pin.optDouble(1).toFloat(),
                    description = p.optString("description"), fact = p.optString("fact"), floors = p.optInt("floors"),
                    aliases = buildList { for (j in 0 until aliases.length()) add(aliases.optString(j)) },
                    attachedTo = p.optString("attachedTo")
                ))
            }
        }
        val graph = o.getJSONObject("graph")
        val nodes = buildList {
            val a = graph.getJSONArray("nodes")
            for (i in 0 until a.length()) {
                val n = a.optJSONArray(i)
                if (n != null) add(MapNode(n.optDouble(0).toFloat(), n.optDouble(1).toFloat()))
                else a.getJSONObject(i).let { add(MapNode(it.optDouble("x").toFloat(), it.optDouble("y").toFloat())) }
            }
        }
        val edges = buildList {
            val a = graph.getJSONArray("edges")
            for (i in 0 until a.length()) {
                val e = a.getJSONObject(i)
                add(MapEdge(
                    a = e.getInt("a"), b = e.getInt("b"), length = e.float("length"), roadId = e.optString("roadId"),
                    name = e.optString("name"), kind = e.optString("kind"), shade = e.float("shade"),
                    synthetic = e.optBoolean("synthetic"), access = e.optBoolean("access")
                ))
            }
        }
        val m = o.getJSONObject("map")
        val buildings = buildList {
            val a = m.optJSONArray("buildings") ?: JSONArray()
            for (i in 0 until a.length()) {
                val b = a.getJSONObject(i)
                add(Building(
                    b.optString("id"), b.optString("name"), b.optDouble("x").toFloat(), b.optDouble("y").toFloat(),
                    b.optJSONArray("poly")?.points().orEmpty(), b.optJSONArray("holes")?.polys().orEmpty(), b.optInt("floors", 1)
                ))
            }
        }
        val areas = buildList {
            val a = m.optJSONArray("areas") ?: JSONArray()
            for (i in 0 until a.length()) {
                val b = a.getJSONObject(i)
                add(Area(
                    b.optString("kind"), b.optString("sport"), b.optString("name"),
                    b.optDouble("x").toFloat(), b.optDouble("y").toFloat(),
                    b.optJSONArray("poly")?.points().orEmpty(), b.optJSONArray("holes")?.polys().orEmpty()
                ))
            }
        }
        val roads = buildList {
            val a = m.optJSONArray("roads") ?: JSONArray()
            for (i in 0 until a.length()) {
                val r = a.getJSONObject(i)
                add(Road(
                    r.optString("id"), r.optString("name"), r.optString("kind"), r.float("width", 5f),
                    r.optJSONArray("points")?.points().orEmpty(), r.optBoolean("synthetic")
                ))
            }
        }
        val labels = buildList {
            val a = m.optJSONArray("labels") ?: JSONArray()
            for (i in 0 until a.length()) {
                val l = a.getJSONObject(i)
                add(MapLabel(l.optString("text"), l.float("x"), l.float("y"), l.optString("kind"), l.optString("size"), l.float("labelSize", 0f)))
            }
        }
        val roadLabels = buildList {
            val a = m.optJSONArray("roadLabels") ?: JSONArray()
            for (i in 0 until a.length()) {
                val l = a.getJSONObject(i)
                add(MapLabel(l.optString("text"), 0f, 0f, "road", "", 0f))
            }
        }
        val trees = buildList {
            val a = m.optJSONArray("trees") ?: JSONArray()
            for (i in 0 until a.length()) {
                val t = a.getJSONObject(i)
                add(Tree(t.float("x"), t.float("y"), t.float("r"), t.optInt("tone")))
            }
        }
        val bounds = m.optJSONArray("bounds")?.polys().orEmpty()
        return CampusData(
            id = id, appName = meta.optString("appName", "首义行"), school = meta.optString("school"), campus = meta.optString("campus"),
            city = meta.optString("city"), address = meta.optString("address"), tagline = meta.optString("tagline"),
            edition = meta.optString("edition"), northSign = meta.optDouble("northSign", 1.0).toFloat(), viewBox = viewBox,
            generatedFrom = meta.optString("generatedFrom"), sources = sources, disclaimer = meta.optString("disclaimer"),
            categories = categories, places = places, graph = MapGraph(nodes, edges),
            map = MapData(bounds, buildings, areas, roads, labels, roadLabels, trees)
        )
    }
}
