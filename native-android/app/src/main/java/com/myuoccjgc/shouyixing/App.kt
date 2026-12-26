package com.myuoccjgc.shouyixing

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Place
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat

private const val TAB_HOME = "home"
private const val TAB_EXPLORE = "explore"
private const val TAB_ME = "me"

private data class DockItem(val id: String, val label: String, val icon: ImageVector)
private val dockItems = listOf(
    DockItem(TAB_HOME, "首页", Icons.Default.Home),
    DockItem(TAB_EXPLORE, "探索", Icons.Default.Place),
    DockItem(TAB_ME, "我的", Icons.Default.Person)
)

private fun defaultFrom(c: CampusData) = c.places.firstOrNull { it.id == "gate" } ?: c.places.first()
private fun defaultTo(c: CampusData) = c.places.firstOrNull { it.id == "library" || it.category == "library" } ?: c.places.getOrElse(1) { c.places.first() }

@Composable
fun ShouyiApp() {
    val context = LocalContext.current
    val campuses = remember { CampusStore.load(context) }
    var campusId by rememberSaveable { mutableStateOf("wuchang") }
    var tab by rememberSaveable { mutableStateOf(TAB_HOME) }
    var fromId by rememberSaveable { mutableStateOf(defaultFrom(campuses[0]).id) }
    var toId by rememberSaveable { mutableStateOf(defaultTo(campuses[0]).id) }
    var modeId by rememberSaveable { mutableStateOf("recommended") }
    var pickerTarget by remember { mutableStateOf<String?>(null) }
    var selectedPlaceId by remember { mutableStateOf<String?>(null) }
    var showAbout by rememberSaveable { mutableStateOf(false) }
    var navActive by rememberSaveable { mutableStateOf(false) }
    var routeFromHere by rememberSaveable { mutableStateOf(false) }
    var pendingLocate by remember { mutableStateOf(false) }
    val location = remember(context) { LocationController(context) }
    DisposableEffect(Unit) { onDispose { location.stop() } }
    val permissionLauncher = rememberLauncherForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { result ->
        if (result.values.any { it }) location.refresh() else { location.onPermissionDenied(); pendingLocate = false }
    }
    fun locateMe() {
        pendingLocate = true
        val fine = ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
        val coarse = ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED
        if (fine || coarse) location.refresh() else permissionLauncher.launch(arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION))
    }
    val campus = campuses.firstOrNull { it.id == campusId } ?: campuses[0]
    val fix = location.fix
    LaunchedEffect(fix, pendingLocate) {
        val f = fix
        if (pendingLocate && f != null) {
            val near = CampusGeo.nearestCampus(f)
            if (near != campusId) {
                val next = campuses.firstOrNull { it.id == near }
                if (next != null) { campusId = near; fromId = defaultFrom(next).id; toId = defaultTo(next).id; modeId = "recommended"; selectedPlaceId = null; navActive = false }
            }
            routeFromHere = CampusGeo.distanceToOrigin(near, f) <= 3000f
            pendingLocate = false
        }
    }
    val route = remember(campusId, fromId, toId, modeId, routeFromHere, fix?.latitude, fix?.longitude) {
        val planned = if (routeFromHere && fix != null) runCatching {
            CampusNavigator.routeFromPoint(campus, CampusGeo.toMap(campusId, fix.latitude, fix.longitude), toId, modeId)
        }.getOrNull() else null
        planned ?: CampusNavigator.route(campus, fromId, toId, modeId)
    }

    fun switchCampus(id: String) {
        if (id == campusId) return
        val next = campuses.firstOrNull { it.id == id } ?: return
        campusId = id
        fromId = defaultFrom(next).id
        toId = defaultTo(next).id
        modeId = "recommended"
        selectedPlaceId = null
        navActive = false
        routeFromHere = false
    }

    fun openUrl(url: String) {
        runCatching { context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
    }

    AppBackdrop {
        Box(Modifier.fillMaxSize().windowInsetsPadding(WindowInsets.safeDrawing)) {
            if (showAbout) {
                AboutScreen(
                    campus = campus, version = BuildConfig.VERSION_NAME, onBack = { showAbout = false },
                    onOpenMap = { showAbout = false; tab = TAB_HOME }, onExplore = { showAbout = false; tab = TAB_EXPLORE },
                    onOpenUrl = ::openUrl
                )
            } else {
                Column(Modifier.fillMaxSize()) {
                    TopBar(campus, campuses, onCampus = ::switchCampus, onInfo = { showAbout = true })
                    Box(Modifier.fillMaxWidth().weight(1f)) {
                        when (tab) {
                            TAB_HOME -> HomeScreen(
                                campus, route, modeId, selectedPlaceId, onMode = { modeId = it },
                                onPickFrom = { routeFromHere = false; pickerTarget = "from" }, onPickTo = { pickerTarget = "to" },
                                onSwap = { routeFromHere = false; val t = fromId; fromId = toId; toId = t; navActive = false },
                                onPlaceTap = { selectedPlaceId = it },
                                onDismissPlace = { selectedPlaceId = null },
                                onSelectPlaceAs = { id, target ->
                                    if (target == "from") { fromId = id; routeFromHere = false } else toId = id
                                    selectedPlaceId = null
                                },
                                onStart = { navActive = true },
                                location = location, onLocate = ::locateMe, routeFromHere = routeFromHere
                            )
                            TAB_EXPLORE -> ExploreScreen(campus, onSelectPlace = { id ->
                                if (fromId == id) {
                                    val other = campus.places.firstOrNull { it.id != id } ?: campus.places.first()
                                    fromId = other.id
                                }
                                toId = id; tab = TAB_HOME
                            })
                            else -> MeScreen(
                                campus, campuses, onCampus = ::switchCampus, onAbout = { showAbout = true },
                                onHome = { tab = TAB_HOME }, onExplore = { tab = TAB_EXPLORE }, onOpenUrl = ::openUrl
                            )
                        }
                        BottomDock(tab, onTab = { tab = it }, modifier = Modifier.align(Alignment.BottomCenter))
                    }
                }
            }
            if (pickerTarget != null) {
                PlacePickerDialog(
                    campus = campus, title = if (pickerTarget == "from") "起点在哪里？" else "终点去哪里？",
                    currentId = if (pickerTarget == "from") fromId else toId,
                    onSelect = { id ->
                        if (pickerTarget == "from") { fromId = id; routeFromHere = false } else toId = id
                        selectedPlaceId = null; pickerTarget = null; navActive = false
                    }, onDismiss = { pickerTarget = null }
                )
            }
            if (navActive) {
                NativeLiveNavigationOverlay(
                    route, campus = campus, from = campus.place(route.fromId), to = campus.place(route.toId),
                    onExit = { navActive = false; location.stop() }, location = location, onNeedLocation = ::locateMe
                )
            }
        }
    }
}

