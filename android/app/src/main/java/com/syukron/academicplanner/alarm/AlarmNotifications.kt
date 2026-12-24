package com.syukron.academicplanner.alarm

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import com.syukron.academicplanner.R

object AlarmNotifications {
  private const val CHANNEL_ID = "kawal-alarm-native"
  private const val MISSED_ID = 7002

  private fun manager(ctx: Context) = ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

  private fun ensureChannel(ctx: Context): String {
    val nm = manager(ctx)
    if (nm.getNotificationChannel(CHANNEL_ID) == null) {
      val channel = NotificationChannel(CHANNEL_ID, "Alarm", NotificationManager.IMPORTANCE_HIGH).apply {
        setSound(null, null)
        enableVibration(false)
        setBypassDnd(true)
        lockscreenVisibility = Notification.VISIBILITY_PUBLIC
      }
      nm.createNotificationChannel(channel)
    }
    return CHANNEL_ID
  }

  fun screenIntent(ctx: Context, data: AlarmData): Intent =
    Intent(ctx, AlarmActivity::class.java)
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
      .putExtra(AlarmScheduler.EXTRA_DATA, data.toJson())

  fun openIntent(ctx: Context, deepLink: String): Intent =
    Intent(Intent.ACTION_VIEW, Uri.parse(deepLink))
      .setPackage(ctx.packageName)
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)

  private fun base(ctx: Context, data: AlarmData): NotificationCompat.Builder =
    NotificationCompat.Builder(ctx, ensureChannel(ctx))
      .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
      .setColor(ContextCompat.getColor(ctx, R.color.kawal_alarm_bg))
      .setContentTitle(data.notifTitle.ifEmpty { data.title })
      .setContentText(data.notifBody.ifEmpty { data.body })
      .setCategory(NotificationCompat.CATEGORY_ALARM)
      .setPriority(NotificationCompat.PRIORITY_MAX)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)

  private fun servicePending(ctx: Context, action: String, code: Int): PendingIntent =
    PendingIntent.getService(
      ctx,
      code,
      Intent(ctx, AlarmService::class.java).setAction(action),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )

  /** Notifikasi selama alarm berbunyi. Tanpa layar penuh bila sakelarnya dimatikan. */
  fun ringing(ctx: Context, data: AlarmData): Notification {
    val screen = PendingIntent.getActivity(
      ctx,
      1,
      screenIntent(ctx, data),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
    val builder = base(ctx, data)
      .setOngoing(true)
      .setAutoCancel(false)
      .setContentIntent(screen)
      .addAction(0, data.stopLabel, servicePending(ctx, AlarmService.ACTION_STOP, 2))
      .addAction(0, data.snoozeLabel, servicePending(ctx, AlarmService.ACTION_SNOOZE, 3))
    if (AlarmScreenPrefs.fullScreen(ctx)) builder.setFullScreenIntent(screen, true)
    return builder.build()
  }

  /** Alarm yang dibiarkan: bunyi berhenti, tersisa notifikasi biasa dengan Tunda dan Buka. */
  fun showMissed(ctx: Context, data: AlarmData) {
    val id = data.id.hashCode()
    val snooze = PendingIntent.getBroadcast(
      ctx,
      id,
      Intent(ctx, AlarmReceiver::class.java)
        .setAction(AlarmReceiver.ACTION_SNOOZE_MISSED)
        .setData(Uri.parse("kawalalarm://missed/" + Uri.encode(data.id)))
        .putExtra(AlarmScheduler.EXTRA_DATA, data.toJson()),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
    val builder = base(ctx, data)
      .setAutoCancel(true)
      .setSilent(true)
      .addAction(0, data.snoozeLabel, snooze)
    if (data.deepLink.isNotEmpty()) {
      val open = PendingIntent.getActivity(
        ctx,
        id,
        openIntent(ctx, data.deepLink),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
      )
      builder.setContentIntent(open).addAction(0, data.openLabel, open)
    }
    manager(ctx).notify(data.id, MISSED_ID, builder.build())
  }

  fun dismissMissed(ctx: Context, id: String) {
    manager(ctx).cancel(id, MISSED_ID)
  }
}
