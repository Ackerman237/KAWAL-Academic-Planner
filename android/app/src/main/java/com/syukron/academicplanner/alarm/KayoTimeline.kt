package com.syukron.academicplanner.alarm

import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.floor
import kotlin.math.pow
import kotlin.math.sin

enum class KayoEyes { BIG, EAGER, SHOUT, SHUT, SMILE, SLEEPY, WINK, POUT, LOOK, DOUBT }

enum class KayoLips { NONE, FLAT, SAD, GRIN }

enum class KayoPalm { FIST, OPEN, THUMB }

enum class KayoLine { NONE, CALL, FACT, GO, BYE, STOP, NAP_ASK, NAP_YES }

/** Letak tangan memakai ukuran badan Kayo (104 x 118); `reach` 0 berarti masih di balik badan. */
class KayoHand(
  val reach: Float,
  val x: Float,
  val y: Float,
  val size: Float,
  val turn: Float,
  val palm: KayoPalm = KayoPalm.FIST,
)

/** Gedoran ke-`index` yang mengenai kaca `age` detik lalu. */
class KayoHit(val index: Int, val age: Float)

class KayoPose {
  var zoom = 1.36f
  var x = 180f
  var y = KayoTimeline.FEET
  var stretchX = 1f
  var stretchY = 1f
  var turn = 0f
  var eyes = KayoEyes.BIG
  var lookX = 0f
  var lookY = 0f
  var mouth = 0f
  var lips = KayoLips.NONE
  var shout = 0f
  var line = KayoLine.NONE
  var bubble = 0f
  var round = 0
  var left: KayoHand? = null
  var right: KayoHand? = null
  var hits: List<KayoHit> = emptyList()
  var confetti = 0f
}

/** Urutan reaksi sama dengan urutan kalimatnya di `notif.alarm.shout`. */
object KayoReaction {
  const val STOP = 4
  const val NAP = 4
  const val STOP_MS = 1500L
  const val NAP_MS = 2400L
}

/**
 * Gerak Kayo di layar alarm sebagai fungsi murni dari detik; acuannya `design-refs/kayo/contoh-alarm.html`.
 * Pembuka + 6 putaran + penutup = 60 detik, sama dengan lama alarm berbunyi. Tiap putaran mulai dan
 * selesai di pose yang sama supaya sambungannya tidak terlihat.
 */
object KayoTimeline {
  const val FEET = 492f
  const val INTRO = 1.2f
  const val LOOP = 9.2f
  private const val ROUNDS = 6
  const val END = INTRO + LOOP * ROUNDS
  private const val LEAVE = 2.7f

  private val KNOCKS = listOf(3.35f, 3.7f, 4.05f, 4.75f, 5.1f, 5.45f)
  private const val HIT_LEAD = 0.13f
  private const val HIT_LENGTH = 0.35f
  const val RIPPLE = 1.5f
  private const val JUMPS_AT = 7.05f
  private const val JUMP = 0.55f

  private fun lin(t: Float, a: Float, b: Float) = ((t - a) / (b - a)).coerceIn(0f, 1f)
  private fun mix(a: Float, b: Float, p: Float) = a + (b - a) * p
  private fun out(p: Float) = 1 - (1 - p).pow(3)
  private fun ease(p: Float) = if (p < 0.5f) 4 * p * p * p else 1 - (-2 * p + 2).pow(3) / 2
  private fun bump(p: Float) = sin(p.coerceIn(0f, 1f) * PI.toFloat())
  private fun window(t: Float, a: Float, b: Float, rise: Float = 0.25f, fall: Float = 0.25f) =
    out(lin(t, a, a + rise)) * (1 - ease(lin(t, b - fall, b)))
  fun overshoot(p: Float) = 1 + 2.2f * (p - 1).pow(3) + 1.2f * (p - 1).pow(2)

  /** Benar selama badan Kayo masih atau sudah tersembunyi di bawah lantai. */
  fun isBelowFloor(t: Float, endless: Boolean) = t < INTRO || (!endless && t > END + LEAVE)

  /** Getar mengikuti gerak: teriakan, tiap gedoran, dan tiap pendaratan. Diulang dari indeks 1. */
  fun vibration(): LongArray {
    val pulses = listOf(0.7f to 0.5f, 1.4f to 0.5f, 2.1f to 0.5f) + KNOCKS.map { it to 0.18f } +
      (1..3).map { JUMPS_AT + it * JUMP to 0.12f }
    val ms = { seconds: Float -> (seconds * 1000).toLong() }
    val pattern = mutableListOf(ms(INTRO + pulses.first().first))
    pulses.forEachIndexed { i, (start, length) ->
      val next = if (i < pulses.lastIndex) pulses[i + 1].first else LOOP + pulses.first().first
      pattern += ms(length)
      pattern += ms(next - start - length)
    }
    return pattern.toLongArray()
  }

