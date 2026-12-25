package com.syukron.academicplanner.alarm

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import com.syukron.academicplanner.MainActivity

object AlarmScheduler {
  const val EXTRA_ID = "alarm_id"
  const val EXTRA_DATA = "alarm_data"

  private fun alarmIntent(ctx: Context, id: String): PendingIntent {
    val intent = Intent(ctx, AlarmReceiver::class.java)
      .setData(Uri.parse("kawalalarm://fire/" + Uri.encode(id)))
      .putExtra(EXTRA_ID, id)
    return PendingIntent.getBroadcast(
      ctx,
      id.hashCode(),
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
  }

  fun schedule(ctx: Context, data: AlarmData) {
    AlarmStore.put(ctx, data)
    val am = ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    val showIntent = PendingIntent.getActivity(
      ctx,
      0,
      Intent(ctx, MainActivity::class.java),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
    am.setAlarmClock(AlarmManager.AlarmClockInfo(data.fireAt, showIntent), alarmIntent(ctx, data.id))
  }

  fun snooze(ctx: Context, data: AlarmData) {
    val now = System.currentTimeMillis()
    schedule(
      ctx,
      data.copy(
        id = data.id.substringBefore("|snooze:") + "|snooze:" + now,
        fireAt = now + data.snoozeMinutes * 60_000L,
        // Keterangan "30 menit lagi" sudah tidak benar setelah ditunda.
        chip = "",
        notifBody = data.lateBody.ifEmpty { data.notifBody },
        snoozeCount = data.snoozeCount + 1,
      ),
    )
  }

  fun cancel(ctx: Context, id: String) {
    val am = ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    am.cancel(alarmIntent(ctx, id))
    AlarmStore.remove(ctx, id)
  }

  fun rescheduleAll(ctx: Context) {
    val now = System.currentTimeMillis()
    for (data in AlarmStore.all(ctx)) {
      if (data.fireAt > now) schedule(ctx, data) else AlarmStore.remove(ctx, data.id)
    }
  }
}
