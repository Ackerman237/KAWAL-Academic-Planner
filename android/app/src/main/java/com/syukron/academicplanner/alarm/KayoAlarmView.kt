package com.syukron.academicplanner.alarm

import android.animation.ValueAnimator
import android.content.Context
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.graphics.Typeface
import android.os.Build
import android.os.SystemClock
import android.text.TextPaint
import android.text.TextUtils
import android.view.View
import androidx.core.content.ContextCompat
import androidx.core.graphics.PathParser
import com.syukron.academicplanner.R
import kotlin.math.PI
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.sin
import kotlin.math.sqrt

/**
 * Kayo berteriak dan menggedor kaca di layar alarm, di atas riak air. Memenuhi layar di belakang
 * tulisan; [setStage] memberi tahu ruang kosong tempat Kayo dan balonnya. Satuannya mengikuti
 * `design-refs/kayo/contoh-alarm.html` (lebar layar 360).
 */
class KayoAlarmView(
  context: Context,
  private val voice: KayoVoice,
  private val bubbleFont: Typeface?,
  private val endless: Boolean,
  private val startAt: (Long) -> Long,
  private val onShake: (Float, Float) -> Unit,
) : View(context) {
  private enum class Reaction { STOP, NAP }

  private fun color(id: Int) = ContextCompat.getColor(context, id)

  private val bodyColor = color(R.color.kawal_alarm_accent)
  private val shadeColor = color(R.color.kawal_kayo_shade)
  private val inkColor = color(R.color.kawal_alarm_bg)
  private val lightColor = color(R.color.kawal_alarm_text)
  private val tongueColor = color(R.color.kawal_kayo_tongue)
  private val paperColor = color(R.color.kawal_kayo_paper)
  private val groundColor = color(R.color.kawal_kayo_ground)
  private val confettiColors = intArrayOf(
    tongueColor, bodyColor, lightColor, color(R.color.kawal_kayo_confetti_green), color(R.color.kawal_kayo_confetti_blue),
  )

  private val fill = Paint(Paint.ANTI_ALIAS_FLAG)
  private val stroke = Paint(Paint.ANTI_ALIAS_FLAG).apply {
    style = Paint.Style.STROKE
    strokeCap = Paint.Cap.ROUND
    strokeJoin = Paint.Join.ROUND
  }
  private val textPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
    color = inkColor
    textAlign = Paint.Align.CENTER
    typeface = bubbleFont
  }
  private val path = Path()
  private val oval = RectF()
  private val shapes = HashMap<String, Path>()
  private val animated = Build.VERSION.SDK_INT < Build.VERSION_CODES.O || ValueAnimator.areAnimatorsEnabled()

  private val stage = RectF()
  private var startedAt = 0L
  private var reaction: Reaction? = null
  private var reactionKind = 0
  private var reactionAt = 0L

  init {
    importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_NO
  }

  fun setStage(left: Float, top: Float, right: Float, bottom: Float) {
    stage.set(left, top, right, bottom)
    invalidate()
  }

  fun stop(kind: Int) = react(Reaction.STOP, kind)

  fun snooze(kind: Int) = react(Reaction.NAP, kind)

  private fun react(next: Reaction, kind: Int) {
    reaction = next
    reactionKind = kind
    reactionAt = SystemClock.elapsedRealtime()
    onShake(0f, 0f)
    invalidate()
  }

  private fun poseAt(time: Float, now: Long): KayoPose {
    val seconds = if (animated) (now - reactionAt) / 1000f else 0.6f + if (now - reactionAt > 1150) 1.2f else 0f
    return when (reaction) {
      Reaction.STOP -> KayoTimeline.stopped(reactionKind, seconds)
      Reaction.NAP -> KayoTimeline.snoozed(reactionKind, seconds)
      null -> if (animated) KayoTimeline.ringing(time, endless) else KayoTimeline.still(time)
    }
  }

  override fun onDraw(canvas: Canvas) {
    if (stage.isEmpty) return
    val now = SystemClock.elapsedRealtime()
    if (startedAt == 0L) startedAt = startAt(now)
    val time = (now - startedAt) / 1000f
    val pose = poseAt(time, now)
    val unit = min(stage.height() / STAGE_HEIGHT, width / SCREEN_WIDTH).coerceAtMost(MAX_ZOOM * width / SCREEN_WIDTH)

    var shakeX = 0f
    var shakeY = 0f
    for (hit in pose.hits) {
      if (hit.age >= SHAKE) continue
      val left = 1 - hit.age / SHAKE
      shakeX += left * 4 * sin(hit.age * 70) * if (hit.index % 2 == 0) 1 else -1
      shakeY += left * 2.5f * cos(hit.age * 60)
    }
    if (reaction == null) onShake(shakeX * unit, shakeY * unit)

    canvas.save()
    canvas.translate(stage.centerX() + shakeX * unit, stage.centerY() + shakeY * unit)
    canvas.scale(unit, unit)
    canvas.translate(-CENTER_X, -STAGE_MIDDLE)
    drawWater(canvas, if (animated) time else 0f, pose)
    drawGround(canvas, pose, time)
    drawBody(canvas, pose, time)
    for (hit in pose.hits) drawSpark(canvas, pose, hit)
    if (pose.confetti > 0) drawConfetti(canvas, pose.confetti)
    voice.text(pose, reactionKind)?.let { drawBubble(canvas, it, pose.bubble, width / unit) }
    canvas.restore()

    if (animated) postInvalidateOnAnimation() else postInvalidateDelayed(400)
  }

  // Riak air

  private fun wave(x: Float, y: Float, radius: Float, phase: Float, height: Float): Path {
    path.rewind()
    for (i in 0 until WAVE_POINTS) {
      val a = i * 2 * PI.toFloat() / WAVE_POINTS
      val r = radius + height * (sin(a * 7 + phase) + 0.6f * sin(a * 4 - phase * 1.3f))
      if (i == 0) path.moveTo(x + cos(a) * r, y + sin(a) * r) else path.lineTo(x + cos(a) * r, y + sin(a) * r)
    }
    path.close()
    return path
  }

  private fun drawWater(canvas: Canvas, time: Float, pose: KayoPose) {
    fill.color = lightColor
    stroke.color = lightColor
    for (i in 0 until WAVES) {
      val p = (time / KayoTimeline.LOOP + i / WAVES.toFloat()) % 1f
      val strength = min(1f, p / 0.12f) * (1 - p).pow(1.2f)
      wave(CENTER_X, WATER_Y, 70 + 230 * p + pose.shout * 7 * sin(time * 9 - i), time * 2.05f + i, 0.8f + 1.6f * p)
      fill.alpha = (255 * 0.11f * strength).toInt()
      canvas.drawPath(path, fill)
      stroke.alpha = (255 * 0.3f * strength).toInt()
      stroke.strokeWidth = 1.6f
      canvas.drawPath(path, stroke)
    }
    for (hit in pose.hits) {
      for (delay in RIPPLE_DELAYS) {
        val p = hit.age / KayoTimeline.RIPPLE - delay
        if (p <= 0) continue
        wave(hitX(pose, hit), 366f, 30 + 120 * (1 - (1 - p).pow(3)), time * 4, 0.9f)
        stroke.alpha = (255 * 0.42f * (1 - p).pow(2)).toInt()
        stroke.strokeWidth = 1.8f * (1 - p) + 0.7f
        canvas.drawPath(path, stroke)
      }
    }
  }

  private fun hitX(pose: KayoPose, hit: KayoHit) = pose.x + if (hit.index % 2 == 0) -74 else 74

  private fun drawSpark(canvas: Canvas, pose: KayoPose, hit: KayoHit) {
    if (hit.age >= SHAKE) return
    val left = 1 - hit.age / SHAKE
    val inner = 36 + (1 - left) * 18
    stroke.color = lightColor
    stroke.alpha = (255 * left).toInt()
    stroke.strokeWidth = 4f
    for (i in 0 until 8) {
      val a = i * PI.toFloat() / 4 + 0.3f
      val x = hitX(pose, hit)
      canvas.drawLine(
        x + cos(a) * inner, 362 + sin(a) * inner, x + cos(a) * (inner + 13 * left), 362 + sin(a) * (inner + 13 * left), stroke,
      )
    }
  }

  private fun drawConfetti(canvas: Canvas, t: Float) {
    for (i in 0 until 22) {
      val spread = 1 - (1 - (t * 1.4f).coerceAtMost(1f)).pow(3)
      val x = CENTER_X + cos(i * 2.4f) * (70 + i % 5 * 18) * spread
      val y = 380 - 150 * sin((t * 1.3f).coerceAtMost(1f) * 1.9f) * (0.6f + i % 4 * 0.18f) + t * t * 70
      canvas.save()
      canvas.rotate(i * 47 + t * 260, x, y)
      box(canvas, x, y, 9f, 5f, 1.5f, confettiColors[i % confettiColors.size])
      canvas.restore()
    }
  }

  // Badan

  private fun box(canvas: Canvas, x: Float, y: Float, w: Float, h: Float, r: Float, color: Int) {
    fill.color = color
    canvas.drawRoundRect(x, y, x + w, y + h, r, r, fill)
  }

  private fun dot(canvas: Canvas, x: Float, y: Float, r: Float, color: Int) {
    fill.color = color
    canvas.drawCircle(x, y, r, fill)
  }

  private fun line(canvas: Canvas, d: String, width: Float, color: Int = inkColor) {
    stroke.color = color
    stroke.strokeWidth = width
    canvas.drawPath(shapes.getOrPut(d) { PathParser.createPathFromPathData(d) }, stroke)
  }

  private fun drawGround(canvas: Canvas, pose: KayoPose, time: Float) {
    val shown = when {
      reaction != null || !animated -> 1f
      time < 0.8f -> ((time - 0.4f) / 0.4f).coerceIn(0f, 1f)
      !endless && time > KayoTimeline.END + 2.8f -> 1 - ((time - KayoTimeline.END - 2.8f) / 0.3f).coerceIn(0f, 1f)
      else -> 1f
    }
    val half = 66 * (1 - (KayoTimeline.FEET - pose.y) / 160).coerceIn(0.4f, 1f)
    fill.color = groundColor
    fill.alpha = (255 * 0.55f * shown).toInt()
    oval.set(CENTER_X - half, 489f, CENTER_X + half, 503f)
    canvas.drawOval(oval, fill)
  }

  private fun drawBody(canvas: Canvas, pose: KayoPose, time: Float) {
    canvas.save()
    if (animated && reaction == null && KayoTimeline.isBelowFloor(time, endless)) canvas.clipRect(-200f, -200f, 560f, 506f)
    canvas.translate(pose.x, pose.y)
    canvas.rotate(pose.turn)
    canvas.scale(pose.zoom * pose.stretchX, pose.zoom * pose.stretchY)
    canvas.translate(-52f, -118f)

    if (pose.shout > 0) drawShoutLines(canvas, pose.shout, time)
    pose.left?.let { drawSpring(canvas, it, -1) }
    pose.right?.let { drawSpring(canvas, it, 1) }

    stroke.color = bodyColor
    stroke.strokeWidth = WIRE
    canvas.drawRoundRect(23.9f, 1.9f, 31.1f, 26.9f, 3.6f, 3.6f, stroke)
    canvas.drawRoundRect(67.9f, 1.9f, 75.1f, 26.9f, 3.6f, 3.6f, stroke)
    box(canvas, 0f, 14f, 104f, 104f, 24f, shadeColor)
    box(canvas, 0f, 14f, 104f, 96f, 24f, bodyColor)
    drawEyes(canvas, pose)
    drawMouth(canvas, pose.mouth)
    when (pose.lips) {
      KayoLips.NONE -> Unit
      KayoLips.FLAT -> line(canvas, "M44 84H60", 5f)
      KayoLips.SAD -> line(canvas, "M43 87Q52 79 61 87", 5f)
      KayoLips.GRIN -> line(canvas, "M43 80Q52 90 61 80", 5f)
    }
    pose.left?.let { drawPalm(canvas, it, -1) }
    pose.right?.let { drawPalm(canvas, it, 1) }
    canvas.restore()
  }

  private fun drawShoutLines(canvas: Canvas, shout: Float, time: Float) {
    val push = 14 + 7 * sin(time * 16)
    stroke.color = bodyColor
    stroke.alpha = (255 * shout).toInt()
    stroke.strokeWidth = 5f
    for (side in SIDES) {
      val from = (if (side < 0) -14 else 118) + side * push * 0.4f
      canvas.drawLine(from, 30f, from + side * 18, 16f, stroke)
      canvas.drawLine(from, 52f, from + side * 18, 52f, stroke)
      canvas.drawLine(from, 74f, from + side * 18, 86f, stroke)
    }
  }

  private fun bar(canvas: Canvas, x: Float, top: Float, bottom: Float, width: Float) {
    stroke.color = inkColor
    stroke.strokeWidth = width
    canvas.drawLine(x, top, x, bottom, stroke)
  }

  private fun drawEyes(canvas: Canvas, pose: KayoPose) {
    val dx = pose.lookX
    val dy = pose.lookY
    when (pose.eyes) {
      KayoEyes.BIG -> for (x in floatArrayOf(35f, 69f)) {
        dot(canvas, x, 56f, 11f, inkColor)
        dot(canvas, x + 3.5f, 52f, 3.4f, paperColor)
      }
      KayoEyes.EAGER -> for (x in floatArrayOf(37f, 67f)) {
        bar(canvas, x, 47f, 65f, 14f)
        dot(canvas, x + 2.5f, 49f, 3.2f, paperColor)
      }
      KayoEyes.SHOUT -> line(canvas, "M26 50L44 58L26 66M78 50L60 58L78 66", 6.5f)
      KayoEyes.SHUT -> line(canvas, "M28 56H45M59 56H76", 6.5f)
      KayoEyes.SMILE -> line(canvas, "M27 62Q36 42 45 62M59 62Q68 42 77 62", 7f)
      KayoEyes.SLEEPY -> line(canvas, "M27 56Q36 66 45 56M59 56Q68 66 77 56", 6f)
      KayoEyes.WINK -> {
        bar(canvas, 37f, 48f, 64f, 13f)
        dot(canvas, 39.5f, 50f, 3f, paperColor)
        line(canvas, "M59 60Q68 46 77 60", 7f)
      }
      KayoEyes.POUT -> {
        bar(canvas, 37f, 54f, 64f, 12.5f)
        bar(canvas, 67f, 54f, 64f, 12.5f)
        line(canvas, "M27 45L43 40M77 45L61 40", 5f)
      }
      KayoEyes.LOOK -> {
        bar(canvas, 37 + dx, 50 + dy, 63 + dy, 12.5f)
        bar(canvas, 67 + dx, 50 + dy, 63 + dy, 12.5f)
      }
      KayoEyes.DOUBT -> {
        canvas.save()
        canvas.translate(dx, 0f)
        bar(canvas, 37f, 54f, 60f, 12.5f)
        bar(canvas, 67f, 50f, 63f, 12.5f)
        line(canvas, "M28 43H46M58 37Q67 31 76 37", 5f)
        canvas.restore()
      }
    }
  }

  /** Lidah mengikuti dasar mulut, jadi tidak pernah menjulur ke luar. */
  private fun drawMouth(canvas: Canvas, open: Float) {
    if (open < 0.05f) return
    val rx = 8 + 8 * open
    val ry = 2 + 13 * open
    oval.set(52 - rx, 85 - ry, 52 + rx, 85 + ry)
    fill.color = inkColor
    canvas.drawOval(oval, fill)
    val edge = 85 + ry * sin(TONGUE_ANGLE)
    val degrees = Math.toDegrees(TONGUE_ANGLE.toDouble()).toFloat()
    path.rewind()
    path.arcTo(oval, 180 - degrees, -(180 - 2 * degrees), true)
    path.quadTo(52f, edge - ry * 0.75f, 52 - rx * cos(TONGUE_ANGLE), edge)
    path.close()
    fill.color = tongueColor
    canvas.drawPath(path, fill)
  }

  // Tangan

  private fun handX(hand: KayoHand, side: Int) = mix(if (side < 0) 14f else 90f, hand.x, hand.reach)
  private fun handY(hand: KayoHand) = mix(84f, hand.y, hand.reach)
  private fun handSize(hand: KayoHand) = mix(0.5f, hand.size, hand.reach)
  private fun mix(a: Float, b: Float, p: Float) = a + (b - a) * p

  /** Lengan dari kawat jilid kalender: ikal separuh belakang gelap, separuh depan terang. */
  private fun drawSpring(canvas: Canvas, hand: KayoHand, side: Int) {
    if (hand.reach < 0.05f) return
    val size = handSize(hand)
    val ax = if (side < 0) 8f else 96f
    val ay = 86f
    val bx = handX(hand, side)
    val by = handY(hand) + 6 * size
    val mx = (ax + bx) / 2 + side * 12
    val my = (ay + by) / 2 + 8.4f
    for (front in booleanArrayOf(false, true)) {
      stroke.color = if (front) bodyColor else shadeColor
      stroke.strokeWidth = if (front) WIRE else 3f
      val bend = if (front) -5f else 5f
      for (i in 0..COILS) {
        val p = i / COILS.toFloat()
        val q = 1 - p
        val h = mix(7f, 8.5f * sqrt(size), p)
        canvas.save()
        canvas.translate(q * q * ax + 2 * q * p * mx + p * p * bx, q * q * ay + 2 * q * p * my + p * p * by)
        canvas.rotate(
          Math.toDegrees(
            atan2(
              (2 * q * (my - ay) + 2 * p * (by - my)).toDouble(),
              (2 * q * (mx - ax) + 2 * p * (bx - mx)).toDouble(),
            ),
          ).toFloat(),
        )
        path.rewind()
        path.moveTo(0f, h)
        path.cubicTo(bend, h, bend, -h, 0f, -h)
        canvas.drawPath(path, stroke)
        canvas.restore()
      }
    }
  }

  /** Telapak kotak membulat seperti badan Kayo, sisi bawahnya lebih gelap. */
  private fun drawPalm(canvas: Canvas, hand: KayoHand, side: Int) {
    if (hand.reach < 0.05f) return
    canvas.save()
    canvas.translate(handX(hand, side), handY(hand))
    canvas.rotate(hand.turn)
    canvas.scale(handSize(hand), handSize(hand))
    when (hand.palm) {
      KayoPalm.THUMB -> {
        box(canvas, -5f, -29f, 11f, 24f, 5.5f, bodyColor)
        box(canvas, -14f, -14f, 28f, 29f, 9.5f, shadeColor)
        box(canvas, -14f, -14f, 28f, 25f, 9.5f, bodyColor)
        line(canvas, "M-5 -4H8M-5 3H8", 2.6f, shadeColor)
      }
      KayoPalm.OPEN -> {
        for (i in 0 until 4) box(canvas, -14.1f + i * 7, if (i == 0 || i == 3) -21f else -25f, 7.2f, 18f, 3.6f, bodyColor)
        box(canvas, -14f, -11f, 28f, 26f, 9.5f, shadeColor)
        box(canvas, -14f, -11f, 28f, 22f, 9.5f, bodyColor)
        canvas.rotate(-52f * side, -12f * side, 4f)
        box(canvas, -12f * side - 4, -10f, 8f, 16f, 4f, bodyColor)
      }
      KayoPalm.FIST -> {
        box(canvas, -15f, -13f, 30f, 29f, 10f, shadeColor)
        box(canvas, -15f, -14f, 30f, 26f, 10f, bodyColor)
        line(canvas, "M-7 -13.5V-5M0 -13.5V-4.5M7 -13.5V-5", 2.6f, shadeColor)
        canvas.rotate(-8f * side)
        box(canvas, -10f, 0f, 18f, 9f, 4.5f, shadeColor)
        box(canvas, -10f, -1.5f, 18f, 8.5f, 4.25f, bodyColor)
      }
    }
    canvas.restore()
  }

  // Balon

  private fun drawBubble(canvas: Canvas, text: String, shown: Float, screen: Float) {
    if (shown <= 0) return
    val lines = text.split('\n')
    val room = screen - 2 * BUBBLE_MARGIN - 2 * BUBBLE_PADDING
    fun widest() = lines.maxOf { textPaint.measureText(it) }
    textPaint.textSize = BUBBLE_TEXT
    if (widest() > room) textPaint.textSize = (BUBBLE_TEXT * room / widest()).coerceAtLeast(BUBBLE_TEXT_MIN)
    val w = min(widest(), room) + 2 * BUBBLE_PADDING
    val h = lines.size * BUBBLE_LINE + 24
    // Ekor selalu di atas kepala Kayo; balon satu baris jadi lebih rendah.
    val top = BUBBLE_BOTTOM - h
    canvas.save()
    val zoom = KayoTimeline.overshoot(shown).coerceAtLeast(0f)
    canvas.scale(zoom, zoom, CENTER_X, BUBBLE_BOTTOM)
    box(canvas, CENTER_X - w / 2, top, w, h, 24f, lightColor)
    canvas.drawPath(shapes.getOrPut(BUBBLE_TAIL) { PathParser.createPathFromPathData(BUBBLE_TAIL) }, fill)
    lines.forEachIndexed { i, value ->
      val fitted = TextUtils.ellipsize(value, textPaint, room, TextUtils.TruncateAt.END).toString()
      canvas.drawText(fitted, CENTER_X, top + 32 + i * BUBBLE_LINE, textPaint)
    }
    canvas.restore()
  }

  private companion object {
    const val SCREEN_WIDTH = 360f
    const val CENTER_X = 180f
    /** Dari atas balon sampai bayangan kaki, ditambah sedikit napas. */
    const val STAGE_HEIGHT = 312f
    const val STAGE_MIDDLE = 356f
    const val MAX_ZOOM = 1.15f
    const val WATER_Y = 410f
    const val WAVES = 5
    const val WAVE_POINTS = 72
    val RIPPLE_DELAYS = floatArrayOf(0f, 0.16f)
    const val SHAKE = 0.28f
    const val WIRE = 3.75f
    const val COILS = 7
    const val TONGUE_ANGLE = 0.42f
    val SIDES = intArrayOf(-1, 1)
    const val BUBBLE_TEXT = 19f
    const val BUBBLE_TEXT_MIN = 15f
    const val BUBBLE_LINE = 25f
    const val BUBBLE_PADDING = 20f
    const val BUBBLE_MARGIN = 14f
    const val BUBBLE_BOTTOM = 286f
    const val BUBBLE_TAIL = "M168 284Q176 302 190 304Q186 294 194 284Z"
  }
}
