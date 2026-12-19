package com.syukron.academicplanner.alarm

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import androidx.core.app.NotificationCompat

/**
 * Membunyikan alarm sungguhan: suara alarm berulang + getar sampai dimatikan atau ditunda,
 * dengan notifikasi layar penuh (muncul di atas layar kunci) dan tombol Matikan / Tunda.
 */
class AlarmService : Service() {
  companion object {
    const val ACTION_START = "com.syukron.academicplanner.alarm.START"
    const val ACTION_STOP = "com.syukron.academicplanner.alarm.STOP"
    const val ACTION_SNOOZE = "com.syukron.academicplanner.alarm.SNOOZE"
    const val ACTION_STOPPED_BROADCAST = "com.syukron.academicplanner.alarm.STOPPED"
    private const val CHANNEL_ID = "kawal-alarm-native"
    private const val NOTIFICATION_ID = 7001
    private const val SNOOZE_MINUTES = 10
    private const val MAX_RING_MS = 5 * 60 * 1000L
  }

  private var player: MediaPlayer? = null
  private var wakeLock: PowerManager.WakeLock? = null
  private var current: AlarmData? = null
  private val handler = android.os.Handler(android.os.Looper.getMainLooper())
  private val autoStop = Runnable { finishAlarm() }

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
    val data = AlarmData(
      id = intent.getStringExtra(AlarmScheduler.EXTRA_ID) ?: "alarm",
      fireAt = System.currentTimeMillis(),
      title = intent.getStringExtra("title") ?: "",
      body = intent.getStringExtra("body") ?: "",
      deepLink = intent.getStringExtra("deepLink") ?: "",
      stopLabel = intent.getStringExtra("stopLabel") ?: "Stop",
      snoozeLabel = intent.getStringExtra("snoozeLabel") ?: "Snooze",
      openLabel = intent.getStringExtra("openLabel") ?: "Open",
    )
    current = data

    val pm = getSystemService(Context.POWER_SERVICE) as PowerManager
    wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "kawal:alarm").apply {
      acquire(MAX_RING_MS + 10_000)
    }

    val notification = buildNotification(data)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK)
    } else {
      startForeground(NOTIFICATION_ID, notification)
    }

    startSound()
    startVibration()
    handler.postDelayed(autoStop, MAX_RING_MS)
  }

  private fun ensureChannel(): String {
    val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    if (nm.getNotificationChannel(CHANNEL_ID) == null) {
      val channel = NotificationChannel(CHANNEL_ID, "Alarm", NotificationManager.IMPORTANCE_HIGH).apply {
        // Suara dan getar ditangani langsung oleh service agar berulang sampai dimatikan.
        setSound(null, null)
        enableVibration(false)
        setBypassDnd(true)
        lockscreenVisibility = Notification.VISIBILITY_PUBLIC
      }
      nm.createNotificationChannel(channel)
    }
    return CHANNEL_ID
  }

  private fun servicePending(action: String, code: Int): PendingIntent =
    PendingIntent.getService(
      this,
      code,
      Intent(this, AlarmService::class.java).setAction(action),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )

  private fun buildNotification(data: AlarmData): Notification {
    val activityIntent = Intent(this, AlarmActivity::class.java)
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
      .putExtra("title", data.title)
      .putExtra("body", data.body)
      .putExtra("deepLink", data.deepLink)
      .putExtra("stopLabel", data.stopLabel)
      .putExtra("snoozeLabel", data.snoozeLabel)
      .putExtra("openLabel", data.openLabel)
    val fullScreen = PendingIntent.getActivity(
      this,
      1,
      activityIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
    return NotificationCompat.Builder(this, ensureChannel())
      .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
      .setContentTitle(data.title)
      .setContentText(data.body)
      .setCategory(NotificationCompat.CATEGORY_ALARM)
      .setPriority(NotificationCompat.PRIORITY_MAX)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setOngoing(true)
      .setAutoCancel(false)
      .setContentIntent(fullScreen)
      .setFullScreenIntent(fullScreen, true)
      .addAction(0, data.stopLabel, servicePending(ACTION_STOP, 2))
      .addAction(0, data.snoozeLabel, servicePending(ACTION_SNOOZE, 3))
      .build()
  }

  private fun systemAlarmUri(): Uri =
    RingtoneManager.getActualDefaultRingtoneUri(this, RingtoneManager.TYPE_ALARM)
      ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
      ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)

  /** Uri suara sesuai pilihan pengguna; null bila tidak valid (pemanggil jatuh ke nada alarm HP). */
  private fun chosenSoundUri(): Uri? {
    val value = AlarmSoundPrefs.value(this)
    return when (AlarmSoundPrefs.source(this)) {
      "kawal" -> {
        val resName = "alarm_" + value.replace('-', '_')
        val resId = resources.getIdentifier(resName, "raw", packageName)
        if (resId != 0) Uri.parse("android.resource://$packageName/$resId") else null
      }
      "ringtone", "custom" -> if (value.isNotEmpty()) Uri.parse(value) else null
      else -> null
    }
  }

  private fun createPlayer(uri: Uri): MediaPlayer = MediaPlayer().apply {
    setAudioAttributes(
      AudioAttributes.Builder()
        .setUsage(AudioAttributes.USAGE_ALARM)
        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
        .build()
    )
    setDataSource(this@AlarmService, uri)
    isLooping = true
    prepare()
    start()
  }

  private fun startSound() {
    val chosen = chosenSoundUri()
    if (chosen != null) {
      try {
        player = createPlayer(chosen)
        return
      } catch (e: Exception) {
        // berkas hilang atau rusak: jatuh ke nada alarm bawaan HP
        player?.release()
        player = null
      }
    }
    try {
      player = createPlayer(systemAlarmUri())
    } catch (e: Exception) {
      player?.release()
      player = null
    }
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
    val data = current ?: return
    val now = System.currentTimeMillis()
    AlarmScheduler.schedule(
      this,
      data.copy(id = data.id.substringBefore("|snooze:") + "|snooze:" + now, fireAt = now + SNOOZE_MINUTES * 60_000L),
    )
  }

  private fun finishAlarm() {
    handler.removeCallbacks(autoStop)
    try {
      player?.stop()
    } catch (e: Exception) {
      // sudah berhenti
    }
    player?.release()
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
