package com.myuoccjgc.shouyixing

import android.content.Context
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.speech.tts.TextToSpeech
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material.icons.filled.ArrowForward
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Close
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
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
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import java.util.Locale

/**
 * 原生实时步行导航：定位只用于本机路线投影，自动推进步骤、偏航后重算、到达判定。
 * 手动上一步/下一步仍可用；语音通过系统 TTS 引擎，手机默认开启。
 */
@Composable
fun NativeLiveNavigationOverlay(
    route: RouteResult, campus: CampusData, from: Place?, to: Place?, onExit: () -> Unit,
    location: LocationController, onNeedLocation: () -> Unit
) {
    val context = LocalContext.current
    var liveRoute by remember(route.campusId, route.toId, route.modeId) { mutableStateOf(route) }
    var follow by rememberSaveable { mutableStateOf(false) }
    var voiceOn by rememberSaveable { mutableStateOf(true) }
    var note by remember { mutableStateOf<String?>(null) }
    var manualIndex by remember(liveRoute) { mutableIntStateOf(0) }
    var announced by remember(liveRoute) { mutableIntStateOf(-1) }
    val fix = location.fix
    val world = fix?.let { CampusGeo.toMap(campus.id, it.latitude, it.longitude) }
    val progress = remember(liveRoute, fix?.timestamp) { if (world != null) LiveNavigation.project(liveRoute, world) else null }
    val arrived = follow && fix != null && progress != null && LiveNavigation.arrived(liveRoute, fix, progress)
    val currentIndex = (if (follow && progress != null) progress.stepIndex else manualIndex).coerceIn(0, liveRoute.steps.lastIndex.coerceAtLeast(0))
    val current = liveRoute.steps.getOrNull(currentIndex)
    val isLast = currentIndex >= liveRoute.steps.lastIndex

    val tts = remember { TextToSpeech(context.applicationContext) {} }
    DisposableEffect(tts) {
        tts.language = Locale.SIMPLIFIED_CHINESE
        onDispose { tts.stop(); tts.shutdown() }
    }
    val vibrator = remember {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            (context.getSystemService(Context.VIBRATOR_SERVICE) as VibratorManager).defaultVibrator
        } else {
            @Suppress("DEPRECATION")
            context.getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
        }
    }
    fun buzz() {
        runCatching { vibrator.vibrate(VibrationEffect.createOneShot(55L, VibrationEffect.DEFAULT_AMPLITUDE)) }
    }

    BackHandler { if (manualIndex > 0 && !follow) manualIndex-- else onExit() }

    // 偏离当前路径超过约 35 m（或明显大于自身精度）时从当前位置重新规划。
    LaunchedEffect(fix?.latitude, fix?.longitude, follow, liveRoute) {
        if (follow && fix != null && world != null && progress != null) {
            val threshold = maxOf(35f, fix.accuracy * 1.35f)
            if (!arrived && progress.remaining > 20f && progress.offRoute > threshold) {
                val replanned = runCatching { CampusNavigator.routeFromPoint(campus, world, liveRoute.toId, liveRoute.modeId) }.getOrNull()
                if (replanned != null) {
                    liveRoute = replanned
                    manualIndex = 0
                    note = "已偏离原路线，已从当前位置重新规划"
                    if (voiceOn) tts.speak("你已偏离路线，已重新规划", TextToSpeech.QUEUE_FLUSH, null, "renav")
                    buzz()
                }
            }
        }
    }

    // 步骤变化、到达时播报并短震；只在实时跟随模式触发。
    LaunchedEffect(currentIndex, arrived, follow, voiceOn, announced) {
        if (!follow || fix == null) return@LaunchedEffect
        if (arrived) {
            if (announced != -2) {
                announced = -2
                if (voiceOn) tts.speak("已到达${to?.title ?: "目的地"}", TextToSpeech.QUEUE_FLUSH, null, "arrived")
                buzz()
            }
        } else if (currentIndex != announced) {
            announced = currentIndex
            val step = liveRoute.steps.getOrNull(currentIndex) ?: return@LaunchedEffect
            if (voiceOn) tts.speak(step.title, TextToSpeech.QUEUE_FLUSH, null, "step-$currentIndex")
            buzz()
        }
    }

    Box(Modifier.fillMaxSize().background(Brush.verticalGradient(listOf(Color(0xFF101721), Color(0xFF0B0F16)))).safeDrawingPadding()) {
        Column(Modifier.fillMaxSize().padding(horizontal = 20.dp).padding(top = 8.dp, bottom = 16.dp)) {
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                BrandMark(36.dp)
                Spacer(Modifier.width(10.dp))
                Column(Modifier.weight(1f)) {
                    Text("首义行", color = Glass.Ink, fontFamily = FontFamily.Serif, fontSize = 19.sp, fontWeight = FontWeight.Bold)
                    Text(if (follow) "实时步行导航" else "步行分步导航", color = Glass.Sub, fontSize = 9.5.sp, letterSpacing = 1.sp)
                }
                Pressable(onClick = { voiceOn = !voiceOn }, modifier = Modifier.clip(RoundedCornerShape(50)).background(Color(0x12FFFFFF)).border(1.dp, if (voiceOn) Glass.Lavender.copy(alpha = 0.55f) else Glass.Line, RoundedCornerShape(50)).padding(horizontal = 10.dp, vertical = 8.dp)) {
                    Text(if (voiceOn) "语音 开" else "语音 关", color = if (voiceOn) Glass.Lavender else Glass.Sub, fontSize = 10.sp, fontWeight = FontWeight.SemiBold)
                }
                Spacer(Modifier.width(6.dp))
                Pressable(onClick = onExit, modifier = Modifier.clip(RoundedCornerShape(50)).background(Color(0x12FFFFFF)).border(1.dp, Glass.Line, RoundedCornerShape(50)).padding(horizontal = 10.dp, vertical = 8.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Default.Close, null, tint = Glass.Sub, modifier = Modifier.size(12.dp))
                        Spacer(Modifier.width(3.dp))
                        Text("退出", color = Glass.Sub, fontSize = 10.sp, fontWeight = FontWeight.Medium)
                    }
                }
            }
            Spacer(Modifier.height(15.dp))
            Row(verticalAlignment = Alignment.Bottom) {
                Column(Modifier.weight(1f)) {
                    Text("前往", color = Glass.Peach, fontSize = 11.sp, fontWeight = FontWeight.SemiBold, letterSpacing = 1.sp)
                    Text(to?.title ?: "目的地", color = Glass.Ink, fontSize = 24.sp, fontWeight = FontWeight.Bold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    Text("${from?.title ?: "我的位置"} 出发 · ${liveRoute.modeLabel}", color = Glass.Sub, fontSize = 10.5.sp)
                }
                Text("${currentIndex + 1}", color = Glass.Ink, fontFamily = FontFamily.Serif, fontSize = 32.sp, fontWeight = FontWeight.Bold)
                Text(" / ${liveRoute.steps.size}", color = Glass.Sub, fontSize = 12.sp, modifier = Modifier.padding(bottom = 6.dp))
            }
            Spacer(Modifier.height(10.dp))
            val fraction = if (follow && progress != null) progress.percent / 100f else (currentIndex + 1f) / liveRoute.steps.size.coerceAtLeast(1)
            Row(Modifier.fillMaxWidth().height(4.dp).clip(RoundedCornerShape(50)).background(Color(0x1AFFFFFF))) {
                Box(Modifier.fillMaxWidth(fraction.coerceIn(0.03f, 1f)).height(4.dp).background(Brush.horizontalGradient(listOf(Color(0xFF84B8FF), Color(0xFFFFB48B))), RoundedCornerShape(50)))
            }
            Spacer(Modifier.height(12.dp))

            // 实时定位控制卡
            Column(Modifier.fillMaxWidth().glassSurface(RoundedCornerShape(24.dp), Glass.Card, Brush.linearGradient(listOf(Color(0xFF20384D), Color(0xFF172737)))).padding(15.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(
                        when {
                            follow && arrived -> "已到达目的地"
                            follow && fix != null -> "实时跟随中"
                            follow -> "正在等待定位…"
                            else -> "离线分步 · 可开启实时跟随"
                        }, color = if (follow && arrived) Glass.Mint else Glass.Lavender,
                        fontSize = 11.sp, fontWeight = FontWeight.Bold, letterSpacing = 0.8.sp
                    )
                    Spacer(Modifier.weight(1f))
                    if (fix != null) Text("精度约 ±${fix.accuracy.toInt()} m", color = Glass.Sub, fontSize = 10.sp)
                }
                if (follow && progress != null && fix != null) {
                    Spacer(Modifier.height(8.dp))
                    Row(verticalAlignment = Alignment.Bottom) {
                        Column {
                            Text(if (arrived) "已到达" else "距终点约", color = Glass.Sub, fontSize = 10.sp)
                            Text(if (arrived) to?.title ?: "目的地" else CampusNavigator.formatDistance(progress.remaining), color = Glass.Ink, fontFamily = FontFamily.Serif, fontSize = 27.sp, fontWeight = FontWeight.Bold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        }
                        Spacer(Modifier.weight(1f))
                        Column(horizontalAlignment = Alignment.End) {
                            Text("路线进度", color = Glass.Sub, fontSize = 10.sp)
                            Text("${progress.percent}%", color = Glass.Lavender, fontSize = 22.sp, fontWeight = FontWeight.Bold)
                        }
                    }
                    Spacer(Modifier.height(6.dp))
                    Text(
                        when {
                            arrived -> "已靠近终点，可完成导航。定位有误差，请以现场标志为准。"
                            fix.accuracy > 50f -> "定位信号较弱，进度仅供参考；请留意现场道路与安全。"
                            else -> note ?: "沿蓝点前进，脚步会更新进度；所有定位计算只在本机完成。"
                        }, color = if (fix.accuracy > 50f || note != null) Glass.Peach else Glass.Sub,
                        fontSize = 10.5.sp, lineHeight = 16.sp
                    )
                } else {
                    Spacer(Modifier.height(5.dp))
                    Text(location.message ?: "打开后使用系统定位自动推进步骤；偏航会从当前位置重算。位置不上传、不保存。", color = if (location.message != null) Glass.Peach else Glass.Sub, fontSize = 10.5.sp, lineHeight = 16.sp)
                }
                Spacer(Modifier.height(10.dp))
                Pressable(
                    onClick = {
                        if (follow) { manualIndex = currentIndex.coerceAtLeast(0); follow = false; note = null }
                        else { if (location.fix == null) onNeedLocation() else location.refresh(); follow = true; announced = -1 }
                    },
                    modifier = Modifier.fillMaxWidth().height(41.dp).clip(RoundedCornerShape(14.dp))
                        .then(if (follow) Modifier.background(Color(0x14FFFFFF)).border(1.dp, Glass.Line, RoundedCornerShape(14.dp)) else Modifier.background(Brush.horizontalGradient(listOf(Color(0xFFA8C8FF), Color(0xFF9EBBF5)))))
                ) {
                    Text(if (follow && fix == null) "等待定位 · 取消" else if (follow) "暂停跟随 · 切回手动" else "开启实时跟随", color = if (follow) Glass.Ink else Color(0xFF101C2B), fontSize = 12.sp, fontWeight = FontWeight.Bold, modifier = Modifier.align(Alignment.Center))
                }
            }
            Spacer(Modifier.height(11.dp))

            // 当前指引
            Column(Modifier.fillMaxWidth().glassSurface(RoundedCornerShape(27.dp), Glass.CardStrong, Brush.linearGradient(listOf(Color(0xFF27374A), Color(0xFF1C2735)))).padding(19.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(
                        if (arrived) "到达" else when (current?.type) { "finish" -> "到达"; "depart" -> "准备出发"; else -> "沿途前行" },
                        color = Glass.Lavender, fontSize = 11.sp, fontWeight = FontWeight.Bold, letterSpacing = 1.sp
                    )
                    Spacer(Modifier.weight(1f))
                    if (!follow && current?.distanceText?.isNotBlank() == true) {
                        Text(current.distanceText, color = Glass.Ink, fontSize = 12.sp, fontWeight = FontWeight.SemiBold, modifier = Modifier.clip(RoundedCornerShape(50)).background(Color(0x18FFFFFF)).padding(horizontal = 9.dp, vertical = 4.dp))
                    }
                }
                Spacer(Modifier.height(9.dp))
                Text(current?.title ?: "继续前行", color = Glass.Ink, fontFamily = FontFamily.Serif, fontSize = 28.sp, lineHeight = 36.sp, fontWeight = FontWeight.Bold)
                Spacer(Modifier.height(6.dp))
                Text(current?.detail?.ifBlank { "沿着路线继续步行。" } ?: "", color = Glass.Sub, fontSize = 13.sp, lineHeight = 20.sp)
                if (current?.synthetic == true) {
                    Spacer(Modifier.height(8.dp))
                    Text("此段为示意接驳路线，请以现场通行条件为准。", color = Glass.Peach, fontSize = 10.5.sp, lineHeight = 16.sp, modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).background(Color(0x18FFB48B)).padding(horizontal = 10.dp, vertical = 7.dp))
                }
            }
            if (currentIndex < liveRoute.steps.lastIndex - 1) {
                Spacer(Modifier.height(8.dp))
                Column(Modifier.fillMaxWidth().glassSurface(RoundedCornerShape(19.dp), Glass.Card).padding(horizontal = 14.dp, vertical = 11.dp)) {
                    Text("下一步 · ${liveRoute.steps[currentIndex + 1].title}", color = Glass.Sub, fontSize = 11.5.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                }
            }
            Spacer(Modifier.weight(1f))
            if (!follow) {
                if (currentIndex > 0) {
                    Pressable(onClick = { manualIndex = (currentIndex - 1).coerceAtLeast(0) }, modifier = Modifier.fillMaxWidth().height(42.dp).clip(RoundedCornerShape(15.dp)).background(Color(0x0FFFFFFF)).border(1.dp, Glass.Line, RoundedCornerShape(15.dp))) {
                        Row(Modifier.align(Alignment.Center), verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Default.ArrowBack, null, tint = Glass.Sub, modifier = Modifier.size(15.dp))
                            Spacer(Modifier.width(5.dp))
                            Text("上一步", color = Glass.Sub, fontSize = 12.sp, fontWeight = FontWeight.Medium)
                        }
                    }
                    Spacer(Modifier.height(8.dp))
                }
                Pressable(
                    onClick = { if (isLast) onExit() else manualIndex = (currentIndex + 1).coerceAtMost(liveRoute.steps.lastIndex) },
                    modifier = Modifier.fillMaxWidth().height(52.dp).clip(RoundedCornerShape(18.dp)).background(Brush.horizontalGradient(listOf(Color(0xFFFFC49B), Color(0xFFF29A76)))).border(1.dp, Color(0x55FFFFFF), RoundedCornerShape(18.dp))
                ) {
                    Row(Modifier.align(Alignment.Center), verticalAlignment = Alignment.CenterVertically) {
                        Text(if (isLast) "完成导航" else "下一步", color = Color(0xFF25170F), fontSize = 15.sp, fontWeight = FontWeight.Bold)
                        Spacer(Modifier.width(7.dp))
                        Icon(if (isLast) Icons.Default.Check else Icons.Default.ArrowForward, null, tint = Color(0xFF25170F), modifier = Modifier.size(18.dp))
                    }
                }
            } else if (arrived) {
                Pressable(onClick = onExit, modifier = Modifier.fillMaxWidth().height(50.dp).clip(RoundedCornerShape(18.dp)).background(Brush.horizontalGradient(listOf(Color(0xFFBDEBD9), Color(0xFF8CD5C0))))) {
                    Text("完成导航", color = Color(0xFF10231E), fontSize = 15.sp, fontWeight = FontWeight.Bold, modifier = Modifier.align(Alignment.Center))
                }
            }
            Spacer(Modifier.height(7.dp))
            Text("离线路网 + 本机实时定位 · 语音/震动可在上方关闭 · 请留意现场道路", color = Glass.Muted, fontSize = 9.5.sp, modifier = Modifier.fillMaxWidth(), textAlign = TextAlign.Center)
        }
    }
}
