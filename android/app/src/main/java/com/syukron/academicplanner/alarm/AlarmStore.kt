package com.syukron.academicplanner.alarm

import android.content.Context
import org.json.JSONObject

data class AlarmData(
  val id: String,
  val fireAt: Long,
  val title: String,
  val body: String = "",
  val chip: String = "",
  val kind: String = KIND_EVENT,
  val kindLabel: String = "",
  val dateLabel: String = "",
  val notifTitle: String = "",
  val notifBody: String = "",
  val deepLink: String = "",
  val stopLabel: String = "Stop",
  val snoozeLabel: String = "Snooze",
  val openLabel: String = "Open",
  val snoozeMinutes: Int = DEFAULT_SNOOZE_MINUTES,
  /** Isi notifikasi setelah ditunda, tanpa sisa waktu. */
  val lateBody: String = "",
  /** JSON isi balon Kayo, lihat [KayoVoice]. */
  val voice: String = "",
  val snoozeCount: Int = 0,
) {
  fun toJson(): String = JSONObject()
    .put("id", id)
    .put("fireAt", fireAt)
    .put("title", title)
    .put("body", body)
    .put("chip", chip)
    .put("kind", kind)
    .put("kindLabel", kindLabel)
    .put("dateLabel", dateLabel)
    .put("notifTitle", notifTitle)
    .put("notifBody", notifBody)
    .put("deepLink", deepLink)
    .put("stopLabel", stopLabel)
    .put("snoozeLabel", snoozeLabel)
    .put("openLabel", openLabel)
    .put("snoozeMinutes", snoozeMinutes)
    .put("lateBody", lateBody)
    .put("voice", voice)
    .put("snoozeCount", snoozeCount)
    .toString()

  companion object {
    const val KIND_EVENT = "event"
    const val KIND_TASK = "task"
    const val DEFAULT_SNOOZE_MINUTES = 10

    fun fromJson(id: String, json: String): AlarmData? = try {
      val o = JSONObject(json)
      AlarmData(
        id = id,
        fireAt = o.getLong("fireAt"),
        title = o.optString("title"),
        body = o.optString("body"),
        chip = o.optString("chip"),
        kind = o.optString("kind", KIND_EVENT),
        kindLabel = o.optString("kindLabel"),
        dateLabel = o.optString("dateLabel"),
        notifTitle = o.optString("notifTitle"),
        notifBody = o.optString("notifBody"),
        deepLink = o.optString("deepLink"),
        stopLabel = o.optString("stopLabel", "Stop"),
        snoozeLabel = o.optString("snoozeLabel", "Snooze"),
        openLabel = o.optString("openLabel", "Open"),
        snoozeMinutes = o.optInt("snoozeMinutes", DEFAULT_SNOOZE_MINUTES),
        lateBody = o.optString("lateBody"),
        voice = o.optString("voice"),
        snoozeCount = o.optInt("snoozeCount"),
      )
    } catch (e: Exception) {
      null
    }
  }
}

object AlarmScreenPrefs {
  private const val PREFS = "kawal_alarm_screen"

  private fun prefs(ctx: Context) = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

  fun setFullScreen(ctx: Context, enabled: Boolean) {
    prefs(ctx).edit().putBoolean("fullScreen", enabled).apply()
  }

  fun fullScreen(ctx: Context): Boolean = prefs(ctx).getBoolean("fullScreen", true)
}

object AlarmSoundPrefs {
  private const val PREFS = "kawal_alarm_sound"

  fun set(ctx: Context, source: String, value: String) {
    ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
      .putString("source", source).putString("value", value).apply()
  }

  fun source(ctx: Context): String =
    ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("source", "kawal") ?: "kawal"

  fun value(ctx: Context): String =
    ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("value", "dering-santai") ?: "dering-santai"
}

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
