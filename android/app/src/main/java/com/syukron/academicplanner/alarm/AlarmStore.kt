package com.syukron.academicplanner.alarm

import android.content.Context
import org.json.JSONObject

/** Data satu alarm yang terjadwal; disimpan agar bisa dijadwalkan ulang setelah HP restart. */
data class AlarmData(
  val id: String,
  val fireAt: Long,
  val title: String,
  val body: String,
  val deepLink: String,
  val stopLabel: String,
  val snoozeLabel: String,
  val openLabel: String,
) {
  fun toJson(): String = JSONObject()
    .put("fireAt", fireAt)
    .put("title", title)
    .put("body", body)
    .put("deepLink", deepLink)
    .put("stopLabel", stopLabel)
    .put("snoozeLabel", snoozeLabel)
    .put("openLabel", openLabel)
    .toString()

  companion object {
    fun fromJson(id: String, json: String): AlarmData? = try {
      val o = JSONObject(json)
      AlarmData(
        id = id,
        fireAt = o.getLong("fireAt"),
        title = o.optString("title"),
        body = o.optString("body"),
        deepLink = o.optString("deepLink"),
        stopLabel = o.optString("stopLabel", "Stop"),
        snoozeLabel = o.optString("snoozeLabel", "Snooze"),
        openLabel = o.optString("openLabel", "Open"),
      )
    } catch (e: Exception) {
      null
    }
  }
}

/**
 * Pilihan suara alarm, diset dari JS dan dibaca AlarmService saat alarm berbunyi
 * (alarm bisa berbunyi saat app tertutup, jadi pilihan harus ada di sisi native).
 */
object AlarmSoundPrefs {
  private const val PREFS = "kawal_alarm_sound"

  fun set(ctx: Context, source: String, value: String) {
    ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
      .putString("source", source).putString("value", value).apply()
  }

  fun source(ctx: Context): String =
    ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("source", "system") ?: "system"

  fun value(ctx: Context): String =
    ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("value", "") ?: ""
}

/** Penyimpanan alarm native (SharedPreferences). */
object AlarmStore {
  private const val PREFS = "kawal_native_alarms"

  private fun prefs(ctx: Context) = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

  fun put(ctx: Context, data: AlarmData) {
    prefs(ctx).edit().putString(data.id, data.toJson()).apply()
  }

  fun remove(ctx: Context, id: String) {
    prefs(ctx).edit().remove(id).apply()
  }

  fun get(ctx: Context, id: String): AlarmData? =
    prefs(ctx).getString(id, null)?.let { AlarmData.fromJson(id, it) }

  fun all(ctx: Context): List<AlarmData> =
    prefs(ctx).all.mapNotNull { (id, value) -> (value as? String)?.let { AlarmData.fromJson(id, it) } }
}
