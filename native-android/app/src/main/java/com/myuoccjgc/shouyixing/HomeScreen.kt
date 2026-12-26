package com.myuoccjgc.shouyixing

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.ArrowForward
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.KeyboardArrowRight
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView

@Composable
fun HomeScreen(
    campus: CampusData, route: RouteResult, modeId: String, selectedPlaceId: String?,
    onMode: (String) -> Unit, onPickFrom: () -> Unit, onPickTo: () -> Unit, onSwap: () -> Unit,
    onPlaceTap: (String) -> Unit, onDismissPlace: () -> Unit, onSelectPlaceAs: (String, String) -> Unit,
    onStart: () -> Unit, location: LocationController, onLocate: () -> Unit, routeFromHere: Boolean
) {
    BoxWithConstraints(Modifier.fillMaxSize()) {
        val wide = maxWidth >= 860.dp
        if (wide) {
            Row(Modifier.fillMaxSize().padding(start = 18.dp, end = 18.dp, top = 4.dp, bottom = 14.dp)) {
                Column(
                    Modifier.width(425.dp).fillMaxHeight().verticalScroll(rememberScrollState()).padding(horizontal = 4.dp, vertical = 4.dp)
                ) {
                    HomeIntro(campus, large = true)
                    Spacer(Modifier.height(14.dp))
                    LocationBanner(campus, location, routeFromHere, onLocate)
                    Spacer(Modifier.height(10.dp))
                    if (selectedPlaceId != null) campus.place(selectedPlaceId)?.let {
                        SelectedPlaceCard(it, campus, onDismissPlace, onSelectPlaceAs); Spacer(Modifier.height(12.dp))
                    }
                    PlannerCard(campus, route, fromId = route.fromId, toId = route.toId, onPickFrom, onPickTo, onSwap)
                    Spacer(Modifier.height(12.dp))
                    ModeRow(modeId, onMode, compact = true)
                    Spacer(Modifier.height(12.dp))
                    RouteCard(campus, route)
                    Spacer(Modifier.height(12.dp))
                    StartButton(route, onStart)
                    Spacer(Modifier.height(14.dp))
                    Text("离线路线与示意时间仅供参考，请以现场道路和学校管理要求为准。", color = Glass.Muted, fontSize = 10.5.sp, lineHeight = 16.sp)
                }
                Spacer(Modifier.width(14.dp))
                MapPanel(campus, route, onPlaceTap, location, Modifier.weight(1f).fillMaxHeight())
            }
        } else {
            Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(bottom = 108.dp)) {
                Box(Modifier.fillMaxWidth().height(365.dp).padding(start = 16.dp, end = 16.dp, top = 2.dp)) {
                    MapPanel(campus, route, onPlaceTap, location, Modifier.fillMaxSize())
                }
                Box(Modifier.padding(start = 18.dp, end = 18.dp, top = 10.dp)) {
                    LocationBanner(campus, location, routeFromHere, onLocate)
                }
                if (selectedPlaceId != null) campus.place(selectedPlaceId)?.let {
                    Box(Modifier.padding(start = 18.dp, end = 18.dp, top = 10.dp)) {
                        SelectedPlaceCard(it, campus, onDismissPlace, onSelectPlaceAs)
                    }
                }
                Column(Modifier.padding(horizontal = 20.dp).padding(top = 16.dp)) {
                    HomeIntro(campus, large = false)
                    Spacer(Modifier.height(16.dp))
                    PlannerCard(campus, route, fromId = route.fromId, toId = route.toId, onPickFrom, onPickTo, onSwap)
                    Spacer(Modifier.height(10.dp))
                    ModeRow(modeId, onMode, compact = false)
                    Spacer(Modifier.height(12.dp))
                    RouteCard(campus, route)
                    Spacer(Modifier.height(14.dp))
                    StartButton(route, onStart)
                    Spacer(Modifier.height(16.dp))
                    Text("离线路线与示意时间仅供参考，请以现场道路和学校管理要求为准。", color = Glass.Muted, fontSize = 10.5.sp, lineHeight = 16.sp)
                }
            }
        }
    }
}