  private fun swing(u: Float, side: Int): Float {
    var power = 0f
    KNOCKS.forEachIndexed { i, at ->
      val d = u - at + HIT_LEAD
      if (i % 2 == side && d >= 0 && d < HIT_LENGTH) {
        power = if (d < HIT_LEAD) (d / HIT_LEAD).pow(2) else 1 - ease((d - HIT_LEAD) / (HIT_LENGTH - HIT_LEAD))
      }
    }
    return power
  }

  private fun fists(u: Float, reach: Float, pose: KayoPose) {
    val l = swing(u, 0)
    val r = swing(u, 1)
    fun fist(p: Float, side: Int) = KayoHand(
      reach = reach,
      x = if (side < 0) mix(-26f, 2f, p) else mix(130f, 102f, p),
      y = mix(62f, 26f, p),
      size = mix(1f, 1.55f, p),
      turn = side * mix(14f, -6f, p),
    )
    pose.left = fist(l, -1)
    pose.right = fist(r, 1)
    pose.zoom = 1.36f + 0.12f * reach + 0.03f * maxOf(l, r)
    pose.mouth = 0.5f * reach * (0.75f + 0.25f * maxOf(l, r))
    pose.turn = (r - l) * 4
  }

  fun ringing(t: Float, endless: Boolean): KayoPose {
    val pose = KayoPose()
    when {
      t < INTRO -> {
        pose.y = mix(760f, FEET, overshoot(lin(t, 0.1f, 0.8f)))
        pose.stretchY = 1 + 0.18f * bump(lin(t, 0.1f, INTRO))
        pose.stretchX = 2 - pose.stretchY
      }
      t >= END && !endless -> goodbye(t - END, pose)
      else -> {
        val round = floor((t - INTRO) / LOOP).toInt()
        pose.round = round
        loop(t - INTRO - round * LOOP, pose)
      }
    }
    return pose
  }

  private fun goodbye(u: Float, pose: KayoPose) {
    val s = ease(lin(u, 0.5f, 1f))
    pose.line = KayoLine.BYE
    pose.bubble = window(u, 0.1f, LEAVE)
    pose.eyes = if (u < 0.5f) KayoEyes.BIG else if (u < 2.5f) KayoEyes.LOOK else KayoEyes.SLEEPY
    pose.lookY = 2 * s
    if (u > 0.5f) pose.lips = KayoLips.SAD
    pose.turn = -4 * s * (1 - lin(u, 2.4f, 2.9f))
    pose.stretchY = 1 - 0.05f * s
    pose.y = mix(FEET, 780f, lin(u, 2.75f, 3.4f).pow(2))
  }

  private fun loop(u: Float, pose: KayoPose) {
    pose.hits = KNOCKS.mapIndexedNotNull { i, at -> (u - at).takeIf { it >= 0 && it < RIPPLE }?.let { KayoHit(i, it) } }
    when {
      u < 0.7f -> {
        val p = ease(lin(u, 0f, 0.55f))
        pose.stretchX = 1 + 0.13f * p
        pose.stretchY = 1 - 0.09f * p
        if (p > 0.25f) pose.eyes = KayoEyes.SHUT
      }
      u < 2.95f -> {
        val g = window(u, 0.7f, 2.95f, 0.2f, 0.35f)
        val held = 1 - out(lin(u, 0.7f, 0.85f))
        val shiver = sin(u * 34) * g
        pose.mouth = g * (0.86f + 0.14f * sin(u * 22))
        pose.stretchY = 1 + 0.09f * g - 0.09f * held
        pose.stretchX = 1 - 0.04f * g + 0.13f * held
        pose.x += shiver * 1.8f
        pose.turn = shiver * 1.2f
        pose.eyes = if (g > 0.5f) KayoEyes.SHOUT else KayoEyes.EAGER
        pose.shout = g
        pose.line = KayoLine.CALL
        pose.bubble = window(u, 0.75f, 2.9f)
      }
      u < 5.95f -> {
        val g = window(u, 2.95f, 5.95f, 0.3f, 0.35f)
        fists(u, g, pose)
        pose.y = FEET + 6 * g
        pose.eyes = KayoEyes.EAGER
        pose.line = KayoLine.FACT
        pose.bubble = window(u, 3.05f, 6.9f)
      }
      u < JUMPS_AT -> {
        val g = window(u, 5.95f, JUMPS_AT)
        pose.turn = 9 * g
        pose.x += 10 * g
        if (g > 0.3f) pose.eyes = KayoEyes.LOOK
        pose.lookX = 9 * sin((u - 6) * 5.4f) * g
        pose.line = KayoLine.FACT
        pose.bubble = window(u, 3.05f, 6.9f)
      }
      else -> {
        val v = (u - JUMPS_AT) / JUMP
        val jumping = v < 3
        val lift = if (jumping) sin((v - floor(v)) * PI.toFloat()) else 0f
        pose.y -= 20 * lift
        pose.stretchY = 1 + 0.07f * lift
        pose.stretchX = 2 - pose.stretchY
        if (jumping) pose.eyes = KayoEyes.EAGER
        pose.mouth = 0.6f * window(u, JUMPS_AT, 8.75f, 0.15f, 0.2f)
        pose.line = KayoLine.GO
        pose.bubble = window(u, 7.1f, 9f)
      }
    }
  }

