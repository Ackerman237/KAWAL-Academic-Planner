package com.syukron.academicplanner.widget

import android.content.Context
import android.content.res.Configuration
import android.graphics.Color
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale

internal fun JSONArray.objects(): List<JSONObject> = (0 until length()).map(::getJSONObject)
internal fun JSONArray.strings(): List<String> = (0 until length()).map(::getString)

/** Token app menulis kepekatan di belakang (#RRGGBBAA), Android di depan. */
internal fun colorOf(hex: String): Int =
  Color.parseColor(if (hex.length == 9) "#" + hex.takeLast(2) + hex.substring(1, 7) else hex)

internal class ClassItem(o: JSONObject) {
  val day: String = o.getString("day")
  val start = o.getInt("start")
  val end = o.getInt("end")
  val title: String = o.getString("title")
  val room: String = o.optString("room")
  val kind: String = o.getString("kind")
}

/** [waiting]: baru dicatat dari widget, belum masuk ke app. */
internal class TaskItem(o: JSONObject, val done: Boolean, val waiting: Boolean = false) {
  val id: String = o.getString("id")
  val title: String = o.getString("title")
  val due = o.getLong("due")
  val hasTime = o.optBoolean("hasTime")
}

internal enum class Urgency { LATE, SOON, LATER }