@Composable
private fun HomeIntro(campus: CampusData, large: Boolean) {
    val lead = if (campus.id == "jiayu") "在嘉鱼，" else "在首义，"
    Row(verticalAlignment = Alignment.CenterVertically) {
        Box(Modifier.width(22.dp).height(1.5.dp).background(Glass.Peach, RoundedCornerShape(50)))
        Spacer(Modifier.width(8.dp))
        Text("${campus.school} · 校园步行导览", color = Glass.Peach, fontSize = 11.sp, fontWeight = FontWeight.SemiBold, letterSpacing = 1.15.sp)
    }
    Spacer(Modifier.height(if (large) 8.dp else 6.dp))
    Text(
        buildAnnotatedString {
            append(lead)
            withStyle(SpanStyle(color = if (large) Glass.Peach else Color(0xFFFFC4A0))) { append("慢慢走。") }
        },
        color = Glass.Ink, fontFamily = FontFamily.Serif, fontWeight = FontWeight.Bold,
        fontSize = if (large) 43.sp else 39.sp, lineHeight = if (large) 52.sp else 48.sp
    )
    Spacer(Modifier.height(if (large) 6.dp else 4.dp))
    Text(
        if (campus.id == "jiayu") "从大门到天鹅湖畔，从食堂到教学楼。沿着林荫与湖风，把校园走成自己的节奏。"
        else "从校门到图书馆，从食堂到教学楼。选一条喜欢的路，把校园走成自己的节奏。",
        color = Glass.Sub, fontSize = if (large) 13.5.sp else 13.sp, lineHeight = if (large) 22.sp else 21.sp
    )
    if (large) Spacer(Modifier.height(10.dp))
}