  fun stopped(kind: Int, t: Float): KayoPose = KayoPose().apply {
    val g = out(lin(t, 0.05f, 0.3f))
    line = KayoLine.STOP
    bubble = lin(t, 0.05f, 0.3f)
    eyes = KayoEyes.SMILE
    lips = KayoLips.GRIN
    when (kind) {
      0 -> {
        eyes = KayoEyes.WINK
        turn = -5 * g
        right = KayoHand(g, 124f, 44f, 1.25f, 8 + 6 * sin(t * 9) * (1 - lin(t, 0.4f, 1f)), KayoPalm.THUMB)
      }
      1 -> {
        val lift = bump(lin(t, 0f, 0.45f)) + 0.5f * bump(lin(t, 0.5f, 0.85f))
        y -= 26 * lift
        stretchY = 1 + 0.08f * lift
        stretchX = 2 - stretchY
      }
      2 -> {
        val wave = sin(t * 14) * 8
        y -= 14 * abs(sin(t * 6)) * (1 - lin(t, 1f, 1.5f))
        lips = KayoLips.NONE
        mouth = 0.8f * g
        left = KayoHand(g, -20f, 18f, 1.15f, -14 + wave, KayoPalm.OPEN)
        right = KayoHand(g, 124f, 18f, 1.15f, 14 + wave, KayoPalm.OPEN)
        confetti = t
      }
      else -> {
        stretchY = 1 + 0.05f * g
        stretchX = 1 - 0.03f * g
        eyes = KayoEyes.EAGER
        right = KayoHand(g, 100f, 34f, 1.1f, -38f, KayoPalm.OPEN)
      }
    }
  }

  fun snoozed(kind: Int, t: Float): KayoPose = KayoPose().apply {
    if (t >= 1.15f) {
      line = KayoLine.NAP_YES
      bubble = lin(t, 1.15f, 1.4f)
      eyes = KayoEyes.SLEEPY
      turn = -4 * ease(lin(t, 1.05f, 1.35f))
      if (kind == 3) {
        stretchY = 0.92f
        stretchX = 1.05f
      } else {
        stretchY = 1 - 0.04f * bump(lin(t, 1.3f, 1.7f))
        lips = KayoLips.GRIN
      }
      return@apply
    }
    val g = out(lin(t, 0f, 0.3f))
    line = KayoLine.NAP_ASK
    bubble = window(t, 0.05f, 1.15f)
    when (kind) {
      0 -> {
        eyes = KayoEyes.POUT
        lips = KayoLips.SAD
        stretchY = 1 - 0.06f * g
        stretchX = 1 + 0.05f * g
        turn = 2 * sin(t * 16) * (1 - lin(t, 0.2f, 0.6f))
      }
      1 -> {
        mouth = 0.55f * g
        y -= 30 * bump(lin(t, 0f, 0.4f))
        left = KayoHand(g, -22f, 34f, 1.1f, -10f, KayoPalm.OPEN)
        right = KayoHand(g, 126f, 34f, 1.1f, 10f, KayoPalm.OPEN)
      }
      2 -> {
        eyes = KayoEyes.DOUBT
        lookX = -7 * g
        lips = KayoLips.FLAT
        turn = -7 * g
      }
      else -> {
        val yawn = bump(lin(t, 0.1f, 1.1f))
        eyes = KayoEyes.SHUT
        mouth = yawn
        stretchY = 1 + 0.06f * yawn - 0.08f * lin(t, 0.9f, 1.1f)
      }
    }
  }

  /** Untuk HP yang animasinya dimatikan: pose diam, hanya isi balon yang berganti. */
  fun still(t: Float): KayoPose = KayoPose().apply {
    round = floor(t / LOOP).toInt()
    val u = t - round * LOOP
    line = if (u < 3) KayoLine.CALL else if (u < 6) KayoLine.FACT else KayoLine.GO
    bubble = 1f
    eyes = KayoEyes.EAGER
    mouth = 0.5f
  }
}
