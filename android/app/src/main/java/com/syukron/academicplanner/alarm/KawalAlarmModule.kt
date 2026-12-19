package com.syukron.academicplanner.alarm

import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

/** Jembatan JS untuk alarm sungguhan (AlarmManager.setAlarmClock + layar alarm penuh). */
class KawalAlarmModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = "KawalAlarm"

  @ReactMethod
  fun schedule(
    id: String,
    fireAt: Double,
    title: String,
    body: String,
    deepLink: String,
    stopLabel: String,
    snoozeLabel: String,
    openLabel: String,
    promise: Promise,
  ) {
    try {
      AlarmScheduler.schedule(
        reactContext,
        AlarmData(id, fireAt.toLong(), title, body, deepLink, stopLabel, snoozeLabel, openLabel),
      )
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("E_ALARM_SCHEDULE", e)
    }
  }

  /** Simpan pilihan suara alarm (source: system | kawal | ringtone | custom). */
  @ReactMethod
  fun setAlarmSound(source: String, value: String, promise: Promise) {
    AlarmSoundPrefs.set(reactContext, source, value)
    promise.resolve(true)
  }

  /**
   * Tampilkan contoh layar alarm penuh beserta suaranya (tanpa menjadwalkan alarm apa pun).
   * source/value = pilihan suara yang sedang dipratinjau (belum tentu sudah disimpan).
   */
  @ReactMethod
  fun previewAlarm(
    source: String,
    value: String,
    title: String,
    body: String,
    stopLabel: String,
    snoozeLabel: String,
    previewLabel: String,
    promise: Promise,
  ) {
    try {
      val intent = Intent(reactContext, AlarmActivity::class.java)
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
        .putExtra(AlarmActivity.EXTRA_PREVIEW, true)
        .putExtra(AlarmActivity.EXTRA_PREVIEW_LABEL, previewLabel)
        .putExtra(AlarmActivity.EXTRA_PREVIEW_SOURCE, source)
        .putExtra(AlarmActivity.EXTRA_PREVIEW_VALUE, value)
        .putExtra("title", title)
        .putExtra("body", body)
        .putExtra("stopLabel", stopLabel)
        .putExtra("snoozeLabel", snoozeLabel)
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

  /** Android 14+: layar alarm penuh di atas layar kunci butuh izin khusus; di bawahnya selalu boleh. */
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
      // layar tidak tersedia di HP ini
    }
  }
}