@Composable
private fun TopBar(campus: CampusData, campuses: List<CampusData>, onCampus: (String) -> Unit, onInfo: () -> Unit) {
    Row(
        Modifier.fillMaxWidth().height(64.dp).padding(horizontal = 14.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        BrandMark(36.dp)
        Spacer(Modifier.width(9.dp))
        Column {
            Text("首义行", color = Glass.Ink, fontSize = 19.sp, fontWeight = FontWeight.Bold, letterSpacing = 1.sp)
            Text("SHOUYI CAMPUS WALK", color = Glass.Sub, fontSize = 7.4.sp, letterSpacing = 1.25.sp, fontWeight = FontWeight.Medium)
        }
        Spacer(Modifier.weight(1f))
        Row(
            Modifier.clip(RoundedCornerShape(50)).background(Color(0xFF1A1F27)).border(1.dp, Glass.Line, RoundedCornerShape(50)).padding(3.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            for (c in campuses) {
                val active = c.id == campus.id
                Pressable(
                    onClick = { onCampus(c.id) },
                    modifier = Modifier.clip(RoundedCornerShape(50)).then(
                        if (active) Modifier.background(Brush.linearGradient(listOf(Color(0xFFE7EEFF), Color(0xFFB9CFF2)))) else Modifier
                    )
                ) {
                    Text(
                        if (c.id == "jiayu") "嘉鱼" else "武昌", color = if (active) Color(0xFF15202F) else Glass.Sub,
                        fontSize = 12.sp, fontWeight = if (active) FontWeight.Bold else FontWeight.Medium,
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 7.dp), textAlign = TextAlign.Center
                    )
                }
            }
        }
        Spacer(Modifier.width(8.dp))
        Pressable(onClick = onInfo, modifier = Modifier.size(36.dp).clip(CircleShape).background(Color(0xFF1A1F27)).border(1.dp, Glass.Line, CircleShape)) {
            Icon(Icons.Default.Info, contentDescription = "关于", tint = Glass.Ink, modifier = Modifier.align(Alignment.Center).size(18.dp))
        }
    }
}

@Composable
private fun BottomDock(tab: String, onTab: (String) -> Unit, modifier: Modifier = Modifier) {
    Box(modifier.fillMaxWidth().navigationBarsPadding().padding(start = 16.dp, end = 16.dp, bottom = 12.dp), contentAlignment = Alignment.Center) {
        Row(
            Modifier.widthIn(max = 350.dp).fillMaxWidth().clip(RoundedCornerShape(50)).background(Color(0xF222282F))
                .border(1.dp, Brush.linearGradient(listOf(Color(0x3DFFFFFF), Color(0x0CFFFFFF), Color(0x26FFFFFF))), RoundedCornerShape(50)).padding(5.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            for (item in dockItems) {
                val active = item.id == tab
                Pressable(
                    onClick = { onTab(item.id) },
                    modifier = Modifier.weight(1f).height(51.dp).clip(RoundedCornerShape(50)).then(
                        if (active) Modifier.background(Brush.linearGradient(listOf(Color(0xFFE6EDFF), Color(0xFFB5D5EF)), start = androidx.compose.ui.geometry.Offset(0f, 0f), end = androidx.compose.ui.geometry.Offset(520f, 180f))) else Modifier
                    )
                ) {
                    Column(Modifier.align(Alignment.Center), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
                        Icon(item.icon, contentDescription = item.label, tint = if (active) Color(0xFF111B28) else Glass.Sub, modifier = Modifier.size(21.dp))
                        Spacer(Modifier.height(1.dp))
                        Text(item.label, color = if (active) Color(0xFF111B28) else Glass.Sub, fontSize = 10.sp, fontWeight = if (active) FontWeight.Bold else FontWeight.Medium)
                    }
                }
            }
        }
    }
}
