package com.myuoccjgc.shouyixing

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material.icons.filled.ArrowForward
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.KeyboardArrowRight
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties

// ── 探索 ────────────────────────────────────────────────────────────────

@Composable
fun ExploreScreen(campus: CampusData, onSelectPlace: (String) -> Unit) {
    var query by rememberSaveable(campus.id) { mutableStateOf("") }
    var category by rememberSaveable(campus.id) { mutableStateOf("all") }
    val results = remember(campus.id, query, category) {
        val needle = query.trim().lowercase()
        campus.places.filter { p ->
            (category == "all" || p.category == category) &&
                (needle.isEmpty() || p.title.lowercase().contains(needle) || p.fullName.lowercase().contains(needle) ||
                    p.description.lowercase().contains(needle) || p.aliases.any { it.lowercase().contains(needle) })
        }
    }
    Box(Modifier.fillMaxSize(), contentAlignment = Alignment.TopCenter) {
        Column(Modifier.fillMaxSize().widthIn(max = 820.dp).padding(horizontal = 20.dp)) {
            Spacer(Modifier.height(22.dp))
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(Modifier.width(24.dp).height(1.5.dp).background(Glass.Peach, RoundedCornerShape(50)))
                Spacer(Modifier.width(9.dp))
                Text("EXPLORE · ${campus.campus} 探索", color = Glass.Lavender, fontSize = 11.sp, fontWeight = FontWeight.Bold, letterSpacing = 1.4.sp)
            }
            Spacer(Modifier.height(7.dp))
            Text("今天，想去哪儿？", color = Glass.Ink, fontFamily = FontFamily.Serif, fontWeight = FontWeight.Bold, fontSize = 38.sp, lineHeight = 48.sp)
            Spacer(Modifier.height(3.dp))
            Text("从教学楼到食堂，挑一个目的地，剩下的路交给首义行。", color = Glass.Sub, fontSize = 13.sp, lineHeight = 21.sp)
            Spacer(Modifier.height(17.dp))
            SearchField(query, { query = it }, "搜楼名、学院或地点")
            Spacer(Modifier.height(12.dp))
            Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                CategoryChip("全部", "all", category) { category = it }
                for (c in campus.categories.filter { it.id != "all" }) CategoryChip(c.label, c.id, category) { category = it }
            }
            Spacer(Modifier.height(13.dp))
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text("${results.size} 个地点 · 四季都在这里", color = Glass.Ink, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                Spacer(Modifier.weight(1f))
                Text("点选地点，直接设为终点", color = Glass.Sub, fontSize = 10.5.sp)
            }
            Spacer(Modifier.height(11.dp))
            LazyColumn(
                Modifier.fillMaxWidth().weight(1f),
                verticalArrangement = Arrangement.spacedBy(10.dp),
                contentPadding = PaddingValues(bottom = 118.dp)
            ) {
                items(results, key = { it.id }) { place ->
                    ExplorePlaceCard(place, campus) { onSelectPlace(place.id) }
                }
                if (results.isEmpty()) {
                    item {
                        Text(
                            "没有找到相关地点，换个关键词试试。", color = Glass.Sub, fontSize = 13.sp,
                            modifier = Modifier.fillMaxWidth().padding(top = 36.dp), textAlign = TextAlign.Center
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun SearchField(value: String, onChange: (String) -> Unit, hint: String, modifier: Modifier = Modifier) {
    val shape = RoundedCornerShape(22.dp)
    BasicTextField(
        value = value,
        onValueChange = onChange,
        singleLine = true,
        textStyle = TextStyle(color = Glass.Ink, fontSize = 15.sp, fontWeight = FontWeight.Medium),
        cursorBrush = SolidColor(Glass.Lavender),
        modifier = modifier.fillMaxWidth().height(52.dp).glassSurface(shape, Color(0xD9FFFFFF).copy(alpha = 0.085f)),
        decorationBox = { inner ->
            Row(Modifier.fillMaxSize().padding(horizontal = 15.dp), verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Default.Search, null, tint = Glass.Lavender, modifier = Modifier.size(19.dp))
                Spacer(Modifier.width(9.dp))
                Box(Modifier.weight(1f)) {
                    if (value.isEmpty()) Text(hint, color = Glass.Muted, fontSize = 14.sp)
                    inner()
                }
                if (value.isNotEmpty()) {
                    Pressable(onClick = { onChange("") }, modifier = Modifier.size(27.dp).clip(CircleShape).background(Color(0x14FFFFFF))) {
                        Icon(Icons.Default.Close, "清空搜索", tint = Glass.Sub, modifier = Modifier.align(Alignment.Center).size(15.dp))
                    }
                }
            }
        }
    )
}

@Composable
private fun CategoryChip(label: String, id: String, selected: String, onClick: (String) -> Unit) {
    val active = selected == id
    val shape = RoundedCornerShape(50)
    Pressable(
        onClick = { onClick(id) },
        modifier = Modifier.height(35.dp).clip(shape).then(
            if (active) Modifier.background(Brush.horizontalGradient(listOf(Color(0xFFD2DEFF), Color(0xFFB9CBFF))))
            else Modifier.glassSurface(shape, Color(0x801B212B))
        )
    ) {
        Text(
            label, color = if (active) Color(0xFF161C28) else Glass.Sub, fontSize = 12.sp,
            fontWeight = if (active) FontWeight.Bold else FontWeight.Medium,
            modifier = Modifier.align(Alignment.Center).padding(horizontal = 15.dp)
        )
    }
}

@Composable
private fun ExplorePlaceCard(place: Place, campus: CampusData, onClick: () -> Unit) {
    val shape = RoundedCornerShape(23.dp)
    Pressable(onClick = onClick, modifier = Modifier.fillMaxWidth().glassSurface(shape, Color(0xC21D222C))) {
        Row(Modifier.fillMaxWidth().padding(horizontal = 14.dp, vertical = 13.dp), verticalAlignment = Alignment.CenterVertically) {
            Box(
                Modifier.size(45.dp).clip(RoundedCornerShape(15.dp)).background(categorySoft(place.category))
                    .border(1.dp, categoryColor(place.category).copy(alpha = 0.22f), RoundedCornerShape(15.dp)),
                contentAlignment = Alignment.Center
            ) { Text(categoryGlyph(place.category), color = categoryColor(place.category), fontSize = 17.sp, fontWeight = FontWeight.Bold) }
            Spacer(Modifier.width(12.dp))
            Column(Modifier.weight(1f)) {
                Text(campus.categoryLabel(place.category), color = categoryColor(place.category), fontSize = 9.5.sp, fontWeight = FontWeight.SemiBold, letterSpacing = 0.6.sp)
                Spacer(Modifier.height(2.dp))
                Text(place.title, color = Glass.Ink, fontSize = 18.sp, fontWeight = FontWeight.Bold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                Spacer(Modifier.height(3.dp))
                Text(place.description.ifBlank { place.fact }, color = Glass.Sub, fontSize = 11.5.sp, lineHeight = 17.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
            }
            Spacer(Modifier.width(8.dp))
            Box(Modifier.size(33.dp).clip(CircleShape).background(Color(0x14B8C7FF)), contentAlignment = Alignment.Center) {
                Icon(Icons.Default.ArrowForward, "设为终点", tint = Glass.Lavender, modifier = Modifier.size(16.dp))
            }
        }
    }
}

// ── 我的 ────────────────────────────────────────────────────────────────

@Composable
fun MeScreen(
    campus: CampusData, campuses: List<CampusData>, onCampus: (String) -> Unit,
    onAbout: () -> Unit, onHome: () -> Unit, onExplore: () -> Unit, onOpenUrl: (String) -> Unit
) {
    Box(Modifier.fillMaxSize(), contentAlignment = Alignment.TopCenter) {
        Column(
            Modifier.fillMaxSize().widthIn(max = 820.dp).verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp).padding(top = 20.dp, bottom = 124.dp)
        ) {
            Column(
                Modifier.fillMaxWidth().glassSurface(
                    RoundedCornerShape(30.dp), Glass.CardStrong,
                    Brush.linearGradient(listOf(Color(0xFF253C48), Color(0xFF1B303B), Color(0xFF19232E)))
                ).padding(22.dp)
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    BrandMark(50.dp, light = true)
                    Spacer(Modifier.width(13.dp))
                    Text("MY SHOUYI WALK", color = Glass.Lavender, fontSize = 10.sp, fontWeight = FontWeight.Bold, letterSpacing = 1.8.sp)
                }
                Spacer(Modifier.height(19.dp))
                Text(
                    buildAnnotatedStringWithAccent(if (campus.id == "jiayu") "在嘉鱼，" else "在首义，", "慢慢走。", Glass.Peach),
                    color = Glass.Ink, fontFamily = FontFamily.Serif, fontWeight = FontWeight.Bold, fontSize = 37.sp, lineHeight = 46.sp
                )
                Spacer(Modifier.height(10.dp))
                Text("${campus.school} · ${campus.campus}", color = Glass.Sub, fontSize = 12.sp)
                Spacer(Modifier.height(15.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(7.dp)) {
                    for (tag in listOf("本地计算", "离线可用", "不追踪位置")) InfoTag(tag)
                }
            }
            Spacer(Modifier.height(20.dp))
            SectionCaption("切换校区")
            Spacer(Modifier.height(8.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                for (item in campuses) {
                    val active = item.id == campus.id
                    val shape = RoundedCornerShape(21.dp)
                    Pressable(
                        onClick = { onCampus(item.id) },
                        modifier = Modifier.weight(1f).clip(shape).then(
                            if (active) Modifier.glassSurface(shape, Color(0xE6252D3C)).border(1.dp, Glass.Lavender.copy(alpha = 0.65f), shape)
                            else Modifier.glassSurface(shape, Glass.Card)
                        )
                    ) {
                        Row(Modifier.fillMaxWidth().padding(13.dp), verticalAlignment = Alignment.CenterVertically) {
                            Box(Modifier.size(34.dp).clip(RoundedCornerShape(11.dp)).background(if (item.id == "wuchang") Color(0x2225D7C2) else Color(0x22FF9A79)), contentAlignment = Alignment.Center) {
                                Text(if (item.id == "wuchang") "武" else "嘉", color = if (item.id == "wuchang") Glass.Mint else Glass.Peach, fontWeight = FontWeight.Bold, fontSize = 15.sp)
                            }
                            Spacer(Modifier.width(8.dp))
                            Column(Modifier.weight(1f)) {
                                Text(item.campus, color = Glass.Ink, fontSize = 13.sp, fontWeight = FontWeight.Bold, maxLines = 1)
                                Text(item.address, color = Glass.Sub, fontSize = 8.5.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                            }
                            if (active) Box(Modifier.size(17.dp).clip(CircleShape).background(Color(0xFF40C9B6)), contentAlignment = Alignment.Center) {
                                Icon(Icons.Default.Check, "当前校区", tint = Color(0xFF10241F), modifier = Modifier.size(11.dp))
                            }
                        }
                    }
                }
            }
            Spacer(Modifier.height(18.dp))
            SectionCaption("常用功能")
            Spacer(Modifier.height(8.dp))
            Column(Modifier.fillMaxWidth().glassSurface(RoundedCornerShape(24.dp), Glass.Card)) {
                FeatureRow("首页地图", "查看离线校园地图与双指缩放", Glass.Lavender, onHome)
                SectionDivider()
                FeatureRow("探索校园", "${campus.places.size} 个地点 · 点选即可导航", Glass.Peach, onExplore)
                SectionDivider()
                FeatureRow("关于与数据来源", "了解地图来源和离线工作方式", Glass.Mint, onAbout)
            }
            Spacer(Modifier.height(18.dp))
            SectionCaption("关于首义行")
            Spacer(Modifier.height(8.dp))
            Column(Modifier.fillMaxWidth().glassSurface(RoundedCornerShape(24.dp), Glass.Card).padding(16.dp)) {
                Text("原生 Compose 版本", color = Glass.Ink, fontSize = 14.sp, fontWeight = FontWeight.Bold)
                Spacer(Modifier.height(5.dp))
                Text("不再依赖网页视图。地图、路线与所有界面均由 Kotlin 与 Jetpack Compose 在本机直接渲染，滑动和缩放更轻快、更省电。", color = Glass.Sub, fontSize = 12.sp, lineHeight = 19.sp)
                Spacer(Modifier.height(9.dp))
                Text("原首义行 · v${com.myuoccjgc.shouyixing.BuildConfig.VERSION_NAME}", color = Glass.Muted, fontSize = 10.5.sp)
            }
            Spacer(Modifier.height(18.dp))
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Default.Info, null, tint = Glass.Muted, modifier = Modifier.size(12.dp))
                Spacer(Modifier.width(5.dp))
                Text("位置、路线与偏好只留在你的设备上 · 非官方步行导览", color = Glass.Muted, fontSize = 10.sp)
            }
        }
    }
}

@Composable
private fun InfoTag(text: String) {
    Text(
        "· $text", color = Glass.Ink.copy(alpha = 0.88f), fontSize = 9.5.sp, fontWeight = FontWeight.Medium,
        modifier = Modifier.clip(RoundedCornerShape(50)).background(Color(0x18FFFFFF)).border(1.dp, Glass.Line, RoundedCornerShape(50)).padding(horizontal = 8.dp, vertical = 5.dp)
    )
}

@Composable
private fun SectionCaption(text: String) {
    Text(text, color = Glass.Sub, fontSize = 11.sp, fontWeight = FontWeight.SemiBold, letterSpacing = 0.5.sp, modifier = Modifier.padding(horizontal = 3.dp))
}

@Composable
private fun SectionDivider() {
    Box(Modifier.fillMaxWidth().padding(start = 58.dp).height(1.dp).background(Glass.Line))
}

@Composable
private fun FeatureRow(title: String, subtitle: String, accent: Color, onClick: () -> Unit) {
    Pressable(onClick = onClick, modifier = Modifier.fillMaxWidth()) {
        Row(Modifier.fillMaxWidth().padding(horizontal = 14.dp, vertical = 12.dp), verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.size(32.dp).clip(RoundedCornerShape(11.dp)).background(accent.copy(alpha = 0.12f)), contentAlignment = Alignment.Center) {
                Box(Modifier.size(10.dp).clip(CircleShape).background(accent))
            }
            Spacer(Modifier.width(12.dp))
            Column(Modifier.weight(1f)) {
                Text(title, color = Glass.Ink, fontSize = 14.sp, fontWeight = FontWeight.Bold)
                Text(subtitle, color = Glass.Sub, fontSize = 10.5.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
            }
            Icon(Icons.Default.KeyboardArrowRight, null, tint = Glass.Muted, modifier = Modifier.size(20.dp))
        }
    }
}

// ── 关于 ────────────────────────────────────────────────────────────────

@Composable
fun AboutScreen(
    campus: CampusData, version: String, onBack: () -> Unit, onOpenMap: () -> Unit,
    onExplore: () -> Unit, onOpenUrl: (String) -> Unit
) {
    BackHandler(onBack = onBack)
    Box(Modifier.fillMaxSize().safeDrawingPadding(), contentAlignment = Alignment.TopCenter) {
        Column(Modifier.fillMaxSize().widthIn(max = 760.dp)) {
            Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 10.dp), verticalAlignment = Alignment.CenterVertically) {
                Pressable(onClick = onBack, modifier = Modifier.size(40.dp).clip(CircleShape).background(Color(0x12FFFFFF)).border(1.dp, Glass.Line, CircleShape)) {
                    Icon(Icons.Default.ArrowBack, "返回", tint = Glass.Ink, modifier = Modifier.align(Alignment.Center).size(20.dp))
                }
                Spacer(Modifier.width(12.dp))
                Text("关于", color = Glass.Ink, fontSize = 20.sp, fontWeight = FontWeight.Bold)
            }
            Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(horizontal = 18.dp).padding(bottom = 22.dp)) {
                Column(
                    Modifier.fillMaxWidth().glassSurface(RoundedCornerShape(30.dp), Glass.CardStrong).padding(horizontal = 20.dp, vertical = 25.dp),
                    horizontalAlignment = Alignment.CenterHorizontally
                ) {
                    BrandMark(66.dp, light = true)
                    Spacer(Modifier.height(14.dp))
                    Text("首义行", color = Glass.Ink, fontSize = 27.sp, fontWeight = FontWeight.Bold, letterSpacing = 1.5.sp)
                    Spacer(Modifier.height(5.dp))
                    Text("v$version · 原生 Android", color = Glass.Lavender, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                    Spacer(Modifier.height(15.dp))
                    Text("武昌首义学院校园步行导览", color = Glass.Ink, fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
                    Spacer(Modifier.height(5.dp))
                    Text("原生 Compose 离线版。不用 WebView，地图、路线与界面直接在本机绘制。", color = Glass.Sub, fontSize = 12.sp, lineHeight = 19.sp, textAlign = TextAlign.Center)
                }
                Spacer(Modifier.height(20.dp))
                SectionCaption("关于这张地图")
                Spacer(Modifier.height(7.dp))
                Column(Modifier.fillMaxWidth().glassSurface(RoundedCornerShape(22.dp), Glass.Card).padding(16.dp)) {
                    Text("地图从哪里来", color = Glass.Ink, fontSize = 14.sp, fontWeight = FontWeight.Bold)
                    Spacer(Modifier.height(7.dp))
                    Text("建筑轮廓、道路、运动场地与水面等基础地理数据来自 OpenStreetMap；校园建筑资料参考了 QinDanan/Shouyi-Campuses-3D 项目，按 ODbL 1.0 许可使用，并经坐标整理、简化与重新绘制。", color = Glass.Sub, fontSize = 12.5.sp, lineHeight = 21.sp)
                    Spacer(Modifier.height(11.dp))
                    Text("哪些是估算", color = Glass.Ink, fontSize = 14.sp, fontWeight = FontWeight.Bold)
                    Spacer(Modifier.height(7.dp))
                    Text("虚线道路为连接真实路网的示意通道；建筑入口为根据楼体轮廓推算的临路接驳点，全程距离、步行时间按离线示意路网估算，仅供选路参考。请以现场道路与学校管理要求为准。", color = Glass.Sub, fontSize = 12.5.sp, lineHeight = 21.sp)
                }
                Spacer(Modifier.height(18.dp))
                SectionCaption("开源与致谢")
                Spacer(Modifier.height(7.dp))
                Column(Modifier.fillMaxWidth().glassSurface(RoundedCornerShape(22.dp), Glass.Card)) {
                    LinkRow("OpenStreetMap 贡献者与版权说明", "基础地理数据 · ODbL", Glass.Sky) { onOpenUrl("https://www.openstreetmap.org/copyright") }
                    SectionDivider()
                    LinkRow("QinDanan / Shouyi-Campuses-3D", "校园建筑资料参考", Glass.Peach) { onOpenUrl("https://github.com/QinDanan/Shouyi-Campuses-3D") }
                    SectionDivider()
                    LinkRow("首义行 GitHub 仓库", "源码 · Issue · 版本更新", Glass.Lavender) { onOpenUrl("https://github.com/myuoccjgc/shouyixing-campus-navigation") }
                    SectionDivider()
                    LinkRow("ODbL 1.0 开放数据许可", "opendatacommons.org", Glass.Mint) { onOpenUrl("https://opendatacommons.org/licenses/odbl/1-0/") }
                }
                Spacer(Modifier.height(18.dp))
                Text("交互与材质灵感来自社区对液态玻璃的探索；本应用不包含任何 Apple 私有 SDK、Jetpack Compose Glasmio 代码或第三方跟踪器。", color = Glass.Muted, fontSize = 10.5.sp, lineHeight = 17.sp, modifier = Modifier.padding(horizontal = 4.dp))
                Spacer(Modifier.height(17.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    GhostButton("返回地图", Modifier.weight(1f), onOpenMap)
                    GhostButton("探索 ${campus.places.size} 个地点", Modifier.weight(1f), onExplore)
                }
                Spacer(Modifier.height(14.dp))
                Text("首义行 · 在首义，慢慢走。", color = Glass.Muted, fontSize = 11.sp, modifier = Modifier.fillMaxWidth(), textAlign = TextAlign.Center)
            }
        }
    }
}

@Composable
private fun LinkRow(title: String, subtitle: String, accent: Color, onClick: () -> Unit) {
    Pressable(onClick = onClick, modifier = Modifier.fillMaxWidth()) {
        Row(Modifier.fillMaxWidth().padding(horizontal = 14.dp, vertical = 13.dp), verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.size(32.dp).clip(RoundedCornerShape(11.dp)).background(accent.copy(alpha = 0.12f)), contentAlignment = Alignment.Center) {
                Icon(Icons.Default.Info, null, tint = accent, modifier = Modifier.size(15.dp))
            }
            Spacer(Modifier.width(12.dp))
            Column(Modifier.weight(1f)) {
                Text(title, color = Glass.Ink, fontSize = 13.5.sp, fontWeight = FontWeight.SemiBold)
                Text(subtitle, color = Glass.Sub, fontSize = 10.5.sp)
            }
            Icon(Icons.Default.ArrowForward, "打开链接", tint = Glass.Lavender, modifier = Modifier.size(15.dp))
        }
    }
}

@Composable
private fun GhostButton(text: String, modifier: Modifier = Modifier, onClick: () -> Unit) {
    val shape = RoundedCornerShape(17.dp)
    Pressable(onClick = onClick, modifier = modifier.height(46.dp).glassSurface(shape, Color(0xA61D222B))) {
        Text(text, color = Glass.Ink, fontSize = 12.5.sp, fontWeight = FontWeight.SemiBold, modifier = Modifier.align(Alignment.Center))
    }
}

// ── 起点 / 终点选择 ─────────────────────────────────────────────────────

@Composable
fun PlacePickerDialog(campus: CampusData, title: String, currentId: String, onSelect: (String) -> Unit, onDismiss: () -> Unit) {
    var query by remember { mutableStateOf("") }
    var category by remember { mutableStateOf("all") }
    val results = remember(campus.id, query, category) {
        val needle = query.trim().lowercase()
        campus.places.filter { p ->
            (category == "all" || p.category == category) &&
                (needle.isEmpty() || p.title.lowercase().contains(needle) || p.fullName.lowercase().contains(needle) || p.description.lowercase().contains(needle) || p.aliases.any { it.lowercase().contains(needle) })
        }
    }
    Dialog(onDismissRequest = onDismiss, properties = DialogProperties(usePlatformDefaultWidth = false, decorFitsSystemWindows = false)) {
        Box(Modifier.fillMaxSize().background(Color(0xA80B0F15)).safeDrawingPadding().padding(horizontal = 10.dp, vertical = 8.dp)) {
            Column(
                Modifier.fillMaxSize().glassSurface(RoundedCornerShape(30.dp), Color(0xF01A1F28)).padding(horizontal = 16.dp).padding(top = 16.dp)
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Box(Modifier.size(5.dp).clip(CircleShape).background(Glass.Peach))
                            Spacer(Modifier.width(6.dp))
                            Text("选择地点", color = Glass.Peach, fontSize = 10.sp, fontWeight = FontWeight.Bold, letterSpacing = 1.sp)
                        }
                        Spacer(Modifier.height(3.dp))
                        Text(title, color = Glass.Ink, fontFamily = FontFamily.Serif, fontSize = 27.sp, fontWeight = FontWeight.Bold)
                    }
                    Pressable(onClick = onDismiss, modifier = Modifier.size(36.dp).clip(CircleShape).background(Color(0x14FFFFFF)).border(1.dp, Glass.Line, CircleShape)) {
                        Icon(Icons.Default.Close, "关闭", tint = Glass.Ink, modifier = Modifier.align(Alignment.Center).size(18.dp))
                    }
                }
                Spacer(Modifier.height(12.dp))
                SearchField(query, { query = it }, "搜楼名、学院或关键词")
                Spacer(Modifier.height(10.dp))
                Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(7.dp)) {
                    CategoryChip("全部", "all", category) { category = it }
                    for (c in campus.categories.filter { it.id != "all" }) CategoryChip(c.label, c.id, category) { category = it }
                }
                Spacer(Modifier.height(10.dp))
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text("共 ${results.size} 个地点", color = Glass.Sub, fontSize = 10.5.sp)
                    Spacer(Modifier.weight(1f))
                    Text("· 点击即可设为当前选择", color = Glass.Peach, fontSize = 10.sp)
                }
                Spacer(Modifier.height(6.dp))
                LazyColumn(Modifier.fillMaxWidth().weight(1f), contentPadding = PaddingValues(bottom = 10.dp), verticalArrangement = Arrangement.spacedBy(5.dp)) {
                    items(results, key = { it.id }) { place ->
                        val current = place.id == currentId
                        val shape = RoundedCornerShape(17.dp)
                        Pressable(
                            onClick = { onSelect(place.id) },
                            modifier = Modifier.fillMaxWidth().clip(shape).then(
                                if (current) Modifier.background(Brush.horizontalGradient(listOf(Color(0x403D6D68), Color(0x20B8C7FF)))).border(1.dp, Glass.Mint.copy(alpha = 0.45f), shape)
                                else Modifier
                            )
                        ) {
                            Row(Modifier.fillMaxWidth().padding(horizontal = 9.dp, vertical = 9.dp), verticalAlignment = Alignment.CenterVertically) {
                                Box(Modifier.size(36.dp).clip(RoundedCornerShape(12.dp)).background(if (current) Color(0x2230BFAE) else Color(0x0FFFFFFF)).border(1.dp, Glass.Line, RoundedCornerShape(12.dp)), contentAlignment = Alignment.Center) {
                                    Text(categoryGlyph(place.category), color = categoryColor(place.category), fontSize = 14.sp, fontWeight = FontWeight.Bold)
                                }
                                Spacer(Modifier.width(10.dp))
                                Column(Modifier.weight(1f)) {
                                    Text(place.title, color = Glass.Ink, fontSize = 15.sp, fontWeight = FontWeight.Bold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                    Spacer(Modifier.height(1.dp))
                                    Text("${campus.categoryLabel(place.category)} · ${place.fact.ifBlank { place.description }}", color = Glass.Sub, fontSize = 10.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                }
                                if (current) Text("当前选择", color = Glass.Mint, fontSize = 9.5.sp, fontWeight = FontWeight.SemiBold, modifier = Modifier.clip(RoundedCornerShape(50)).background(Color(0x1F50D6C0)).padding(horizontal = 7.dp, vertical = 4.dp))
                            }
                        }
                    }
                }
            }
        }
    }
}

// ── 分步导航 ────────────────────────────────────────────────────────────

@Composable
fun NavigationOverlay(route: RouteResult, from: Place?, to: Place?, onExit: () -> Unit) {
    var index by remember(route.fromId, route.toId, route.modeId) { mutableIntStateOf(0) }
    val steps = route.steps
    val current = steps.getOrNull(index.coerceIn(0, (steps.size - 1).coerceAtLeast(0)))
    val isLast = index >= steps.lastIndex
    BackHandler { if (index > 0) index-- else onExit() }
    Box(Modifier.fillMaxSize().background(Brush.verticalGradient(listOf(Color(0xFF0F1720), Color(0xFF0B0F16)))).safeDrawingPadding()) {
        Column(Modifier.fillMaxSize().padding(horizontal = 20.dp).padding(top = 10.dp, bottom = 20.dp)) {
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                BrandMark(36.dp)
                Spacer(Modifier.width(10.dp))
                Column(Modifier.weight(1f)) {
                    Text("首义行", color = Glass.Ink, fontFamily = FontFamily.Serif, fontSize = 19.sp, fontWeight = FontWeight.Bold)
                    Text("步行分步导航", color = Glass.Sub, fontSize = 9.5.sp, letterSpacing = 1.sp)
                }
                Pressable(onClick = onExit, modifier = Modifier.clip(RoundedCornerShape(50)).background(Color(0x12FFFFFF)).border(1.dp, Glass.Line, RoundedCornerShape(50)).padding(horizontal = 13.dp, vertical = 8.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Default.Close, null, tint = Glass.Sub, modifier = Modifier.size(13.dp))
                        Spacer(Modifier.width(4.dp))
                        Text("退出导航", color = Glass.Sub, fontSize = 11.sp, fontWeight = FontWeight.Medium)
                    }
                }
            }
            Spacer(Modifier.height(22.dp))
            Row(verticalAlignment = Alignment.Bottom) {
                Column {
                    Text("前往", color = Glass.Peach, fontSize = 11.sp, fontWeight = FontWeight.SemiBold, letterSpacing = 1.sp)
                    Text(to?.title ?: "目的地", color = Glass.Ink, fontSize = 25.sp, fontWeight = FontWeight.Bold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                }
                Spacer(Modifier.weight(1f))
                Text("${index + 1}", color = Glass.Ink, fontFamily = FontFamily.Serif, fontSize = 34.sp, fontWeight = FontWeight.Bold)
                Text(" / ${steps.size}", color = Glass.Sub, fontSize = 12.sp, modifier = Modifier.padding(bottom = 6.dp))
            }
            Spacer(Modifier.height(13.dp))
            Row(Modifier.fillMaxWidth().height(4.dp).clip(RoundedCornerShape(50)).background(Color(0x1AFFFFFF))) {
                Box(Modifier.fillMaxWidth(((index + 1).toFloat() / steps.size.coerceAtLeast(1)).coerceIn(0.03f, 1f)).height(4.dp).background(Brush.horizontalGradient(listOf(Color(0xFF9FC4FF), Color(0xFFFFB48B))), RoundedCornerShape(50)))
            }
            Spacer(Modifier.height(12.dp))
            Text("全程 ${route.distanceText} · 预计 ${route.minutesText} · ${from?.title ?: "起点"} 出发", color = Glass.Sub, fontSize = 11.sp)
            Spacer(Modifier.height(20.dp))
            Column(
                Modifier.fillMaxWidth().glassSurface(
                    RoundedCornerShape(30.dp), Glass.CardStrong,
                    Brush.linearGradient(listOf(Color(0xFF283548), Color(0xFF1D2636)))
                ).padding(21.dp)
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(
                        when (current?.type) { "finish" -> "到达"; "access_start", "access_end" -> "接驳"; "depart" -> "准备出发"; else -> "沿途前行" },
                        color = Glass.Lavender, fontSize = 11.sp, fontWeight = FontWeight.Bold, letterSpacing = 1.sp
                    )
                    Spacer(Modifier.weight(1f))
                    if (current?.distanceText?.isNotBlank() == true) {
                        Text(current.distanceText, color = Glass.Ink, fontSize = 12.sp, fontWeight = FontWeight.SemiBold, modifier = Modifier.clip(RoundedCornerShape(50)).background(Color(0x18FFFFFF)).padding(horizontal = 9.dp, vertical = 4.dp))
                    }
                }
                Spacer(Modifier.height(13.dp))
                Text(current?.title ?: "继续前行", color = Glass.Ink, fontFamily = FontFamily.Serif, fontSize = 32.sp, lineHeight = 42.sp, fontWeight = FontWeight.Bold)
                Spacer(Modifier.height(9.dp))
                Text(current?.detail?.ifBlank { "沿着路线继续步行。" } ?: "", color = Glass.Sub, fontSize = 14.sp, lineHeight = 23.sp)
                if (current?.synthetic == true) {
                    Spacer(Modifier.height(12.dp))
                    Text("此段为示意接驳路线，请以现场通行条件为准。", color = Glass.Peach, fontSize = 11.sp, lineHeight = 17.sp, modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(13.dp)).background(Color(0x18FFB48B)).padding(horizontal = 10.dp, vertical = 8.dp))
                }
            }
            Spacer(Modifier.height(12.dp))
            if (index < steps.lastIndex - 1) {
                Column(Modifier.fillMaxWidth().glassSurface(RoundedCornerShape(22.dp), Glass.Card).padding(15.dp)) {
                    Text("下一步 · ${steps[index + 1].title}", color = Glass.Sub, fontSize = 12.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                }
            }
            Spacer(Modifier.weight(1f))
            if (index > 0) {
                Pressable(onClick = { index-- }, modifier = Modifier.fillMaxWidth().height(45.dp).clip(RoundedCornerShape(16.dp)).background(Color(0x0FFFFFFF)).border(1.dp, Glass.Line, RoundedCornerShape(16.dp))) {
                    Row(Modifier.align(Alignment.Center), verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Default.ArrowBack, null, tint = Glass.Sub, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(5.dp))
                        Text("上一步", color = Glass.Sub, fontSize = 12.sp, fontWeight = FontWeight.Medium)
                    }
                }
                Spacer(Modifier.height(9.dp))
            }
            Pressable(
                onClick = { if (isLast) onExit() else index++ },
                modifier = Modifier.fillMaxWidth().height(55.dp).clip(RoundedCornerShape(19.dp))
                    .background(Brush.horizontalGradient(listOf(Color(0xFFFFC49B), Color(0xFFF29A76))))
                    .border(1.dp, Color(0x55FFFFFF), RoundedCornerShape(19.dp))
            ) {
                Row(Modifier.align(Alignment.Center), verticalAlignment = Alignment.CenterVertically) {
                    Text(if (isLast) "完成导航" else "下一步", color = Color(0xFF25170F), fontSize = 15.sp, fontWeight = FontWeight.Bold)
                    Spacer(Modifier.width(7.dp))
                    Icon(if (isLast) Icons.Default.Check else Icons.Default.ArrowForward, null, tint = Color(0xFF25170F), modifier = Modifier.size(19.dp))
                }
            }
            Spacer(Modifier.height(8.dp))
            Text("离线分步指引 · 请留意现场道路与通行情况", color = Glass.Muted, fontSize = 10.sp, modifier = Modifier.fillMaxWidth(), textAlign = TextAlign.Center)
        }
    }
}

// ── 文本辅助 ────────────────────────────────────────────────────────────

private fun buildAnnotatedStringWithAccent(first: String, accent: String, accentColor: Color) =
    buildAnnotatedString {
        append(first)
        withStyle(SpanStyle(color = accentColor)) { append(accent) }
    }
