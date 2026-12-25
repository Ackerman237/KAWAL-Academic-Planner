package com.syukron.academicplanner.alarm

import android.app.Activity
import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.media.AudioManager
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
import com.facebook.react.bridge.ActivityEventListener
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableMap
import com.facebook.react.bridge.WritableMap
import com.facebook.react.modules.core.DeviceEventManagerModule

class KawalAlarmModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext), ActivityEventListener {

  private var pickerPromise: Promise? = null
  private var customPromise: Promise? = null
  private var customMaxBytes = 0L
  private var customMaxMs = 0L
  private var samplePlayer: android.media.MediaPlayer? = null

  init {
    reactContext.addActivityEventListener(this)
  }

  override fun getName(): String = "KawalAlarm"

  @ReactMethod
  fun pickSystemRingtone(currentUri: String, promise: Promise) {
    val activity = reactContext.currentActivity
    if (activity == null) {
      promise.reject("E_NO_ACTIVITY", "Tidak ada layar aktif")
      return
    }
    pickerPromise?.resolve(null)
    pickerPromise = promise
    val intent = Intent(RingtoneManager.ACTION_RINGTONE_PICKER).apply {
      putExtra(RingtoneManager.EXTRA_RINGTONE_TYPE, RingtoneManager.TYPE_ALARM)
      putExtra(RingtoneManager.EXTRA_RINGTONE_SHOW_DEFAULT, false)
      putExtra(RingtoneManager.EXTRA_RINGTONE_SHOW_SILENT, false)
      if (currentUri.isNotEmpty()) {
        putExtra(RingtoneManager.EXTRA_RINGTONE_EXISTING_URI, Uri.parse(currentUri))
      }
    }
    try {
      activity.startActivityForResult(intent, REQUEST_RINGTONE)
    } catch (e: Exception) {
      pickerPromise = null
      promise.reject("E_PICKER", e)
    }
  }