@Composable
private fun MapPanel(campus: CampusData, route: RouteResult, onPlaceTap: (String) -> Unit, location: LocationController, modifier: Modifier = Modifier) {
    var percent by remember { mutableIntStateOf(100) }
    var mapView by remember { mutableStateOf<CampusMapView?>(null) }
    val shape = RoundedCornerShape(28.dp)
    Box(modifier.clip(shape).background(Color(0xFF13191E)).border(1.dp, glassStroke(0.8f), shape)) {
        AndroidView(
            factory = { ctx ->
                CampusMapView(ctx).also {
                    mapView = it
                    it.onPlaceTap = onPlaceTap
                    it.onZoomChange = { v -> percent = v }
                }
            },
            update = { view ->
                view.onPlaceTap = onPlaceTap
                view.onZoomChange = { v -> percent = v }
                view.setCampus(campus)
                view.setRouteInfo(route, route.fromId, route.toId)
                view.setUserLocation(campus.id, location.fix)
            },
            modifier = Modifier.fillMaxSize()
        )
        Column(
            Modifier.align(Alignment.TopStart).padding(12.dp).clip(RoundedCornerShape(16.dp))
                .background(Color(0xCC1A2028)).border(1.dp, Glass.Line, RoundedCornerShape(16.dp)).padding(horizontal = 11.dp, vertical = 8.dp)
        ) {
            Text("CAMPUS MAP · ${if (campus.id == "jiayu") "02" else "01"}", color = Glass.Lavender, fontSize = 8.sp, fontWeight = FontWeight.Bold, letterSpacing = 1.45.sp)
            Text(campus.campus, color = Glass.Ink, fontSize = 16.sp, fontWeight = FontWeight.Bold)
            Text(campus.address, color = Glass.Sub, fontSize = 8.5.sp)
        }
        Column(Modifier.align(Alignment.TopEnd).padding(10.dp), horizontalAlignment = Alignment.End) {
            Row(
                Modifier.clip(RoundedCornerShape(18.dp)).background(Color(0xE61B2129)).border(1.dp, Glass.Line, RoundedCornerShape(18.dp)).padding(horizontal = 3.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                MapIconButton(onClick = { mapView?.zoomBy(1.32f) }) { Icon(Icons.Default.Add, "放大", tint = Glass.Ink, modifier = Modifier.size(18.dp)) }
                Box(Modifier.width(1.dp).height(17.dp).background(Glass.Line))
                MapIconButton(onClick = { mapView?.zoomBy(0.76f) }) { Text("−", color = Glass.Ink, fontSize = 22.sp, fontWeight = FontWeight.Medium, lineHeight = 22.sp) }
                Box(Modifier.width(1.dp).height(17.dp).background(Glass.Line))
                MapIconButton(onClick = { mapView?.resetView() }) { Icon(Icons.Default.Refresh, "复位", tint = Glass.Lavender, modifier = Modifier.size(17.dp)) }
            }
            Spacer(Modifier.height(6.dp))
            Text("${percent}%", color = Glass.Lavender, fontSize = 9.sp, fontWeight = FontWeight.SemiBold, modifier = Modifier.clip(RoundedCornerShape(10.dp)).background(Color(0xD91B2129)).padding(horizontal = 7.dp, vertical = 3.dp))
        }
        Row(
            Modifier.align(Alignment.BottomStart).padding(10.dp).clip(RoundedCornerShape(12.dp)).background(Color(0xD91B2129)).padding(horizontal = 9.dp, vertical = 6.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Box(Modifier.width(15.dp).height(3.dp).background(Glass.Coral, RoundedCornerShape(50)))
            Spacer(Modifier.width(5.dp))
            Text("步行路线", color = Glass.Sub, fontSize = 9.sp)
        }
        Text(
            "单指拖动 · 双指缩放", color = Glass.Sub, fontSize = 9.sp,
            modifier = Modifier.align(Alignment.BottomEnd).padding(10.dp).clip(RoundedCornerShape(12.dp)).background(Color(0xD91B2129)).padding(horizontal = 8.dp, vertical = 6.dp)
        )
    }
}

@Composable
private fun LocationBanner(campus: CampusData, location: LocationController, routeFromHere: Boolean, onLocate: () -> Unit) {
    val f = location.fix
    val distance = f?.let { CampusGeo.distanceToOrigin(campus.id, it) }
    val nearby = distance != null && distance <= 3000f
    val title = when {
        location.message != null -> location.message!!
        f == null && location.tracking -> "正在获取当前位置…"
        f == null -> "使用当前位置出发"
        nearby -> "已定位 · 精度约 ±${f.accuracy.toInt()} m"
        else -> "已定位，但不在当前校区附近"
    }
    val detail = when {
        f == null -> "点击后由系统询问定位权限；经纬度只在本机换算，不上传、不留存"
        nearby -> if (routeFromHere) "起点已设为我的位置 · 点击可刷新定位" else "点击定位我，自动把起点设为当前位置"
        else -> "距${campus.campus}中心约 ${((distance ?: 0f) / 1000f).let { String.format(java.util.Locale.US, "%.1f", it) }} km，仍可离线查看地图"
    }
    val shape = RoundedCornerShape(18.dp)
    Pressable(onClick = onLocate, modifier = Modifier.fillMaxWidth().clip(shape).background(Color(0xCC1D2732)).border(1.dp, if (nearby) Glass.Lavender.copy(alpha = 0.5f) else Glass.Line, shape)) {
        Row(Modifier.fillMaxWidth().padding(horizontal = 13.dp, vertical = 10.dp), verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.size(28.dp).clip(CircleShape).background(if (nearby) Color(0x332F9BFF) else Color(0x22FFFFFF)), contentAlignment = Alignment.Center) {
                Text(if (nearby) "●" else "◎", color = if (nearby) Color(0xFF64B5FF) else Glass.Lavender, fontSize = 17.sp)
            }
            Spacer(Modifier.width(10.dp))
            Column(Modifier.weight(1f)) {
                Text(title, color = Glass.Ink, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                Text(detail, color = Glass.Sub, fontSize = 9.5.sp, lineHeight = 14.sp)
            }
            Spacer(Modifier.width(6.dp))
            Text(if (location.tracking) "刷新" else "定位我", color = Glass.Lavender, fontSize = 10.5.sp, fontWeight = FontWeight.Bold, modifier = Modifier.clip(RoundedCornerShape(50)).background(Color(0x14FFFFFF)).padding(horizontal = 9.dp, vertical = 6.dp))
        }
    }
}

@Composable
private fun MapIconButton(onClick: () -> Unit, content: @Composable () -> Unit) {
    Pressable(onClick = onClick, modifier = Modifier.size(35.dp).clip(CircleShape)) {
        Box(Modifier.align(Alignment.Center)) { content() }
    }
}

@Composable
private fun SelectedPlaceCard(place: Place, campus: CampusData, onDismiss: () -> Unit, onSelectAs: (String, String) -> Unit) {
    Column(Modifier.fillMaxWidth().glassSurface(RoundedCornerShape(24.dp), Color(0xF0212630)).padding(15.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                Modifier.size(40.dp).clip(RoundedCornerShape(13.dp)).background(categorySoft(place.category)).border(1.dp, categoryColor(place.category).copy(alpha = 0.25f), RoundedCornerShape(13.dp)),
                contentAlignment = Alignment.Center
            ) { Text(categoryGlyph(place.category), color = categoryColor(place.category), fontWeight = FontWeight.Bold, fontSize = 16.sp) }
            Spacer(Modifier.width(11.dp))
            Column(Modifier.weight(1f)) {
                Text(campus.categoryLabel(place.category), color = categoryColor(place.category), fontSize = 9.5.sp, fontWeight = FontWeight.SemiBold, letterSpacing = 0.8.sp)
                Text(place.title, color = Glass.Ink, fontSize = 16.sp, fontWeight = FontWeight.Bold, maxLines = 1, overflow = TextOverflow.Ellipsis)
            }
            Pressable(onClick = onDismiss, modifier = Modifier.size(32.dp).clip(CircleShape).background(Color(0x12FFFFFF))) {
                Icon(Icons.Default.Close, "关闭", tint = Glass.Sub, modifier = Modifier.align(Alignment.Center).size(16.dp))
            }
        }
        if (place.fact.isNotBlank()) {
            Spacer(Modifier.height(9.dp))
            Text(place.fact, color = Glass.Sub, fontSize = 12.sp, lineHeight = 18.sp, maxLines = 2, overflow = TextOverflow.Ellipsis)
        }
        Spacer(Modifier.height(11.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            MiniAction("设为起点", Modifier.weight(1f)) { onSelectAs(place.id, "from") }
            MiniAction("设为终点", Modifier.weight(1f), primary = true) { onSelectAs(place.id, "to") }
        }
    }
}

@Composable
private fun MiniAction(text: String, modifier: Modifier = Modifier, primary: Boolean = false, onClick: () -> Unit) {
    val shape = RoundedCornerShape(14.dp)
    Pressable(
        onClick = onClick,
        modifier = modifier.height(38.dp).clip(shape).then(
            if (primary) Modifier.background(Brush.horizontalGradient(listOf(Color(0xFFFFC095), Color(0xFFFF9D78))))
            else Modifier.background(Color(0x14FFFFFF)).border(1.dp, Glass.Line, shape)
        )
    ) {
        Text(text, color = if (primary) Color(0xFF251910) else Glass.Ink, fontSize = 12.sp, fontWeight = FontWeight.Bold, modifier = Modifier.align(Alignment.Center))
    }
}

@Composable
private fun PlannerCard(
    campus: CampusData, route: RouteResult, fromId: String, toId: String,
    onPickFrom: () -> Unit, onPickTo: () -> Unit, onSwap: () -> Unit
) {
    val from = campus.place(fromId)
    val to = campus.place(toId) ?: return
    val fromTitle = from?.title ?: "我的位置"
    Column(Modifier.fillMaxWidth().glassSurface(RoundedCornerShape(26.dp), Glass.Card).padding(14.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("路线规划", color = Glass.Ink, fontSize = 13.sp, fontWeight = FontWeight.Bold)
            Spacer(Modifier.width(7.dp))
            Text("离线步行路网", color = Glass.Muted, fontSize = 10.sp)
            Spacer(Modifier.weight(1f))
            Pressable(onClick = onSwap, modifier = Modifier.clip(RoundedCornerShape(50)).background(Color(0x10FFFFFF)).padding(horizontal = 9.dp, vertical = 5.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Default.Refresh, "交换起终点", tint = Glass.Lavender, modifier = Modifier.size(13.dp))
                    Spacer(Modifier.width(4.dp))
                    Text("交换", color = Glass.Lavender, fontSize = 10.5.sp, fontWeight = FontWeight.SemiBold)
                }
            }
        }
        Spacer(Modifier.height(10.dp))
        FieldRow("起点", fromTitle, Glass.Lavender, onPickFrom)
        Spacer(Modifier.height(7.dp))
        FieldRow("终点", to.title, Glass.Peach, onPickTo)
    }
}

@Composable
private fun FieldRow(label: String, title: String, dot: Color, onClick: () -> Unit) {
    val shape = RoundedCornerShape(18.dp)
    Pressable(onClick = onClick, modifier = Modifier.fillMaxWidth().clip(shape).background(Color(0xDE2A303B)).border(1.dp, Glass.Line, shape)) {
        Row(Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 10.dp), verticalAlignment = Alignment.CenterVertically) {
            Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.width(20.dp)) {
                Box(Modifier.size(11.dp).clip(CircleShape).background(dot))
                Box(Modifier.width(1.2.dp).height(12.dp).background(dot.copy(alpha = 0.28f)))
            }
            Spacer(Modifier.width(9.dp))
            Column(Modifier.weight(1f)) {
                Text(label, color = Glass.Sub, fontSize = 10.sp, fontWeight = FontWeight.Medium)
                Text(title, color = Glass.Ink, fontSize = 17.sp, fontWeight = FontWeight.Bold, maxLines = 1, overflow = TextOverflow.Ellipsis)
            }
            Icon(Icons.Default.KeyboardArrowRight, "选择$label", tint = Glass.Muted, modifier = Modifier.size(21.dp))
        }
    }
}

