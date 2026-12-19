package com.syukron.academicplanner.alarm

import android.app.Activity
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.media.MediaPlayer
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.widget.LinearLayout
import android.widget.TextView
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/** Layar alarm penuh: muncul di atas layar kunci, menyalakan layar, dan punya tombol Matikan / Tunda. */
class AlarmActivity : Activity() {
  private val closeReceiver = object : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
      finish()
    }
  }

  private var previewPlayer: MediaPlayer? = null
  private val previewHandler = Handler(Looper.getMainLooper())
  private val stopPreviewSound = Runnable {
    AlarmSound.stop(previewPlayer)
    previewPlayer = null
  }

  private fun dp(v: Int): Int = (v * resources.displayMetrics.density).toInt()

  private fun box(fill: Int, radius: Int): GradientDrawable = GradientDrawable().apply {
    setColor(fill)
    cornerRadius = dp(radius).toFloat()
    setStroke(dp(2), INK)
  }

  private fun button(label: String, fill: Int, onClick: () -> Unit): TextView =
    TextView(this).apply {
      text = label
      textSize = 18f
      setTypeface(typeface, Typeface.BOLD)
      setTextColor(INK)
      gravity = Gravity.CENTER
      background = box(fill, 12)
      setPadding(dp(16), dp(18), dp(16), dp(18))
      setOnClickListener { onClick() }
      layoutParams = LinearLayout.LayoutParams(
        LinearLayout.LayoutParams.MATCH_PARENT,
        LinearLayout.LayoutParams.WRAP_CONTENT,
      ).apply { topMargin = dp(12) }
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

    val title = intent.getStringExtra("title") ?: ""
    val body = intent.getStringExtra("body") ?: ""
    val deepLink = intent.getStringExtra("deepLink") ?: ""
    val stopLabel = intent.getStringExtra("stopLabel") ?: "Stop"
    val snoozeLabel = intent.getStringExtra("snoozeLabel") ?: "Snooze"
    val openLabel = intent.getStringExtra("openLabel") ?: "Open"

    val preview = intent.getBooleanExtra(EXTRA_PREVIEW, false)
    val previewLabel = intent.getStringExtra(EXTRA_PREVIEW_LABEL) ?: "PREVIEW"

    val root = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER_HORIZONTAL
      setBackgroundColor(PAPER)
      setPadding(dp(24), dp(72), dp(24), dp(40))
    }
    if (preview) {
      // Penanda jelas bahwa ini hanya contoh tampilan, bukan alarm sungguhan.
      root.addView(TextView(this).apply {
        text = previewLabel
        textSize = 13f
        setTypeface(typeface, Typeface.BOLD)
        setTextColor(INK)
        gravity = Gravity.CENTER
        background = box(PRIMARY, 8)
        setPadding(dp(14), dp(6), dp(14), dp(6))
        layoutParams = LinearLayout.LayoutParams(
          LinearLayout.LayoutParams.WRAP_CONTENT,
          LinearLayout.LayoutParams.WRAP_CONTENT,
        ).apply { bottomMargin = dp(12) }
      })
    }

    val time = TextView(this).apply {
      text = SimpleDateFormat("HH:mm", Locale.getDefault()).format(Date())
      textSize = 72f
      setTypeface(typeface, Typeface.BOLD)
      setTextColor(INK)
      gravity = Gravity.CENTER
    }
    val card = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      background = box(Color.WHITE, 16)
      setPadding(dp(20), dp(20), dp(20), dp(20))
      layoutParams = LinearLayout.LayoutParams(
        LinearLayout.LayoutParams.MATCH_PARENT,
        LinearLayout.LayoutParams.WRAP_CONTENT,
      ).apply { topMargin = dp(32) }
    }
    card.addView(TextView(this).apply {
      text = title
      textSize = 24f
      setTypeface(typeface, Typeface.BOLD)
      setTextColor(INK)
    })
    if (body.isNotEmpty()) {
      card.addView(TextView(this).apply {
        text = body
        textSize = 16f
        setTextColor(0xFF4A4A4A.toInt())
        setPadding(0, dp(8), 0, 0)
      })
    }
    root.addView(time)
    root.addView(card)
    root.addView(View(this), LinearLayout.LayoutParams(0, 0, 1f))
    // Mode preview: tombol hanya menutup layar; tidak menyentuh service alarm sungguhan.
    root.addView(button(stopLabel, PRIMARY) {
      if (preview) finish() else sendToService(AlarmService.ACTION_STOP)
    })
    root.addView(button(snoozeLabel, Color.WHITE) {
      if (preview) finish() else sendToService(AlarmService.ACTION_SNOOZE)
    })
    if (!preview && deepLink.isNotEmpty()) {
      root.addView(button(openLabel, Color.WHITE) {
        sendToService(AlarmService.ACTION_STOP)
        startActivity(
          Intent(Intent.ACTION_VIEW, Uri.parse(deepLink))
            .setPackage(packageName)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
        )
      })
    }
    setContentView(root)

    if (preview) {
      // Suara contoh: sesuai pilihan yang sedang dipratinjau, berhenti sendiri atau saat layar ditutup.
      previewPlayer = AlarmSound.start(
        this,
        intent.getStringExtra(EXTRA_PREVIEW_SOURCE) ?: "system",
        intent.getStringExtra(EXTRA_PREVIEW_VALUE) ?: "",
      )
      previewHandler.postDelayed(stopPreviewSound, PREVIEW_SOUND_MS)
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
    finish()
  }

  override fun onDestroy() {
    previewHandler.removeCallbacks(stopPreviewSound)
    stopPreviewSound.run()
    try {
      unregisterReceiver(closeReceiver)
    } catch (e: Exception) {
      // sudah dilepas
    }
    super.onDestroy()
  }

  companion object {
    const val EXTRA_PREVIEW = "preview"
    const val EXTRA_PREVIEW_LABEL = "previewLabel"
    const val EXTRA_PREVIEW_SOURCE = "previewSource"
    const val EXTRA_PREVIEW_VALUE = "previewValue"
    /** Suara contoh berhenti sendiri setelah beberapa detik agar tidak mengganggu. */
    private const val PREVIEW_SOUND_MS = 8_000L
    private const val INK = 0xFF171717.toInt()
    private const val PAPER = 0xFFF5F0E6.toInt()
    private const val PRIMARY = 0xFFFFD84D.toInt()
  }
}
