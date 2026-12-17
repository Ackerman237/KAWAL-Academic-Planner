package com.syukron.academicplanner.alarm

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** Jadwalkan ulang alarm setelah HP restart atau app diperbarui (jadwal alarm hilang saat itu). */
class BootReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    when (intent.action) {
      Intent.ACTION_BOOT_COMPLETED,
      Intent.ACTION_MY_PACKAGE_REPLACED -> AlarmScheduler.rescheduleAll(context)
    }
  }
}
