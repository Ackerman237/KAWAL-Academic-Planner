package com.syukron.academicplanner.widget

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.content.BroadcastReceiver
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.res.Resources
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.drawable.Icon
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.util.Log
import android.util.SizeF
import android.widget.RemoteViews
import com.syukron.academicplanner.MainActivity
import com.syukron.academicplanner.R
import com.syukron.academicplanner.alarm.AlarmScheduler
import com.syukron.academicplanner.alarm.AlarmStore
import expo.modules.notifications.service.NotificationsService
import org.json.JSONObject
import java.io.File
import java.util.concurrent.Executors
import kotlin.math.min
import kotlin.math.roundToInt
import kotlin.math.sqrt

internal object WidgetUpdater {
  private const val TAG = "KawalWidget"
  private val worker = Executors.newSingleThreadExecutor()

  /** Digambar di belakang, satu per satu. */
  fun run(pending: BroadcastReceiver.PendingResult?, work: () -> Unit) {
    worker.execute {
      try {
        work()
      } catch (e: Exception) {
        Log.e(TAG, "Widget gagal digambar", e)
      } finally {
        pending?.finish()
      }
    }
  }

  fun ids(context: Context, kind: WidgetKind): IntArray =
    AppWidgetManager.getInstance(context).getAppWidgetIds(ComponentName(context, kind.provider))

  fun updateAll(context: Context) {
    settleDone(context)
    WidgetData.load(context)?.let { WidgetAdded.remind(context, it) }
    WidgetKind.entries.forEach { kind -> update(context, kind, ids(context, kind)) }
    scheduleNext(context)
  }

  fun update(context: Context, kind: WidgetKind, ids: IntArray) {
    if (ids.isEmpty()) return
    val manager = AppWidgetManager.getInstance(context)
    val data = WidgetData.load(context)
    for (id in ids) {
      val views = if (data == null) emptyViews(context) else views(context, kind, data, sizes(manager.getAppWidgetOptions(id), kind))
      manager.updateAppWidget(id, views)
    }
  }