@Composable
private fun ModeRow(modeId: String, onMode: (String) -> Unit, compact: Boolean) {
    val shape = RoundedCornerShape(16.dp)
    Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(19.dp)).background(Color(0xB31A2028)).border(1.dp, Glass.Line, RoundedCornerShape(19.dp)).padding(4.dp)) {
        for (mode in CampusNavigator.modes) {
            val active = mode.id == modeId
            Pressable(
                onClick = { onMode(mode.id) },
                modifier = Modifier.weight(1f).height(40.dp).clip(RoundedCornerShape(14.dp)).then(
                    if (active) Modifier.background(Brush.horizontalGradient(listOf(Color(0xFFFFC79C), Color(0xFFF5A77F)))) else Modifier
                )
            ) {
                Text(
                    mode.label, color = if (active) Color(0xFF241910) else Glass.Sub,
                    fontSize = if (compact) 12.sp else 12.5.sp, fontWeight = if (active) FontWeight.Bold else FontWeight.Medium,
                    modifier = Modifier.align(Alignment.Center)
                )
            }
        }
    }
    Spacer(Modifier.height(6.dp))
    Text(CampusNavigator.modes.firstOrNull { it.id == modeId }?.hint ?: "", color = Glass.Muted, fontSize = 10.5.sp, modifier = Modifier.padding(horizontal = 4.dp))
}

