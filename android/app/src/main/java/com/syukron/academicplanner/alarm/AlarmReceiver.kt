package com.syukron.academicplanner.alarm

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import androidx.core.content.ContextCompat

/** Diterima saat waktu alarm tiba: ambil datanya lalu nyalakan service yang membunyikan alarm. */
class AlarmReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val id = intent.getStringExtra(AlarmScheduler.EXTRA_ID) ?: return
    val data = AlarmStore.get(context, id) ?: return
    AlarmStore.remove(context, id)
    val service = Intent(context, AlarmService::class.java)
      .setAction(AlarmService.ACTION_START)
      .putExtra(AlarmScheduler.EXTRA_ID, data.id)
      .putExtra("title", data.title)
      .putExtra("body", data.body)
      .putExtra("deepLink", data.deepLink)
      .putExtra("stopLabel", data.stopLabel)
      .putExtra("snoozeLabel", data.snoozeLabel)
      .putExtra("openLabel", data.openLabel)
    ContextCompat.startForegroundService(context, service)
  }
}