/** Potret data dari app (`widgetSnapshot.ts`), dibaca menurut waktu sekarang. */
internal class WidgetData(
  private val json: JSONObject,
  private val done: Map<String, WidgetDone.Entry>,
  added: List<JSONObject>,
  val now: Long,
) {
  private val calendar = Calendar.getInstance().apply { timeInMillis = now }
  val today: String = dayOf(now)
  val minutes = calendar.get(Calendar.HOUR_OF_DAY) * 60 + calendar.get(Calendar.MINUTE)

  val mode: String = json.getString("mode")
  val hasCourses = json.getBoolean("hasCourses")
  /** Tugas butuh semester; tanpa itu, mencatat tugas membuka app. */
  val canQuickAdd = json.optBoolean("canQuickAdd")
  val classes = json.getJSONArray("classes").objects().map(::ClassItem)
  val profile: JSONObject = json.getJSONObject("profile")
  val nextFrame: JSONObject? = json.optJSONObject("nextFrame")
  private val flame: JSONObject = json.getJSONObject("flame")
  private val art: JSONObject = json.getJSONObject("art")

  fun colors(dark: Boolean): JSONObject = json.getJSONObject(if (dark) "dark" else "light")
  val hero: JSONObject = json.getJSONObject("hero")

  fun text(key: String): String = json.getJSONObject("texts").getString(key)
  fun text(key: String, value: String): String = text(key).replace("{t}", value).replace("{n}", value)
  fun counted(key: String, n: Int): String =
    json.getJSONObject("counted").getJSONObject(key).getString(if (n == 1) "one" else "other").replace("{n}", n.toString())

  fun art(key: String): String = art.getString(key)
  fun cell(kind: String, dark: Boolean): String = art.getJSONObject(if (dark) "cellsDark" else "cellsLight").getString(kind)

  val salute: String
    get() {
      val hour = calendar.get(Calendar.HOUR_OF_DAY)
      return json.getJSONArray("salutes").objects().last { it.getInt("from") <= hour }.getString("text")
    }

  // --- Jadwal ---

  val todayClasses = classes.filter { it.day == today }
  /** Yang sedang berlangsung atau yang paling dekat. */
  val next: ClassItem? = classes.firstOrNull { it.day > today || (it.day == today && it.end > minutes) }
  fun isOngoing(c: ClassItem) = c.day == today && c.start <= minutes && c.end > minutes
  fun isPast(c: ClassItem) = c.day < today || (c.day == today && c.end <= minutes)

  // --- Tugas ---

  /** Yang baru dicentang masih tampil sebentar supaya bisa diurungkan. */
  private val saved = json.getJSONArray("tasks").objects()
  private val savedIds = saved.map { it.getString("id") }.toSet()
  private val waiting = added.filter { it.getString("id") !in savedIds }
  val tasks: List<TaskItem> = (saved.map { it to false } + waiting.map { it to true })
    .filter { (task) -> done[task.getString("id")]?.settled != true }
    .map { (task, isWaiting) -> TaskItem(task, done.containsKey(task.getString("id")), isWaiting) }
    .sortedBy { it.due }
  private val doneHere = (saved + waiting).count { done.containsKey(it.getString("id")) }
  val taskCount = json.getInt("taskTotal") + waiting.size - doneHere
  val dueToday get() = tasks.count { !it.done && dayOf(it.due) == today }

  fun urgency(task: TaskItem): Urgency = when {
    task.due < now || dayOf(task.due) == today -> Urgency.LATE
    task.due - now < DAY_MS -> Urgency.SOON
    else -> Urgency.LATER
  }

  fun dueText(task: TaskItem): String {
    val day = dayOf(task.due)
    if (task.due < now) return text("late")
    val clock = SimpleDateFormat("HH:mm", Locale.US).format(task.due)
    if (day == today) return if (task.hasTime) text("today") + " " + clock else text("today")
    return dayName(day)
  }

  /** "Hari ini", "Besok", nama hari untuk sepekan ke depan, lalu tanggal. */
  fun dayName(day: String): String {
    val distance = Math.round((millisOf(day) - millisOf(today)) / DAY_MS.toDouble()).toInt()
    val c = Calendar.getInstance().apply { timeInMillis = millisOf(day) }
    return when (distance) {
      0 -> text("today")
      1 -> text("tomorrow")
      in 2..6 -> json.getJSONArray("daysFull").getString(c.get(Calendar.DAY_OF_WEEK) - 1)
      else -> "${c.get(Calendar.DAY_OF_MONTH)} ${json.getJSONArray("monthsAbbr").getString(c.get(Calendar.MONTH))}"
    }
  }

  /** Senin lebih dulu, seperti di kalender app. */
  val weekdays: List<String> get() = json.getJSONArray("daysShort").strings()
  fun monthTitle(c: Calendar) = "${json.getJSONArray("monthsFull").getString(c.get(Calendar.MONTH))} ${c.get(Calendar.YEAR)}"

  val todayName: String get() = json.getJSONArray("daysFull").getString(calendar.get(Calendar.DAY_OF_WEEK) - 1)
  val todayDate: String
    get() = "${calendar.get(Calendar.DAY_OF_MONTH)} ${json.getJSONArray("monthsFull").getString(calendar.get(Calendar.MONTH))}"

  // --- Runtutan ---

  /** Menyelesaikan tugas dari widget juga menyalakan api; app menghitung ulang saat dibuka. */
  private val flameDay: String = flame.getString("day")
  private val litByWidget = done.values.any { dayOf(it.at) == today } && !(flameDay == today && flame.getBoolean("lit"))
  val streakLit = litByWidget || (flameDay == today && flame.getBoolean("lit"))
  val streak = flame.getInt("count") + if (litByWidget) 1 else 0
  val streakBest = maxOf(flame.getInt("best"), streak)

  /** Senin sampai Minggu pekan ini: inisial, tanda, dan apakah hari ini. */
  val streakWeek: List<Triple<String, String, Boolean>>
    get() {
      val known = flame.getJSONArray("week").objects().associate { it.getString("day") to it.getString("cell") }
      val c = Calendar.getInstance().apply { timeInMillis = millisOf(today) }
      c.add(Calendar.DAY_OF_MONTH, -((c.get(Calendar.DAY_OF_WEEK) + 5) % 7))
      return json.getJSONArray("daysShort").strings().map { name ->
        val day = dayOf(c.timeInMillis)
        c.add(Calendar.DAY_OF_MONTH, 1)
        val cell = if (day == today && litByWidget) "lit" else known[day] ?: "none"
        Triple(name, cell, day == today)
      }
    }

  val doneThisWeek: Int
    get() {
      val saved = json.getJSONObject("done")
      return (if (mondayOf(saved.getString("day")) == mondayOf(today)) saved.getInt("count") else 0) + doneHere
    }

  /** Saat berikutnya isi widget berubah dengan sendirinya. */
  fun nextChange(): Long {
    val midnight = millisOf(today) // awal hari ini
    val marks = todayClasses.flatMap { listOf(it.start, it.end) } +
      json.getJSONArray("salutes").objects().map { it.getInt("from") * 60 }
    val moments = marks.map { minute -> atMinute(midnight, minute) } + tasks.map { it.due + 1000 } + atMinute(midnight, 24 * 60)
    return moments.filter { it > now + 1000 }.min()
  }

  companion object {
    const val DAY_MS = 86_400_000L

    private fun file(context: Context) = File(context.filesDir, "widget/snapshot.json")

    fun save(context: Context, snapshot: String) {
      JSONObject(snapshot)
      val target = file(context)
      target.parentFile?.mkdirs()
      // Lewat berkas sementara, supaya widget tidak pernah membaca isi yang baru tertulis separuh.
      val draft = File(target.path + ".new")
      draft.writeText(snapshot)
      if (!draft.renameTo(target)) {
        target.writeText(snapshot)
        draft.delete()
      }
    }

    /** [sample]: pakai jam di dalam potret contoh (`contoh-data.mjs`), untuk mengambil gambar contoh. */
    fun load(context: Context, sample: Boolean = false): WidgetData? = try {
      file(context).takeIf { it.exists() }?.let {
        val json = JSONObject(it.readText())
        val now = System.currentTimeMillis()
        WidgetData(json, WidgetDone.all(context), WidgetAdded.all(context), if (sample) json.optLong("now", now) else now)
      }
    } catch (e: Exception) {
      null
    }

    /** Pengenal pengingat milik tugas-tugas itu. */
    fun reminders(context: Context, tasks: Set<String>): List<String> = try {
      JSONObject(file(context).readText()).getJSONArray("tasks").objects()
        .filter { it.getString("id") in tasks }
        .flatMap { it.getJSONArray("reminders").strings() }
    } catch (e: Exception) {
      emptyList()
    }

    fun systemDark(context: Context) =
      context.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK == Configuration.UI_MODE_NIGHT_YES

    private fun format() = SimpleDateFormat("yyyy-MM-dd", Locale.US)
    fun dayOf(ms: Long): String = format().format(ms)
    fun millisOf(day: String): Long = format().parse(day)!!.time
    private fun mondayOf(day: String): String {
      val c = Calendar.getInstance().apply { timeInMillis = millisOf(day) }
      c.add(Calendar.DAY_OF_MONTH, -((c.get(Calendar.DAY_OF_WEEK) + 5) % 7))
      return dayOf(c.timeInMillis)
    }

    private fun atMinute(dayStart: Long, minute: Int): Long = Calendar.getInstance().run {
      timeInMillis = dayStart
      add(Calendar.DAY_OF_MONTH, minute / 1440)
      set(Calendar.HOUR_OF_DAY, minute % 1440 / 60)
      set(Calendar.MINUTE, minute % 60)
      timeInMillis
    }

    fun clock(minutes: Int): String = String.format(Locale.US, "%02d:%02d", minutes / 60, minutes % 60)
  }
}