@Composable
private fun RouteCard(campus: CampusData, route: RouteResult) {
    var expanded by remember(campus.id, route.fromId, route.toId, route.modeId) { mutableStateOf(false) }
    val visible = if (expanded) route.steps else route.steps.take(3)
    Column(Modifier.fillMaxWidth().glassSurface(RoundedCornerShape(26.dp), Glass.Card).padding(16.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("路线概览", color = Glass.Peach, fontSize = 11.sp, fontWeight = FontWeight.Bold, letterSpacing = 0.9.sp)
            Spacer(Modifier.weight(1f))
            Text(route.modeLabel, color = Glass.Sub, fontSize = 10.5.sp, fontWeight = FontWeight.Medium, modifier = Modifier.clip(RoundedCornerShape(50)).background(Color(0x12FFFFFF)).padding(horizontal = 8.dp, vertical = 4.dp))
        }
        Spacer(Modifier.height(8.dp))
        Row(verticalAlignment = Alignment.Bottom) {
            Text(route.distanceText, color = Glass.Ink, fontFamily = FontFamily.Serif, fontWeight = FontWeight.Bold, fontSize = 36.sp, lineHeight = 40.sp)
            Spacer(Modifier.width(13.dp))
            Column(Modifier.padding(bottom = 3.dp)) {
                Text(if (route.samePlace) "已在这里" else "约 ${route.minutesText}", color = Glass.Ink, fontSize = 14.sp, fontWeight = FontWeight.SemiBold)
                Text(if (route.samePlace) "起点与终点相同" else "慢走估算 · ${route.kcal} 千卡", color = Glass.Sub, fontSize = 10.5.sp)
            }
            Spacer(Modifier.weight(1f))
            Column(horizontalAlignment = Alignment.End, modifier = Modifier.padding(bottom = 3.dp)) {
                Text("${route.shadePct}%", color = Glass.Mint, fontSize = 20.sp, fontFamily = FontFamily.Serif, fontWeight = FontWeight.Bold)
                Text(route.shadeLabel, color = Glass.Sub, fontSize = 10.sp)
            }
        }
        Spacer(Modifier.height(14.dp))
        HorizontalDivider(color = Glass.Line)
        Spacer(Modifier.height(13.dp))
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("步行指引", color = Glass.Ink, fontSize = 13.sp, fontWeight = FontWeight.Bold)
            Spacer(Modifier.weight(1f))
            Text("${route.steps.size} 步", color = Glass.Sub, fontSize = 10.5.sp)
        }
        Spacer(Modifier.height(6.dp))
        visible.forEachIndexed { i, step ->
            StepRow(i, step)
            if (i != visible.lastIndex) HorizontalDivider(color = Glass.Line, modifier = Modifier.padding(start = 34.dp))
        }
        if (route.steps.size > 3) {
            Spacer(Modifier.height(6.dp))
            Pressable(onClick = { expanded = !expanded }, modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp)).background(Color(0x0FFFFFFF)).padding(vertical = 10.dp)) {
                Text(if (expanded) "收起步骤" else "展开全部 ${route.steps.size} 步", color = Glass.Lavender, fontSize = 11.5.sp, fontWeight = FontWeight.SemiBold, modifier = Modifier.align(Alignment.Center))
            }
        }
    }
}

