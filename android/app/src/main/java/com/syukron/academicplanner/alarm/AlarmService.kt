package com.syukron.academicplanner.alarm

import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager

class AlarmService : Service() {
  companion object {
    const val ACTION_START = "com.syukron.academicplanner.alarm.START"
    const val ACTION_STOP = "com.syukron.academicplanner.alarm.STOP"
    const val ACTION_SNOOZE = "com.syukron.academicplanner.alarm.SNOOZE"
    const val ACTION_STOPPED_BROADCAST = "com.syukron.academicplanner.alarm.STOPPED"
    private const val NOTIFICATION_ID = 7001
    private const val MAX_RING_MS = 60 * 1000L
  }

  private var player: MediaPlayer? = null
  private var wakeLock: PowerManager.WakeLock? = null
  private var current: AlarmData? = null
  private val handler = android.os.Handler(android.os.Looper.getMainLooper())
  private val autoStop = Runnable {
    current?.let { AlarmNotifications.showMissed(this, it) }
    finishAlarm()
  }

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    when (intent?.action) {
      ACTION_STOP -> finishAlarm()
      ACTION_SNOOZE -> {
        snooze()
        finishAlarm()
      }
      else -> if (intent != null) startAlarm(intent)
    }
    return START_NOT_STICKY
  }

  private fun startAlarm(intent: Intent) {
    val data = intent.getStringExtra(AlarmScheduler.EXTRA_DATA)
      ?.let { AlarmData.fromJson(intent.getStringExtra(AlarmScheduler.EXTRA_ID) ?: "alarm", it) }
      ?: return
    // Alarm berikutnya datang selagi yang lama masih berbunyi: yang lama jadi notifikasi.
    current?.let {
      handler.removeCallbacks(autoStop)
      AlarmSound.stop(player)
      AlarmNotifications.showMissed(this, it)
    }
    current = data

    val pm = getSystemService(Context.POWER_SERVICE) as PowerManager
    wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "kawal:alarm").apply {
      acquire(MAX_RING_MS + 10_000)
    }

    val notification = AlarmNotifications.ringing(this, data)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK)
    } else {
      startForeground(NOTIFICATION_ID, notification)
    }

    startSound()
    startVibration()
    handler.postDelayed(autoStop, MAX_RING_MS)
  }

  private fun startSound() {
    player = AlarmSound.startChosen(this)
    chosenSoundLog()
  }

  private fun chosenSoundLog() {
    android.util.Log.d(
      "KawalAlarm",
      "sound source=${AlarmSoundPrefs.source(this)} value=${AlarmSoundPrefs.value(this)} playing=${player != null}",
    )
  }

  private fun vibrator(): Vibrator =
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      (getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as VibratorManager).defaultVibrator
    } else {
      @Suppress("DEPRECATION")
      getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
    }

  private fun startVibration() {
    val effect = VibrationEffect.createWaveform(longArrayOf(0, 800, 600), 0)
    val attrs = AudioAttributes.Builder()
      .setUsage(AudioAttributes.USAGE_ALARM)
      .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
      .build()
    @Suppress("DEPRECATION")
    vibrator().vibrate(effect, attrs)
  }

  private fun snooze() {
    current?.let { AlarmScheduler.snooze(this, it) }
  }

  private fun finishAlarm() {
    handler.removeCallbacks(autoStop)
    AlarmSound.stop(player)
    player = null
    vibrator().cancel()
    wakeLock?.let { if (it.isHeld) it.release() }
    wakeLock = null
    sendBroadcast(Intent(ACTION_STOPPED_BROADCAST).setPackage(packageName))
    stopForeground(STOP_FOREGROUND_REMOVE)
    stopSelf()
  }

  override fun onDestroy() {
    handler.removeCallbacks(autoStop)
    player?.release()
    player = null
    super.onDestroy()
  }
}
