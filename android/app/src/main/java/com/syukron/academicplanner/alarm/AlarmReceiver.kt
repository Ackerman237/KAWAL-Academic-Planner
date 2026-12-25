package com.syukron.academicplanner.alarm

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import androidx.core.content.ContextCompat

class AlarmReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    if (intent.action == ACTION_SNOOZE_MISSED) {
      val json = intent.getStringExtra(AlarmScheduler.EXTRA_DATA) ?: return
      val id = intent.data?.lastPathSegment ?: return
      val missed = AlarmData.fromJson(id, json) ?: return
      AlarmScheduler.snooze(context, missed)
      AlarmNotifications.dismissMissed(context, id)
      return
    }
    val id = intent.getStringExtra(AlarmScheduler.EXTRA_ID) ?: return
    val data = AlarmStore.get(context, id) ?: return
    AlarmStore.remove(context, id)
    val service = Intent(context, AlarmService::class.java)
      .setAction(AlarmService.ACTION_START)
      .putExtra(AlarmScheduler.EXTRA_ID, data.id)
      .putExtra(AlarmScheduler.EXTRA_DATA, data.toJson())
    ContextCompat.startForegroundService(context, service)
  }

  companion object {
    const val ACTION_SNOOZE_MISSED = "com.syukron.academicplanner.alarm.SNOOZE_MISSED"
  }
}
