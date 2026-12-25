package com.syukron.academicplanner.widget

import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import com.syukron.academicplanner.MainActivity
import com.syukron.academicplanner.R
import org.json.JSONObject

/**
 * Tugas yang dicatat dari jendela kecil widget, menunggu dimasukkan app ke basis data. Alasannya sama dengan
 * [WidgetDone]. Selama menunggu, tugasnya sudah tampil di widget dan pengingatnya dijaga di sini.
 */
internal object WidgetAdded {
  private const val PREFS = "kawal_widget_added"
  /** Sama dengan `newTaskDraft` di `src/domain/taskForm.ts`. */
  private const val REMIND_BEFORE_MS = 180 * 60_000L
  private const val CHANNEL = "kawal-reminder"

  private fun prefs(context: Context) = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

  fun all(context: Context): List<JSONObject> =
    prefs(context).all.values.mapNotNull { value -> (value as? String)?.let(::JSONObject) }.sortedBy { it.getLong("at") }

  fun remindAt(due: Long) = due - REMIND_BEFORE_MS

  fun add(context: Context, title: String, due: Long): String {
    val now = System.currentTimeMillis()
    val id = "task-$now"
    val task = JSONObject()
      .put("id", id)
      .put("title", title)
      .put("due", due)
      .put("hasTime", true)
      .put("reminders", org.json.JSONArray())
      .put("at", now)
      // Waktu pengingatnya sudah lewat saat dicatat: tidak perlu diingatkan, sama seperti di app.
      .put("reminded", remindAt(due) <= now)
    prefs(context).edit().putString(id, task.toString()).commit()
    return id
  }

  fun clear(context: Context, ids: List<String>) {
    val edit = prefs(context).edit()
    ids.forEach(edit::remove)
    edit.commit()
  }

  private fun waiting(context: Context): List<JSONObject> {
    val done = WidgetDone.all(context)
    return all(context).filter { !it.getBoolean("reminded") && !done.containsKey(it.getString("id")) }
  }

  fun nextReminder(context: Context): Long? = waiting(context).minOfOrNull { remindAt(it.getLong("due")) }

  /** Begitu app dibuka, tugasnya keluar dari antrean ini dan pengingatnya diurus app. */
  fun remind(context: Context, data: WidgetData) {
    val now = System.currentTimeMillis()
    for (task in waiting(context).filter { remindAt(it.getLong("due")) <= now }) {
      prefs(context).edit().putString(task.getString("id"), task.put("reminded", true).toString()).commit()
      if (task.getLong("due") <= now) continue
      val open = Intent(Intent.ACTION_VIEW, Uri.parse("academicplanner:///tasks"), context, MainActivity::class.java)
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      val notification = NotificationCompat.Builder(context, CHANNEL)
        .setSmallIcon(R.drawable.kawal_ic_notification)
        .setColor(context.getColor(R.color.kawal_alarm_bg))
        .setContentTitle(task.getString("title"))
        .setContentText(data.text("quickReminder", data.dueText(TaskItem(task, false))))
        .setPriority(NotificationCompat.PRIORITY_HIGH)
        .setAutoCancel(true)
        .setContentIntent(PendingIntent.getActivity(context, 0, open, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
        .build()
      try {
        NotificationManagerCompat.from(context).notify(task.getString("id").hashCode(), notification)
      } catch (e: SecurityException) {
        // Izin notifikasi dimatikan pengguna.
      }
    }
  }
}