/**
 * Tugas yang dicentang dari widget, menunggu app dibuka. Tidak ditulis langsung ke basis data karena berkasnya
 * dipegang SQLite milik app; dua salinan SQLite dalam satu proses bisa merusaknya.
 */
internal object WidgetDone {
  /** [settled]: waktu mengurungkan sudah lewat. */
  class Entry(val at: Long, val settled: Boolean)

  const val UNDO_MS = 5_000L
  private const val PREFS = "kawal_widget_done"

  private fun prefs(context: Context) = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

  fun all(context: Context, now: Long = System.currentTimeMillis()): Map<String, Entry> =
    prefs(context).all.mapNotNull { (id, at) -> (at as? Long)?.let { id to Entry(it, now - it >= UNDO_MS) } }.toMap()

  /** Mengembalikan benar bila tugasnya sekarang tercentang. */
  fun toggle(context: Context, id: String): Boolean {
    val entry = all(context)[id]
    if (entry?.settled == true) return true
    val edit = prefs(context).edit()
    if (entry == null) edit.putLong(id, System.currentTimeMillis()) else edit.remove(id)
    edit.commit()
    return entry == null
  }

  fun clear(context: Context, ids: List<String>) {
    val edit = prefs(context).edit()
    ids.forEach(edit::remove)
    edit.commit()
  }
}
