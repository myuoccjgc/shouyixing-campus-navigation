package com.myuoccjgc.shouyixing

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

object Glass {
    val Bg = Color(0xFF0E1015)
    val Card = Color(0xE61D2128)
    val CardStrong = Color(0xFF22262E)
    val Field = Color(0xFF272C35)
    val Ink = Color(0xFFF4F5F9)
    val Sub = Color(0xFFA9ACB9)
    val Muted = Color(0xFF747986)
    val Lavender = Color(0xFFB8C7FF)
    val Sky = Color(0xFF9FD7EC)
    val Mint = Color(0xFF99DDC8)
    val Peach = Color(0xFFFFB48B)
    val PeachDeep = Color(0xFFE99870)
    val Coral = Color(0xFFFF8769)
    val Line = Color(0x16FFFFFF)
    val LineStrong = Color(0x2AFFFFFF)
}

@Composable
fun glassStroke(alpha: Float = 1f): Brush = Brush.linearGradient(
    listOf(
        Color.White.copy(alpha = 0.19f * alpha), Color.White.copy(alpha = 0.055f * alpha),
        Color.White.copy(alpha = 0.12f * alpha)
    )
)

fun Modifier.glassSurface(shape: RoundedCornerShape, color: Color = Glass.Card, brush: Brush? = null): Modifier =
    this.clip(shape)
        .background(brush ?: Brush.linearGradient(listOf(color, color)))
        .border(1.dp, Brush.linearGradient(listOf(Color.White.copy(alpha = 0.17f), Color.White.copy(alpha = 0.04f), Color.White.copy(alpha = 0.09f))), shape)

@Composable
fun AppBackdrop(content: @Composable BoxScope.() -> Unit) {
    Box(Modifier.fillMaxSize().background(Brush.verticalGradient(listOf(Color(0xFF11131A), Color(0xFF0D0F14), Color(0xFF0C0E12))))) {
        Canvas(Modifier.fillMaxSize()) {
            drawCircle(
                brush = Brush.radialGradient(listOf(Color(0x387E91F5), Color.Transparent), center = Offset(size.width * 0.92f, size.height * 0.04f), radius = size.width * 0.78f),
                radius = size.width * 0.78f, center = Offset(size.width * 0.92f, size.height * 0.04f)
            )
            drawCircle(
                brush = Brush.radialGradient(listOf(Color(0x22F5A576), Color.Transparent), center = Offset(size.width * 0.05f, size.height * 0.46f), radius = size.width * 0.62f),
                radius = size.width * 0.62f, center = Offset(size.width * 0.05f, size.height * 0.46f)
            )
            drawCircle(
                brush = Brush.radialGradient(listOf(Color(0x2267B9D4), Color.Transparent), center = Offset(size.width * 0.18f, size.height * 0.95f), radius = size.width * 0.7f),
                radius = size.width * 0.7f, center = Offset(size.width * 0.18f, size.height * 0.95f)
            )
        }
        content()
    }
}

/** 首义行原创路径标记：深青底、奶油色弯路与暖橙终点。 */
@Composable
fun BrandMark(side: Dp, light: Boolean = false, modifier: Modifier = Modifier) {
    val s = side.value
    val tileA = if (light) Color(0xFFDCE4FF) else Color(0xFF214A42)
    val tileB = if (light) Color(0xFFA9B8F2) else Color(0xFF173D35)
    val pathColor = if (light) Color(0xFF28314C) else Color(0xFFF7EEDB)
    val dot = if (light) Color(0xFF5F70C4) else Color(0xFFFF9A79)
    Canvas(modifier) {
        val px = s * density
        drawRoundRect(
            brush = Brush.linearGradient(listOf(tileA, tileB), start = Offset(0f, 0f), end = Offset(px, px)),
            size = Size(px, px), cornerRadius = CornerRadius(px * 0.3f, px * 0.3f)
        )
        val route = Path().apply {
            moveTo(px * 0.29f, px * 0.69f)
            cubicTo(px * 0.19f, px * 0.58f, px * 0.31f, px * 0.51f, px * 0.41f, px * 0.57f)
            cubicTo(px * 0.52f, px * 0.65f, px * 0.55f, px * 0.53f, px * 0.64f, px * 0.43f)
        }
        drawPath(route, pathColor, style = Stroke(width = px * 0.095f, cap = StrokeCap.Round, join = StrokeJoin.Round))
        drawCircle(pathColor, radius = px * 0.13f, center = Offset(px * 0.29f, px * 0.69f))
        drawCircle(tileB, radius = px * 0.05f, center = Offset(px * 0.29f, px * 0.69f))
        drawCircle(dot, radius = px * 0.145f, center = Offset(px * 0.68f, px * 0.36f))
        drawCircle(if (light) Color(0xFFF3E9F7) else Color(0xFFF7EEDB), radius = px * 0.055f, center = Offset(px * 0.68f, px * 0.36f))
    }
}

@Composable
fun rememberPress(): Pair<MutableInteractionSource, (() -> Modifier)> {
    val source = remember { MutableInteractionSource() }
    val pressed by source.collectIsPressedAsState()
    val scale by animateFloatAsState(if (pressed) 0.965f else 1f, tween(110), label = "press")
    return source to { Modifier.graphicsLayer { scaleX = scale; scaleY = scale } }
}

/** 带轻微按压回弹的点击容器；不引入逐帧滤镜。 */
@Composable
fun Pressable(
    onClick: () -> Unit, modifier: Modifier = Modifier, enabled: Boolean = true,
    content: @Composable BoxScope.() -> Unit
) {
    val source = remember { MutableInteractionSource() }
    val pressed by source.collectIsPressedAsState()
    val scale by animateFloatAsState(if (pressed) 0.972f else 1f, tween(110), label = "press-scale")
    Box(
        modifier.then(Modifier.graphicsLayer { scaleX = scale; scaleY = scale })
            .clickable(interactionSource = source, indication = null, enabled = enabled, onClick = onClick),
        content = content
    )
}

fun categoryGlyph(id: String): String = when (id) {
    "gate" -> "门"
    "teaching" -> "教"
    "library" -> "图"
    "dining" -> "食"
    "dorm" -> "宿"
    "venue" -> "体"
    "service" -> "服"
    else -> "地"
}

fun categoryColor(id: String): Color = when (id) {
    "gate" -> Color(0xFFA9BBFF)
    "teaching" -> Color(0xFF98DCC8)
    "library" -> Color(0xFFFFBE98)
    "dining" -> Color(0xFFF1CD85)
    "dorm" -> Color(0xFF9CCBEF)
    "venue" -> Color(0xFFF2AFC6)
    "service" -> Color(0xFFC6B2F3)
    else -> Glass.Lavender
}

fun categorySoft(id: String): Color = categoryColor(id).copy(alpha = 0.14f)
