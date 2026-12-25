package com.syukron.academicplanner.alarm

import android.app.Activity
import com.syukron.academicplanner.DisplayScale
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.graphics.drawable.GradientDrawable
import android.media.MediaPlayer
import android.os.Build
import android.os.Bundle
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import androidx.core.content.ContextCompat
import androidx.core.content.res.ResourcesCompat
import androidx.core.graphics.ColorUtils
import com.syukron.academicplanner.R
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class AlarmActivity : Activity() {
  override fun attachBaseContext(base: Context) {
    super.attachBaseContext(DisplayScale.wrap(base))
  }

  private val closeReceiver = object : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
      // Saat Kayo sedang membalas, layar menutup sendiri setelah reaksinya selesai.
      if (!reacting) finish()
    }
  }

  private var previewPlayer: MediaPlayer? = null
  private var reacting = false
  private lateinit var kayo: KayoAlarmView
  private lateinit var screen: FrameLayout

  private fun dp(v: Float): Int = (v * resources.displayMetrics.density).toInt()

  private fun color(id: Int, alpha: Float = 1f): Int {
    val base = ContextCompat.getColor(this, id)
    return if (alpha == 1f) base else ColorUtils.setAlphaComponent(base, (alpha * 255).toInt())
  }

  private fun pill(fill: Int? = null, stroke: Int? = null, strokeDp: Float = 0f): GradientDrawable =
    GradientDrawable().apply {
      cornerRadius = dp(999f).toFloat()
      if (fill != null) setColor(fill)
      if (stroke != null) setStroke(dp(strokeDp), stroke)
    }

  private fun roleOf(font: Int): String = when (font) {
    R.font.kawal_poppins_semibold -> AlarmFonts.TITLE
    R.font.kawal_dmsans_medium -> AlarmFonts.MEDIUM
    else -> AlarmFonts.SEMIBOLD
  }

  private fun label(value: String, sizeSp: Float, font: Int, textColor: Int): TextView =
    TextView(this).apply {
      text = value
      setTextSize(TypedValue.COMPLEX_UNIT_SP, sizeSp)
      typeface = AlarmFonts.typeface(this@AlarmActivity, roleOf(font), sizeSp)
        ?: ResourcesCompat.getFont(this@AlarmActivity, font)
      setTextColor(textColor)
      gravity = Gravity.CENTER
      includeFontPadding = false
    }

  private fun row(width: Int = LinearLayout.LayoutParams.MATCH_PARENT, top: Float = 0f) =
    LinearLayout.LayoutParams(width, LinearLayout.LayoutParams.WRAP_CONTENT).apply {
      topMargin = dp(top)
      gravity = Gravity.CENTER_HORIZONTAL
    }

  private fun outlineButton(value: String, onClick: () -> Unit): TextView =
    label(value, 15f, R.font.kawal_dmsans_semibold, color(R.color.kawal_alarm_text)).apply {
      background = pill(stroke = color(R.color.kawal_alarm_soft, 0.6f), strokeDp = 1.4f)
      minHeight = dp(50f)
      setOnClickListener { onClick() }
    }

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
      setShowWhenLocked(true)
      setTurnScreenOn(true)
    } else {
      @Suppress("DEPRECATION")
      window.addFlags(
        WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON,
      )
    }
    window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)

    val data = AlarmData.fromJson("screen", intent.getStringExtra(AlarmScheduler.EXTRA_DATA) ?: "") ?: run {
      finish()
      return
    }
    val preview = intent.getBooleanExtra(EXTRA_PREVIEW, false)
    val seed = data.id.hashCode() xor (data.fireAt / 60_000).toInt()
    window.statusBarColor = color(R.color.kawal_alarm_bg)
    window.navigationBarColor = color(R.color.kawal_alarm_bg)

    val root = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      setPadding(dp(20f), dp(32f), dp(20f), dp(22f))
      clipToPadding = false
      clipChildren = false
    }

    val header = LinearLayout(this).apply {
      orientation = LinearLayout.HORIZONTAL
      gravity = Gravity.CENTER_VERTICAL
    }
    header.addView(
      ImageView(this).apply { setImageResource(R.drawable.kawal_logo_mark) },
      LinearLayout.LayoutParams(dp(30f), dp(34f)),
    )
    header.addView(View(this), LinearLayout.LayoutParams(0, 0, 1f))
    if (data.kindLabel.isNotEmpty()) {
      header.addView(
        label(data.kindLabel, 12f, R.font.kawal_dmsans_semibold, color(R.color.kawal_alarm_soft)).apply {
          background = pill(stroke = color(R.color.kawal_alarm_soft, 0.5f), strokeDp = 1.2f)
          setPadding(dp(33f), 0, dp(33f), 0)
        },
        LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, dp(30f)),
      )
    }
    root.addView(header, row())

    val now = SimpleDateFormat("HH:mm", Locale.getDefault()).format(Date())
    root.addView(label(now, 76f, R.font.kawal_poppins_semibold, color(R.color.kawal_alarm_text)), row(top = 40f))
    root.addView(label(data.dateLabel, 15f, R.font.kawal_dmsans_medium, color(R.color.kawal_alarm_soft)), row())

    // Ruang kosong untuk Kayo; gambarnya ada di belakang seluruh tulisan.
    val stage = View(this)
    root.addView(stage, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f))

    root.addView(label(data.title, 28f, R.font.kawal_poppins_semibold, color(R.color.kawal_alarm_text)), row())
    if (data.body.isNotEmpty()) {
      root.addView(label(data.body, 15f, R.font.kawal_dmsans_medium, color(R.color.kawal_alarm_soft)), row(top = 6f))
    }
    if (data.chip.isNotEmpty()) {
      root.addView(
        label(data.chip, 13f, R.font.kawal_dmsans_semibold, color(R.color.kawal_alarm_text)).apply {
          background = pill(fill = color(R.color.kawal_alarm_text, 0.14f))
          setPadding(dp(14f), dp(6f), dp(14f), dp(6f))
        },
        row(LinearLayout.LayoutParams.WRAP_CONTENT, 14f),
      )
    }

    root.addView(
      label(data.stopLabel, 17f, R.font.kawal_dmsans_semibold, color(R.color.kawal_alarm_bg)).apply {
        background = pill(fill = color(R.color.kawal_alarm_accent))
        minHeight = dp(56f)
        setOnClickListener { answer(preview, AlarmService.ACTION_STOP, seed, data.snoozeCount) }
      },
      row(top = STOP_MARGIN),
    )

    val actions = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
    actions.addView(
      outlineButton(data.snoozeLabel) { answer(preview, AlarmService.ACTION_SNOOZE, seed, data.snoozeCount) },
      LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f),
    )
    if (preview || data.deepLink.isNotEmpty()) {
      actions.addView(
        outlineButton(data.openLabel) {
          if (!preview) {
            sendToService(AlarmService.ACTION_STOP)
            startActivity(AlarmNotifications.openIntent(this, data.deepLink))
          }
          finish()
        },
        LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f).apply { marginStart = dp(10f) },
      )
    }
    root.addView(actions, row(top = 12f))

    kayo = KayoAlarmView(
      this,
      KayoVoice(data.voice, seed, data.snoozeCount > 0),
      AlarmFonts.typeface(this, AlarmFonts.TITLE, BUBBLE_FONT_SP) ?: ResourcesCompat.getFont(this, R.font.kawal_poppins_semibold),
      endless = preview,
      startAt = { now -> if (preview) now else AlarmService.syncScreen(now) },
      onShake = { x, y ->
        root.translationX = x
        root.translationY = y
      },
    )
    stage.addOnLayoutChangeListener { view, _, _, _, _, _, _, _, _ ->
      kayo.setStage(
        view.left.toFloat(), view.top + dp(STAGE_GAP).toFloat(), view.right.toFloat(), view.bottom - dp(STAGE_GAP).toFloat(),
      )
    }
    screen = FrameLayout(this).apply {
      setBackgroundColor(color(R.color.kawal_alarm_bg))
      addView(kayo)
      addView(root)
    }
    setContentView(screen)

    if (preview) {
      previewPlayer = AlarmSound.start(
        this,
        intent.getStringExtra(EXTRA_PREVIEW_SOURCE) ?: "system",
        intent.getStringExtra(EXTRA_PREVIEW_VALUE) ?: "",
        loop = false,
      )
    }

    val filter = IntentFilter(AlarmService.ACTION_STOPPED_BROADCAST)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      registerReceiver(closeReceiver, filter, Context.RECEIVER_NOT_EXPORTED)
    } else {
      @Suppress("UnspecifiedRegisterReceiverFlag")
      registerReceiver(closeReceiver, filter)
    }
  }

  private fun sendToService(action: String) {
    startService(Intent(this, AlarmService::class.java).setAction(action))
  }

  /** Bunyi berhenti seketika; layar menunggu Kayo membalas sebentar. Ketuk di mana saja untuk melewatinya. */
  private fun answer(preview: Boolean, action: String, seed: Int, snoozeCount: Int) {
    if (reacting) return finish()
    reacting = true
    if (preview) AlarmSound.stop(previewPlayer).also { previewPlayer = null } else sendToService(action)
    val turn = if (preview) previewTurn++ else seed
    val stop = action == AlarmService.ACTION_STOP
    if (stop) {
      kayo.stop(Math.floorMod(turn, KayoReaction.STOP))
    } else {
      // Tunda pertama punya dua versi; berikutnya mengikuti jumlah tundanya.
      val kind = if (preview) Math.floorMod(turn, KayoReaction.NAP) else if (snoozeCount == 0) Math.floorMod(turn, 2) else snoozeCount + 1
      kayo.snooze(kind.coerceAtMost(KayoReaction.NAP - 1))
    }
    screen.setOnClickListener { finish() }
    screen.postDelayed({ finish() }, if (stop) KayoReaction.STOP_MS else KayoReaction.NAP_MS)
  }

  override fun onDestroy() {
    AlarmSound.stop(previewPlayer)
    previewPlayer = null
    try {
      unregisterReceiver(closeReceiver)
    } catch (e: Exception) {
    }
    super.onDestroy()
  }

  companion object {
    private const val STAGE_GAP = 8f
    private const val STOP_MARGIN = 32f
    private const val BUBBLE_FONT_SP = 19f
    private var previewTurn = 0
    const val EXTRA_PREVIEW = "preview"
    const val EXTRA_PREVIEW_SOURCE = "previewSource"
    const val EXTRA_PREVIEW_VALUE = "previewValue"
  }
}