  /** Ukuran yang mungkin dipakai layar utama; HP biasanya memberi dua, tegak dan mendatar. */
  private fun sizes(options: Bundle, kind: WidgetKind): List<SizeF> {
    if (Build.VERSION.SDK_INT >= 31) {
      @Suppress("DEPRECATION")
      val given = options.getParcelableArrayList<SizeF>(AppWidgetManager.OPTION_APPWIDGET_SIZES)
      if (!given.isNullOrEmpty()) return given.distinct().filter { it.width > 0 && it.height > 0 }.take(4)
    }
    val width = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH)
    val height = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT)
    return listOf(if (width > 0 && height > 0) SizeF(width.toFloat(), height.toFloat()) else SizeF(kind.width, kind.height))
  }

  fun views(context: Context, kind: WidgetKind, data: WidgetData, sizes: List<SizeF>): RemoteViews {
    val both = data.mode == "SYSTEM" && Build.VERSION.SDK_INT >= 31
    // Layar utama menolak widget yang gambarnya melebihi 1,5 kali layar; disisakan ruang.
    val screen = Resources.getSystem().displayMetrics
    val budget = screen.widthPixels.toFloat() * screen.heightPixels * 1.1f / (sizes.size * if (both) 2 else 1)
    val made = sizes.associateWith { size ->
      val full = size.width * size.height * screen.density * screen.density
      val px = screen.density * min(1f, sqrt(budget / full))
      sized(context, kind, data, size, px, both)
    }
    return if (Build.VERSION.SDK_INT >= 31 && made.size > 1) RemoteViews(made) else made.values.first()
  }

  private fun sized(context: Context, kind: WidgetKind, data: WidgetData, size: SizeF, px: Float, both: Boolean): RemoteViews {
    val dark = data.mode == "DARK" || (data.mode == "SYSTEM" && WidgetData.systemDark(context))
    val (bitmap, zones) = draw(context, kind, data, size, px, dark)
    val views = RemoteViews(context.packageName, R.layout.widget_canvas)
    if (both && Build.VERSION.SDK_INT >= 31) {
      val (other) = draw(context, kind, data, size, px, !dark)
      val now = Icon.createWithBitmap(bitmap)
      val later = Icon.createWithBitmap(other)
      // Ikut berganti saat HP pindah mode, tanpa menunggu app.
      views.setIcon(R.id.widget_image, "setImageIcon", if (dark) later else now, if (dark) now else later)
    } else views.setImageViewBitmap(R.id.widget_image, bitmap)

    views.removeAllViews(R.id.widget_root_zones)
    // Kerapatan asli HP, bukan milik app: DisplayScale membesarkan app di HP yang zoom layarnya kecil, layar utama tidak.
    val density = Resources.getSystem().displayMetrics.density
    zones.forEachIndexed { i, zone ->
      val spot = RemoteViews(context.packageName, R.layout.widget_zone)
      val r = zone.rect
      spot.setViewPadding(
        R.id.widget_zone_frame,
        (r.left * density).roundToInt(),
        (r.top * density).roundToInt(),
        ((size.width - r.right) * density).roundToInt().coerceAtLeast(0),
        ((size.height - r.bottom) * density).roundToInt().coerceAtLeast(0),
      )
      spot.setContentDescription(R.id.widget_zone, zone.label)
      spot.setOnClickPendingIntent(R.id.widget_zone, intentFor(context, zone.action))
      views.addView(R.id.widget_root_zones, spot)
    }
    return views
  }

  /** Gambar rancangan yang diperbesar atau diperkecil supaya mengisi [size]; daerah ketuknya dalam dp. */
  private fun draw(context: Context, kind: WidgetKind, data: WidgetData, size: SizeF, px: Float, dark: Boolean): Pair<Bitmap, List<Zone>> {
    val fit = min(size.width / kind.width, size.height / kind.height).coerceIn(0.6f, 2.2f)
    val bitmap = Bitmap.createBitmap(
      (size.width * px).roundToInt().coerceAtLeast(1),
      (size.height * px).roundToInt().coerceAtLeast(1),
      Bitmap.Config.ARGB_8888,
    )
    val canvas = Canvas(bitmap)
    canvas.scale(px * fit, px * fit)
    val pen = Pen(context, canvas, data, dark, px * fit)
    pen.design(kind, size.width / fit, size.height / fit)
    pen.zones.forEach { it.rect.set(it.rect.left * fit, it.rect.top * fit, it.rect.right * fit, it.rect.bottom * fit) }
    return bitmap to pen.zones
  }

  /** Contoh untuk layar Widget di Pengaturan. */
  fun preview(context: Context, kind: WidgetKind, dark: Boolean): String? {
    val data = WidgetData.load(context, sample = true) ?: return null
    val (bitmap) = draw(context, kind, data, SizeF(kind.width, kind.height), PREVIEW_SCALE, dark)
    val dir = File(context.cacheDir, "widget").apply { mkdirs() }
    dir.listFiles { file -> file.name.startsWith("${kind.key}-") }?.forEach { it.delete() }
    // Nama baru tiap kali supaya app tidak menampilkan gambar lama dari ingatannya.
    val file = File(dir, "${kind.key}-${System.currentTimeMillis()}.png")
    file.outputStream().use { bitmap.compress(Bitmap.CompressFormat.PNG, 100, it) }
    return Uri.fromFile(file).toString()
  }

  fun emptyViews(context: Context) = RemoteViews(context.packageName, R.layout.widget_empty).apply {
    setOnClickPendingIntent(R.id.widget_empty, intentFor(context, "/"))
  }

  private fun intentFor(context: Context, action: String): PendingIntent {
    val flags = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    if (action.startsWith("done:")) {
      val intent = Intent(context, WidgetReceiver::class.java)
        .setAction(WidgetReceiver.ACTION_DONE)
        .setData(Uri.fromParts("kawalwidget", action.removePrefix("done:"), null))
      return PendingIntent.getBroadcast(context, 0, intent, flags)
    }
    if (action == "quick") {
      val intent = Intent(context, QuickAddActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK)
      return PendingIntent.getActivity(context, 0, intent, flags)
    }
    val intent = Intent(Intent.ACTION_VIEW, Uri.parse("academicplanner://$action"), context, MainActivity::class.java)
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    return PendingIntent.getActivity(context, 0, intent, flags)
  }

  // --- Jadwal pembaruan ---

  private fun refreshIntent(context: Context) = PendingIntent.getBroadcast(
    context,
    0,
    Intent(context, WidgetReceiver::class.java).setAction(WidgetReceiver.ACTION_REFRESH),
    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
  )

  /** Bangun lagi hanya saat isinya berubah: kelas mulai atau selesai, tenggat, ganti sapaan, tengah malam. */
  fun scheduleNext(context: Context) {
    val alarms = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    val intent = refreshIntent(context)
    if (WidgetKind.entries.all { ids(context, it).isEmpty() }) {
      alarms.cancel(intent)
      return
    }
    val data = WidgetData.load(context) ?: return
    val undo = WidgetDone.all(context).values.filter { !it.settled }.map { it.at + WidgetDone.UNDO_MS }
    val reminder = WidgetAdded.nextReminder(context)
    val at = (undo + listOfNotNull(data.nextChange(), reminder)).min()
    // RTC menunggu layar menyala, jadi tidak memakai baterai saat HP diam. Hanya pengingat yang membangunkan HP.
    val type = if (at == reminder) AlarmManager.RTC_WAKEUP else AlarmManager.RTC
    if (Build.VERSION.SDK_INT < 31 || alarms.canScheduleExactAlarms()) alarms.setExactAndAllowWhileIdle(type, at, intent)
    else alarms.setAndAllowWhileIdle(type, at, intent)
  }

  /** Setelah waktu mengurungkan lewat, pengingat tugas yang dicentang tidak perlu berbunyi lagi. */
  private fun settleDone(context: Context) {
    val settled = WidgetDone.all(context).filterValues { it.settled }.keys
    if (settled.isEmpty()) return
    val reminders = WidgetData.reminders(context, settled)
    if (reminders.isNotEmpty()) NotificationsService.removeScheduledNotifications(context, reminders)
    AlarmStore.all(context)
      .filter { alarm -> alarm.id in reminders || settled.any { alarm.deepLink.endsWith("://task/$it") } }
      .forEach { AlarmScheduler.cancel(context, it.id) }
  }

  private const val PREVIEW_SCALE = 2.5f
}

class WidgetReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val pending = goAsync()
    WidgetUpdater.run(pending) {
      if (intent.action == ACTION_DONE) intent.data?.schemeSpecificPart?.let { WidgetDone.toggle(context, it) }
      WidgetUpdater.updateAll(context)
    }
  }

  companion object {
    const val ACTION_DONE = "com.syukron.academicplanner.widget.DONE"
    const val ACTION_REFRESH = "com.syukron.academicplanner.widget.REFRESH"
  }
}