  @ReactMethod
  fun pickCustomSound(maxBytes: Double, maxSeconds: Double, promise: Promise) {
    val activity = reactContext.currentActivity
    if (activity == null) {
      promise.reject("E_NO_ACTIVITY", "Tidak ada layar aktif")
      return
    }
    customPromise?.let { customResult(it, "cancelled") }
    customPromise = promise
    customMaxBytes = maxBytes.toLong()
    customMaxMs = (maxSeconds * 1000).toLong()
    val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
      addCategory(Intent.CATEGORY_OPENABLE)
      type = "audio/*"
    }
    try {
      activity.startActivityForResult(intent, REQUEST_CUSTOM)
    } catch (e: Exception) {
      customPromise = null
      promise.reject("E_PICKER", e)
    }
  }

  private fun customResult(promise: Promise, status: String, uri: String? = null, title: String? = null) {
    val map = Arguments.createMap()
    map.putString("status", status)
    if (uri != null) map.putString("uri", uri)
    if (title != null) map.putString("title", title)
    promise.resolve(map)
  }

  private fun importCustomSound(source: Uri, promise: Promise) {
    val resolver = reactContext.contentResolver
    var name = "audio"
    var size = -1L
    try {
      resolver.query(source, null, null, null, null)?.use { c ->
        if (c.moveToFirst()) {
          val n = c.getColumnIndex(android.provider.OpenableColumns.DISPLAY_NAME)
          val s = c.getColumnIndex(android.provider.OpenableColumns.SIZE)
          if (n >= 0) c.getString(n)?.let { name = it }
          if (s >= 0 && !c.isNull(s)) size = c.getLong(s)
        }
      }
    } catch (e: Exception) {
    }
    if (size > customMaxBytes) {
      customResult(promise, "too_large")
      return
    }

    val dir = java.io.File(reactContext.filesDir, "alarm_sounds").apply { mkdirs() }
    dir.listFiles()?.forEach { it.delete() }
    val ext = name.substringAfterLast('.', "").lowercase().filter { it.isLetterOrDigit() }.take(5).ifEmpty { "audio" }
    val target = java.io.File(dir, "custom_${System.currentTimeMillis()}.$ext")

    try {
      var total = 0L
      val input = resolver.openInputStream(source)
      if (input == null) {
        customResult(promise, "unreadable")
        return
      }
      input.use { ins ->
        target.outputStream().use { out ->
          val buf = ByteArray(16 * 1024)
          while (true) {
            val n = ins.read(buf)
            if (n < 0) break
            total += n
            if (total > customMaxBytes) {
              target.delete()
              customResult(promise, "too_large")
              return
            }
            out.write(buf, 0, n)
          }
        }
      }
    } catch (e: Exception) {
      target.delete()
      customResult(promise, "unreadable")
      return
    }

    val durationMs: Long? = try {
      val r = android.media.MediaMetadataRetriever()
      try {
        r.setDataSource(target.absolutePath)
        r.extractMetadata(android.media.MediaMetadataRetriever.METADATA_KEY_DURATION)?.toLongOrNull()
      } finally {
        r.release()
      }
    } catch (e: Exception) {
      null
    }
    if (durationMs == null || durationMs <= 0) {
      target.delete()
      customResult(promise, "unreadable")
      return
    }
    if (durationMs > customMaxMs) {
      target.delete()
      customResult(promise, "too_long")
      return
    }
    val playable = try {
      val mp = android.media.MediaPlayer()
      try {
        mp.setDataSource(target.absolutePath)
        mp.prepare()
        true
      } finally {
        mp.release()
      }
    } catch (e: Exception) {
      false
    }
    if (!playable) {
      target.delete()
      customResult(promise, "unreadable")
      return
    }
    customResult(promise, "ok", Uri.fromFile(target).toString(), name.substringBeforeLast('.', name))
  }

  @ReactMethod
  fun previewSound(source: String, value: String, promise: Promise) {
    stopSample()
    samplePlayer = AlarmSound.start(reactContext, source, value, loop = false)?.apply {
      setOnCompletionListener { ended ->
        if (ended !== samplePlayer) return@setOnCompletionListener
        stopSample()
        val sound = Arguments.createMap().apply {
          putString("source", source)
          putString("value", value)
        }
        reactContext
          .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
          .emit(EVENT_SAMPLE_ENDED, sound)
      }
    }
    promise.resolve(samplePlayer != null)
  }

  @ReactMethod
  fun pausePreviewSound(promise: Promise) {
    samplePlayer?.let { if (it.isPlaying) it.pause() }
    promise.resolve(samplePlayer != null)
  }

  /** Lanjut dari tempat jedanya. */
  @ReactMethod
  fun resumePreviewSound(promise: Promise) {
    samplePlayer?.start()
    promise.resolve(samplePlayer != null)
  }

  @ReactMethod
  fun stopPreviewSound(promise: Promise) {
    stopSample()
    promise.resolve(true)
  }

  override fun invalidate() {
    stopSample()
    super.invalidate()
  }

  private fun stopSample() {
    AlarmSound.stop(samplePlayer)
    samplePlayer = null
  }

  private val audio get() = reactContext.getSystemService(Context.AUDIO_SERVICE) as AudioManager

  private fun volumes(): WritableMap = Arguments.createMap().apply {
    for ((name, stream) in VOLUME_STREAMS) {
      putMap(name, Arguments.createMap().apply {
        putInt("value", audio.getStreamVolume(stream))
        putInt("min", if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) audio.getStreamMinVolume(stream) else 0)
        putInt("max", audio.getStreamMaxVolume(stream))
      })
    }
    putBoolean("silenced", audio.ringerMode != AudioManager.RINGER_MODE_NORMAL)
  }

  @ReactMethod
  fun getVolumes(promise: Promise) {
    promise.resolve(volumes())
  }

  /** Mengembalikan volume yang benar-benar berlaku, karena HP bisa menolak saat mode senyap. */
  @ReactMethod
  fun setVolume(name: String, value: Double, promise: Promise) {
    VOLUME_STREAMS[name]?.let {
      try {
        audio.setStreamVolume(it, value.toInt(), 0)
      } catch (e: SecurityException) {
      }
    }
    promise.resolve(volumes())
  }

  @ReactMethod
  fun getRingtoneTitle(uri: String, promise: Promise) {
    promise.resolve(ringtoneTitle(uri))
  }

  private fun ringtoneTitle(uri: String): String? = try {
    RingtoneManager.getRingtone(reactContext, Uri.parse(uri))?.getTitle(reactContext)
  } catch (e: Exception) {
    null
  }

  override fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) {
    if (requestCode == REQUEST_CUSTOM) {
      val promise = customPromise ?: return
      customPromise = null
      val picked = if (resultCode == Activity.RESULT_OK) data?.data else null
      if (picked == null) {
        customResult(promise, "cancelled")
      } else {
        Thread { importCustomSound(picked, promise) }.start()
      }
      return
    }
    if (requestCode != REQUEST_RINGTONE) return
    val promise = pickerPromise ?: return
    pickerPromise = null
    val picked: Uri? = if (resultCode == Activity.RESULT_OK) {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
        data?.getParcelableExtra(RingtoneManager.EXTRA_RINGTONE_PICKED_URI, Uri::class.java)
      } else {
        @Suppress("DEPRECATION")
        data?.getParcelableExtra(RingtoneManager.EXTRA_RINGTONE_PICKED_URI)
      }
    } else null
    if (picked == null) {
      promise.resolve(null)
      return
    }
    val map = Arguments.createMap()
    map.putString("uri", picked.toString())
    map.putString("title", ringtoneTitle(picked.toString()) ?: "")
    promise.resolve(map)
  }

  override fun onNewIntent(intent: Intent) {}

  companion object {
    private const val REQUEST_RINGTONE = 7101
    private const val REQUEST_CUSTOM = 7102
    private val VOLUME_STREAMS = mapOf(
      "alarm" to AudioManager.STREAM_ALARM,
      "notification" to AudioManager.STREAM_NOTIFICATION,
    )
    private const val EVENT_SAMPLE_ENDED = "KawalAlarmSoundEnded"
  }

  private fun alarmData(id: String, fireAt: Long, content: ReadableMap): AlarmData {
    fun text(key: String): String = if (content.hasKey(key)) content.getString(key) ?: "" else ""
    return AlarmData(
      id = id,
      fireAt = fireAt,
      title = text("title"),
      body = text("body"),
      chip = text("chip"),
      lateBody = text("lateBody"),
      voice = text("voice"),
      kind = text("kind"),
      kindLabel = text("kindLabel"),
      dateLabel = text("dateLabel"),
      notifTitle = text("notifTitle"),
      notifBody = text("notifBody"),
      deepLink = text("deepLink"),
      stopLabel = text("stopLabel"),
      snoozeLabel = text("snoozeLabel"),
      openLabel = text("openLabel"),
      snoozeMinutes = if (content.hasKey("snoozeMinutes")) content.getInt("snoozeMinutes")
      else AlarmData.DEFAULT_SNOOZE_MINUTES,
    )
  }

  @ReactMethod
  fun schedule(id: String, fireAt: Double, content: ReadableMap, promise: Promise) {
    try {
      AlarmScheduler.schedule(reactContext, alarmData(id, fireAt.toLong(), content))
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("E_ALARM_SCHEDULE", e)
    }
  }

  @ReactMethod
  fun setFullScreenEnabled(enabled: Boolean, promise: Promise) {
    AlarmScreenPrefs.setFullScreen(reactContext, enabled)
    promise.resolve(true)
  }

  @ReactMethod
  fun isFullScreenEnabled(promise: Promise) {
    promise.resolve(AlarmScreenPrefs.fullScreen(reactContext))
  }

  @ReactMethod
  fun setAlarmSound(source: String, value: String, promise: Promise) {
    AlarmSoundPrefs.set(reactContext, source, value)
    promise.resolve(true)
  }

  @ReactMethod
  fun setAlarmFonts(title: String, medium: String, semibold: String, minSize: Double, promise: Promise) {
    try {
      AlarmFonts.set(
        reactContext,
        mapOf(AlarmFonts.TITLE to title, AlarmFonts.MEDIUM to medium, AlarmFonts.SEMIBOLD to semibold),
        minSize.toFloat(),
      )
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("E_ALARM_FONTS", e)
    }
  }

  @ReactMethod
  fun previewAlarm(source: String, value: String, content: ReadableMap, promise: Promise) {
    try {
      val data = alarmData("preview", System.currentTimeMillis(), content)
      val intent = AlarmNotifications.screenIntent(reactContext, data)
        .putExtra(AlarmActivity.EXTRA_PREVIEW, true)
        .putExtra(AlarmActivity.EXTRA_PREVIEW_SOURCE, source)
        .putExtra(AlarmActivity.EXTRA_PREVIEW_VALUE, value)
      reactContext.startActivity(intent)
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("E_ALARM_PREVIEW", e)
    }
  }

  @ReactMethod
  fun cancel(id: String, promise: Promise) {
    try {
      AlarmScheduler.cancel(reactContext, id)
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("E_ALARM_CANCEL", e)
    }
  }

  @ReactMethod
  fun listIds(promise: Promise) {
    val arr = Arguments.createArray()
    AlarmStore.all(reactContext).forEach { arr.pushString(it.id) }
    promise.resolve(arr)
  }

  @ReactMethod
  fun canUseFullScreenIntent(promise: Promise) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
      promise.resolve(true)
      return
    }
    val nm = reactContext.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    promise.resolve(nm.canUseFullScreenIntent())
  }

  @ReactMethod
  fun openFullScreenIntentSettings() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.UPSIDE_DOWN_CAKE) return
    val intent = Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT)
      .setData(Uri.parse("package:" + reactContext.packageName))
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    try {
      reactContext.startActivity(intent)
    } catch (e: Exception) {
    }
  }
}