@Composable
private fun StepRow(index: Int, step: RouteStep) {
    Row(Modifier.fillMaxWidth().padding(vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
        val color = when (step.type) {
            "finish" -> Glass.Peach
            "depart" -> Glass.Lavender
            else -> Glass.Sub
        }
        Box(
            Modifier.size(26.dp).clip(CircleShape).background(color.copy(alpha = 0.13f)).border(1.dp, color.copy(alpha = 0.22f), CircleShape),
            contentAlignment = Alignment.Center
        ) { Text("${index + 1}", color = color, fontSize = 10.sp, fontWeight = FontWeight.Bold) }
        Spacer(Modifier.width(9.dp))
        Column(Modifier.weight(1f)) {
            Text(step.title, color = Glass.Ink, fontSize = 13.sp, fontWeight = FontWeight.Medium, maxLines = 2, overflow = TextOverflow.Ellipsis)
            if (step.detail.isNotBlank()) Text(step.detail, color = Glass.Sub, fontSize = 10.5.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
        }
        if (step.distanceText.isNotBlank()) {
            Spacer(Modifier.width(8.dp))
            Text(step.distanceText, color = Glass.Sub, fontSize = 11.sp, fontWeight = FontWeight.Medium)
        }
    }
}

@Composable
private fun StartButton(route: RouteResult, onClick: () -> Unit) {
    val shape = RoundedCornerShape(19.dp)
    Pressable(
        onClick = onClick,
        modifier = Modifier.fillMaxWidth().height(56.dp).clip(shape).background(Brush.horizontalGradient(listOf(Color(0xFFFFBD91), Color(0xFFF49A75))))
            .border(1.dp, Color(0x55FFFFFF), shape)
    ) {
        Row(Modifier.fillMaxSize().padding(horizontal = 17.dp), verticalAlignment = Alignment.CenterVertically) {
            Column {
                Text(if (route.samePlace) "查看当前位置" else "开始步行导航", color = Color(0xFF25170F), fontSize = 15.sp, fontWeight = FontWeight.Bold)
                Text(if (route.samePlace) "起点与终点相同" else "共 ${route.steps.size} 步 · 预计 ${route.minutesText}", color = Color(0xB325170F), fontSize = 10.5.sp)
            }
            Spacer(Modifier.weight(1f))
            Icon(Icons.Default.ArrowForward, "开始", tint = Color(0xFF25170F), modifier = Modifier.size(22.dp))
        }
    }
}
