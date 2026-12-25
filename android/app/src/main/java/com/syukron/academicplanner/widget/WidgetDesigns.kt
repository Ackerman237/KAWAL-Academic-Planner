package com.syukron.academicplanner.widget

import com.syukron.academicplanner.alarm.AlarmFonts.MEDIUM
import com.syukron.academicplanner.alarm.AlarmFonts.SEMIBOLD
import com.syukron.academicplanner.alarm.AlarmFonts.TITLE
import kotlin.math.max
import kotlin.math.min

/** Rancangan tiap widget. Acuannya `design-refs/widget/contoh.src.html`. */
internal fun Pen.design(kind: WidgetKind, width: Float, height: Float) {
  val card = { draw: Pen.() -> Unit -> panel(0f, 0f, width, height, color("surface"), draw) }
  val dark = { draw: Pen.() -> Unit -> panel(0f, 0f, width, height, hero("bg"), draw) }
  when (kind) {
    WidgetKind.NEXT -> dark { next() }
    WidgetKind.TODAY -> card { today() }
    WidgetKind.MINI -> dark { mini() }
    WidgetKind.TASKS -> card { tasks() }
    WidgetKind.TASK_KAYO -> dark { taskKayo() }
    WidgetKind.CARD -> dark { profileCard() }
    WidgetKind.GREETING -> card { greeting() }
    WidgetKind.NEXT_FRAME -> card { nextFrame() }
    WidgetKind.PHOTO -> bare(width, height) { photo() }
    WidgetKind.STREAK -> dark { streak() }
    WidgetKind.STREAK_WEEK -> card { streakWeek() }
    WidgetKind.ADD_KAYO -> dark { addKayo() }
    WidgetKind.ADD_ROW -> card { addButtons(10f, w - 20f, ACTIONS, onHero = false) }
    WidgetKind.ADD_TASK -> card { addTask() }
    WidgetKind.SUMMARY -> card { summary() }
    WidgetKind.NEXT_ADD -> {
      val bar = 78f
      panel(0f, 0f, width, height - bar - GAP, hero("bg")) { next() }
      panel(0f, height - bar, width, bar, color("surface")) { addButtons(10f, w - 20f, ACTIONS, onHero = false) }
    }
  }
}

private const val GAP = 8f
private const val PAD = 18f
// Tujuan ketukan; aturannya di docs/notes/widget.md. Mencentang dan mencatat tugas tidak membuka app.
private const val HOME = "/"
private const val TASKS = "/tasks"
private const val PROFILE = "/profile"
private const val FRAMES = "/avatar-frame"
private const val STREAK = "/?open=flame"
private fun calendarLink(day: String) = "/calendar?date=$day"

/** Lingkaran samar di belakang Kayo dan foto, supaya bidang gelapnya tidak polos. */
private fun Pen.glow(cx: Float, cy: Float, r: Float) {
  circle(cx, cy, r, veil)
  circle(cx, cy, r * 0.72f, veil)
}

private fun Pen.scheduleLink() = if (data.hasCourses) calendarLink(data.today) else "/course-form"

private fun Pen.whenLabel(c: ClassItem) = when {
  data.isOngoing(c) -> data.text("ongoing")
  c.day == data.today -> data.text("next")
  else -> data.dayName(c.day)
}

/** Judul dan keterangan saat tidak ada jadwal sama sekali. */
private fun Pen.noClassTexts() =
  if (data.hasCourses) data.text("noClass") to data.text("noClassSub") else data.text("setup") to data.text("setupSub")

// --- Jadwal ---

private fun Pen.next() {
  val c = data.next
  val kayo = min(108f, h * 0.7f)
  glow(w - 60f, h - 6f, 82f)
  kayo(if (c == null) (if (data.hasCourses) "kayoSleepy" else "kayoEager") else "kayoCalm", w - 60f - kayo / 2, h - kayo + 2f, kayo, kayo)
  val room = w - PAD - 124f
  if (c == null) {
    val (title, sub) = noClassTexts()
    val used = text(title, PAD, h / 2 - 34f, room, 20f, hero("text"), TITLE, lines = 2)
    text(sub, PAD, h / 2 - 30f + used, room, 13f, hero("soft"), lines = 2)
    tap(0f, 0f, w, h, scheduleLink(), "$title. $sub")
    return
  }
  svg(data.art("calendar"), PAD, 17f, 15f, 15f, hero("spot"))
  line(whenLabel(c), PAD + 21f, 24.5f, room - 21f, 13f, hero("spot"), SEMIBOLD)
  text(c.title, PAD, 38f, room, 20f, hero("text"), TITLE, lines = 2)
  val clock = WidgetData.clock(c.start)
  val until = data.text("until", WidgetData.clock(c.end))
  val used = pill(clock, PAD, h - PAD - 34f, 34f, 18f, hero("spot"), hero("bg"), role = TITLE)
  val side = PAD + used + 10f
  val sideRoom = w - 118f - side
  if (c.room.isEmpty()) line(until, side, h - PAD - 17f, sideRoom, 13f, hero("soft"))
  else {
    line(until, side, h - PAD - 25.5f, sideRoom, 12f, hero("soft"))
    line(c.room, side, h - PAD - 9f, sideRoom, 12.5f, hero("text"), SEMIBOLD)
  }
  tap(0f, 0f, w, h, calendarLink(c.day), listOf(whenLabel(c), c.title, clock, until, c.room).filter { it.isNotEmpty() }.joinToString(", "))
}

private fun Pen.mini() {
  val c = data.next
  glow(w - 10f, 6f, 46f)
  if (c == null) {
    val (title, sub) = noClassTexts()
    kayo(if (data.hasCourses) "kayoSleepy" else "kayoEager", w - 76f, h - 72f, 70f, 74f)
    text(title, 16f, 16f, w - 32f, 17f, hero("text"), TITLE, lines = 2)
    tap(0f, 0f, w, h, scheduleLink(), "$title. $sub")
    return
  }
  line(whenLabel(c), 16f, 24f, w - 32f, 12.5f, hero("spot"), SEMIBOLD)
  text(WidgetData.clock(c.start), 16f, 33f, w - 32f, 32f, hero("text"), TITLE)
  text(c.title, 16f, h - if (c.room.isEmpty()) 14f else 31f, w - 30f, 15f, hero("text"), SEMIBOLD, lines = 2, anchor = 1f)
  if (c.room.isNotEmpty()) line(c.room, 16f, h - 21f, w - 32f, 12.5f, hero("soft"))
  tap(0f, 0f, w, h, calendarLink(c.day), listOf(whenLabel(c), WidgetData.clock(c.start), c.title, c.room).filter { it.isNotEmpty() }.joinToString(", "))
}

private fun Pen.today() {
  val list = data.todayClasses
  text(data.todayName, PAD, 14f, w * 0.6f, 20f, color("text"), TITLE)
  text(data.todayDate, PAD, 41f, w * 0.6f, 13f, color("textMuted"))
  val total = data.counted("activities", list.size)
  val pillWidth = widthOf(total, 12.5f, SEMIBOLD) + 24f
  if (list.isNotEmpty()) pill(total, w - PAD - pillWidth, 21f, 28f, 12.5f, color("primarySoft"), color("primary"))
  tap(0f, 0f, w, h, scheduleLink(), "${data.todayName}, ${data.todayDate}. $total")

  val top = 68f
  if (list.isEmpty()) {
    kayo(if (data.hasCourses) "kayoSleepy" else "kayoEager", w - 122f, h - 100f, 100f, 102f)
    val used = text(if (data.hasCourses) data.text("freeDay") else noClassTexts().first, PAD, top + 16f, w - PAD - 134f, 18f, color("text"), TITLE, lines = 2)
    val c = data.next
    val sub = if (c == null) noClassTexts().second else "${data.dayName(c.day)} ${WidgetData.clock(c.start)}, ${c.title}"
    text(sub, PAD, top + 22f + used, w - PAD - 134f, 13f, color("textMuted"), lines = 3)
    return
  }
  val fit = max(1, ((h - top - 8f) / 51f).toInt())
  val row = min(60f, (h - top - 10f) / fit)
  val current = list.indexOfFirst { !data.isPast(it) }
  val from = (if (current < 0) list.size - fit else current - 1).coerceIn(0, max(0, list.size - fit))
  for ((i, c) in list.drop(from).take(fit).withIndex()) {
    val y = top + i * row
    val cy = y + (row - 4f) / 2
    val past = data.isPast(c)
    val active = c === data.next
    if (active) box(10f, y, w - 20f, row - 4f, 16f, color("primarySoft"))
    line(WidgetData.clock(c.start), PAD, cy, 42f, 13.5f, color(if (past) "textMuted" else "text"), SEMIBOLD)
    val tint = when (c.kind) {
      "EXAM" -> "danger"
      "PRACTICUM" -> "accent"
      "PERSONAL" -> "info"
      else -> "primary"
    }
    box(PAD + 46f, cy - 16f, 4f, 32f, 2f, if (past) color("textMuted") and 0xFFFFFF or (0x55 shl 24) else color(tint))
    val x = PAD + 60f
    val tag = if (!active) "" else if (data.isOngoing(c)) data.text("now") else whenLabel(c)
    val tagWidth = if (active) min(112f, widthOf(tag, 11.5f, SEMIBOLD) + 20f) else 0f
    val room = w - PAD - x - if (active) tagWidth + 6f else 0f
    line(c.title, x, cy - 8.5f, room, 14.5f, color(if (past) "textMuted" else "text"), SEMIBOLD, strike = past)
    line(listOf(data.text("until", WidgetData.clock(c.end)), c.room).filter { it.isNotEmpty() }.joinToString(" · "), x, cy + 9.5f, room, 12f, color("textMuted"))
    if (active) pill(tag, w - PAD - tagWidth, cy - 12f, 24f, 11.5f, color("primary"), color("onPrimary"), maxWidth = tagWidth)
  }
  // Hari yang longgar: sisa ruangnya diisi Kayo dan tugas terdekat.
  val rest = top + min(fit, list.size) * row
  if (h - rest < 88f) return
  kayo("kayoCalm", w - 104f, h - 74f, 78f, 76f)
  val task = data.tasks.firstOrNull { !it.done } ?: return
  val room = w - PAD - 120f
  text(data.dueText(task), PAD, h - 18f, room, 12.5f, dueColor(task), SEMIBOLD, anchor = 1f)
  text(task.title, PAD, h - 35f, room, 14.5f, color("text"), SEMIBOLD, anchor = 1f)
  text(data.text("nearestTasks"), PAD, h - 55f, room, 12f, color("textMuted"), anchor = 1f)
}

// --- Tugas ---

private fun Pen.dueColor(task: TaskItem) = color(
  when (data.urgency(task)) {
    Urgency.LATE -> "danger"
    Urgency.SOON -> "warning"
    Urgency.LATER -> "textMuted"
  },
)

/** Baris tugas dengan lingkaran centang; yang baru dicentang bisa diurungkan sebentar. */
private fun Pen.taskRow(task: TaskItem, x: Float, y: Float, width: Float, height: Float) {
  val cy = y + height / 2
  val side = if (task.done) data.text("undo") else data.dueText(task)
  val sideWidth = min(104f, widthOf(side, 12.5f, SEMIBOLD) + 2f)
  tap(x + 34f, y, width - 34f, height, if (task.done) "done:${task.id}" else if (task.waiting) TASKS else "/task/${task.id}", "${task.title}, $side")
  tap(x - 10f, y, 46f, height, "done:${task.id}", if (task.done) side else data.text("markDone", task.title))
  if (task.done) {
    circle(x + 11f, cy, 11f, color("primary"))
    svg(data.art("check"), x + 4.5f, cy - 6.5f, 13f, 13f, color("onPrimary"))
  } else circle(x + 11f, cy, 10f, color("primary"), stroke = 2f)
  line(task.title, x + 34f, cy, width - 42f - sideWidth, 14.5f, color(if (task.done) "textMuted" else "text"), SEMIBOLD, strike = task.done)
  line(side, x + width - sideWidth, cy, sideWidth + 1f, 12.5f, if (task.done) color("primary") else dueColor(task), SEMIBOLD, Align.END)
}

private fun Pen.tasks() {
  tap(0f, 0f, w, h, TASKS, data.text("nearestTasks") + ". " + data.counted("tasks", data.taskCount))
  val add = 32f
  circle(w - 14f - add / 2, 27f, add / 2, color("primary"))
  svg(data.art("plus"), w - 14f - add / 2 - 8.5f, 18.5f, 17f, 17f, color("onPrimary"))
  tap(w - 56f, 0f, 56f, 48f, addLink("task"), data.text("addTask"))
  val count = data.counted("tasks", data.taskCount)
  val countWidth = widthOf(count, 12.5f, SEMIBOLD) + 23f
  text(data.text("nearestTasks"), PAD, 15f, w - PAD * 2 - countWidth - add - 8f, 17f, color("text"), TITLE)
  if (data.taskCount > 0) pill(count, w - 14f - add - 8f - countWidth, 14f, 26f, 12.5f, color("primarySoft"), color("primary"))
  if (data.tasks.isEmpty()) {
    kayo("kayoHappy", w - 112f, h - 88f, 88f, 90f)
    text(data.text("allDone"), PAD, h / 2 - 8f, w - 142f, 18f, color("text"), TITLE)
    text(data.text("allDoneSub"), PAD, h / 2 + 18f, w - 142f, 13f, color("textMuted"))
    return
  }
  val top = 48f
  val fit = max(1, ((h - top - 6f) / 31f).toInt())
  val row = min(42f, (h - top - 8f) / min(fit, data.tasks.size))
  data.tasks.take(fit).forEachIndexed { i, task -> taskRow(task, PAD, top + i * row, w - PAD * 2, row) }
}

private fun Pen.taskKayo() {
  val count = data.taskCount
  glow(w - 44f, h - 4f, 60f)
  kayo(if (count == 0) "kayoHappy" else "kayoCalm", w - 78f, h - 70f, 68f, 72f)
  if (count == 0) {
    text(data.text("allDone"), 16f, 16f, w - 32f, 17f, hero("text"), TITLE, lines = 2)
    tap(0f, 0f, w, h, TASKS, data.text("allDone"))
    return
  }
  val left = data.counted("tasksLeft", count)
  text("$count", 16f, 10f, w - 32f, 38f, hero("spot"), TITLE)
  text(left, 16f, 54f, w - 32f, 13f, hero("text"), SEMIBOLD)
  val near = data.tasks.firstOrNull { !it.done }
  if (near != null) text(data.dueText(near), 16f, h - 15f, 62f, 12f, hero("soft"), lines = 2, anchor = 1f)
  tap(0f, 0f, w, h, TASKS, "$count $left")
}

// --- Foto dan bingkai ---

private fun Pen.profileCard() {
  val size = min(h - 22f, w * 0.4f)
  glow(12f + size / 2, h / 2, size * 0.62f)
  face(12f, (h - size) / 2, size)
  val x = size + 28f
  val room = w - x - 14f
  val name = data.profile.getString("name").ifEmpty { "KAWAL" }
  val sub = data.profile.getString("sub")
  val streak = data.counted("streakPill", data.streak)
  val done = data.counted("doneWeek", data.doneThisWeek)
  var y = h / 2 - 62f
  y += text(name, x, y, room, 21f, hero("text"), TITLE, least = 0.68f) + 1f
  text(sub, x, y, room, 12.5f, hero("soft"))
  pill(streak, x, h / 2 - 2f, 27f, 12.5f, veil, hero("text"), data.art(if (data.streakLit) "flame" else "flameOff"), room)
  pill(done, x, h / 2 + 31f, 27f, 12.5f, veil, hero("text"), data.art("check"), room)
  tap(0f, 0f, w, h, PROFILE, "$name, $sub. $done")
  tap(x, h / 2 - 6f, room, 34f, STREAK, streak)
}

/** Kelas berikutnya dalam beberapa baris kecil, untuk Sapaan. */
private fun Pen.greeting() {
  val size = min(h - 28f, w * 0.36f)
  face(w - size - 12f, (h - size) / 2, size)
  val room = w - size - PAD - 24f
  line(data.salute, PAD, 25f, room, 13f, color("textMuted"), least = 0.8f)
  val c = data.next
  val counts = "${data.counted("activities", data.todayClasses.size)} · ${data.counted("tasks", data.dueToday)}"
  val title = c?.title ?: noClassTexts().first
  text(title, PAD, 36f, room, 18f, color("text"), TITLE, lines = 2)
  if (c != null) {
    val used = pill(WidgetData.clock(c.start), PAD, h - 64f, 26f, 13.5f, color("primary"), color("onPrimary"))
    val side = if (c.day == data.today) c.room.ifEmpty { data.text("until", WidgetData.clock(c.end)) } else data.dayName(c.day)
    line(side, PAD + used + 8f, h - 51f, room - used - 8f, 13f, color("text"), SEMIBOLD)
  } else text(noClassTexts().second, PAD, h - 68f, room, 12.5f, color("textMuted"), lines = 2)
  line("${data.text("today")}: $counts", PAD, h - 23f, room, 12f, color("textMuted"))
  tap(0f, 0f, w, h, HOME, "${data.salute}. ${data.text("today")}: $counts")
  tap(0f, 34f, w, h - 70f, if (c == null) scheduleLink() else calendarLink(c.day), title)
  tap(w - size - 12f, 0f, size + 12f, h, PROFILE, data.profile.getString("name"))
}

private fun Pen.nextFrame() {
  val goal = data.nextFrame
  if (goal == null) {
    face(14f, (h - 112f) / 2, 112f)
    text(data.text("allFrames"), 142f, h / 2 - 34f, w - 158f, 18f, color("text"), TITLE, lines = 2)
    text(data.text("allFramesSub"), 142f, h / 2 + 18f, w - 158f, 13f, color("textMuted"), lines = 2)
    tap(0f, 0f, w, h, FRAMES, data.text("allFrames"))
    return
  }
  val size = 80f
  val bottom = 50f
  val top = (h - bottom - size) / 2 + 3f
  face(14f, top, size)
  face(w - 14f - size, top, size, goal.getJSONObject("frame"), locked = true)
  val x = size + 20f
  val room = w - x * 2
  val left = goal.getString("left")
  val label = goal.getString("label")
  text(left, x, top + size / 2 - 25f, room, 19f, color("text"), TITLE, Align.CENTER)
  text(data.text("nextFrame"), x, top + size / 2 + 3f, room, 12f, color("textMuted"), align = Align.CENTER, lines = 2)
  val track = w - PAD * 2
  box(PAD, h - 47f, track, 9f, 4.5f, color("surfaceSunken"))
  val progress = goal.getDouble("progress").toFloat()
  if (progress > 0) box(PAD, h - 47f, max(9f, track * progress), 9f, 4.5f, color("primary"))
  val labelWidth = widthOf(label, 12.5f) + 2f
  line(goal.getString("name"), PAD, h - 22f, track - labelWidth - 8f, 12.5f, color("text"), SEMIBOLD)
  line(label, w - PAD - labelWidth, h - 22f, labelWidth, 12.5f, color("textMuted"), align = Align.END)
  tap(0f, 0f, w, h, FRAMES, "${goal.getString("name")}. $left ${data.text("nextFrame")}. $label")
}

private fun Pen.photo() {
  val size = min(w, h)
  face((w - size) / 2, (h - size) / 2, size)
  tap(0f, 0f, w, h, PROFILE, data.profile.getString("name").ifEmpty { data.text("openApp") })
}

// --- Runtutan ---

private fun Pen.streak() {
  glow(w - 44f, h - 4f, 60f)
  kayo(if (data.streakLit) "kayoHappy" else "kayoSleepy", w - 84f, h - 78f, 76f, 80f)
  svg(data.art(if (data.streakLit) "flame" else "flameOff"), 14f, 15f, 30f, 35f)
  text("${data.streak}", 48f, 8f, w - 60f, 36f, hero("text"), TITLE)
  val label = if (data.streak == 0) data.text("streakStart") else data.counted("streakDays", data.streak)
  text(label, 16f, 56f, w - 32f, 13f, hero(if (data.streakLit) "text" else "soft"), SEMIBOLD, lines = if (data.streak == 0) 2 else 1)
  tap(0f, 0f, w, h, STREAK, "${data.streak} $label")
}

private fun Pen.streakWeek() {
  svg(data.art(if (data.streakLit) "flame" else "flameOff"), PAD - 2f, 12f, 27f, 32f)
  val number = "${data.streak}"
  text(number, PAD + 30f, 9f, 90f, 27f, color("text"), TITLE)
  val best = data.text("best", "${data.streakBest}")
  val bestWidth = widthOf(best, 12.5f, SEMIBOLD) + 24f
  val x = PAD + 30f + widthOf(number, 27f, TITLE) + 8f
  line(data.counted("streakDays", data.streak), x, 30f, w - PAD - bestWidth - x - 6f, 14f, color("text"), SEMIBOLD)
  pill(best, w - PAD - bestWidth, 15f, 28f, 12.5f, color("primarySoft"), color("primary"))
  val columns = data.streakWeek
  val step = (w - 24f) / columns.size
  val top = 54f
  val tall = h - top - 32f
  columns.forEachIndexed { i, (name, cell, isToday) ->
    val left = 12f + i * step
    if (isToday) box(left + 2f, top, step - 4f, tall, 14f, color("primarySoft"))
    val art = min(30f, tall - 24f)
    svg(data.cell(cell, dark), left + (step - art) / 2, top + (tall - 20f - art) / 2 + 1f, art, art)
    line(name, left, top + tall - 12f, step, 12f, color(if (isToday) "text" else "textMuted"), if (isToday) SEMIBOLD else MEDIUM, Align.CENTER)
  }
  val status = data.text(if (data.streakLit) "litToday" else "unlitToday")
  line(status, PAD, h - 18f, w - PAD * 2, 12.5f, color("textMuted"))
  tap(0f, 0f, w, h, STREAK, "$number ${data.counted("streakDays", data.streak)}. $best. $status")
}

// --- Tambah cepat ---

private val ACTIONS = listOf("task", "practicum", "exam", "personal")
/** Tugas dicatat di jendela kecil di atas layar utama; yang lain butuh form lengkap. */
private fun Pen.addLink(action: String) = if (action == "task" && data.canQuickAdd) "quick" else "/?add=$action"

/** Tombol sama lebar: ikon menu Tambah di kotak warna, namanya di bawah. */
private fun Pen.addButtons(x: Float, width: Float, actions: List<String>, onHero: Boolean) {
  val step = width / actions.size
  val tile = min(46f, h - 34f)
  val top = (h - tile - 20f) / 2
  val icon = tile * 0.54f
  actions.forEachIndexed { i, action ->
    val left = x + i * step
    val wide = min(step - 10f, tile * 1.3f)
    box(left + (step - wide) / 2, top, wide, tile, tile * 0.36f, if (onHero) hero("spot") else color("primarySoft"))
    svg(data.art(action), left + (step - icon) / 2, top + (tile - icon) / 2, icon, icon, if (onHero) hero("bg") else color("primary"))
    line(data.text(action), left, top + tile + 11.5f, step, 12.5f, if (onHero) hero("text") else color("text"), SEMIBOLD, Align.CENTER)
    tap(left, 0f, step, h, addLink(action), data.text(action))
  }
}

private fun Pen.addKayo() {
  glow(48f, h + 4f, 58f)
  kayo("kayoAdd", 2f, h - min(70f, h - 6f), 98f, min(70f, h - 6f) + 3f)
  tap(0f, 0f, 96f, h, addLink("menu"), data.text("openApp"))
  addButtons(94f, w - 102f, listOf("task", "exam", "personal"), onHero = true)
}

private fun Pen.addTask() {
  val height = min(56f, h - 22f)
  val y = (h - height) / 2
  val side = 50f
  val main = w - 24f - (side + GAP) * 3
  box(12f, y, main, height, 18f, color("primary"))
  val label = data.text("addTask")
  val textWidth = min(main - 46f, widthOf(label, 15f, SEMIBOLD) + 1f)
  val start = 12f + (main - textWidth - 26f) / 2
  svg(data.art("plus"), start - 2f, h / 2 - 10f, 20f, 20f, color("onPrimary"))
  line(label, start + 26f, h / 2, textWidth + 2f, 15f, color("onPrimary"), SEMIBOLD)
  tap(0f, 0f, 12f + main + GAP / 2, h, addLink("task"), label)
  ACTIONS.drop(1).forEachIndexed { i, action ->
    val x = 12f + main + GAP + i * (side + GAP)
    box(x, y, side, height, 18f, color("primarySoft"))
    svg(data.art(action), x + 14f, h / 2 - 11f, 22f, 22f, color("primary"))
    tap(x - GAP / 2, 0f, side + GAP, h, addLink(action), data.text(action))
  }
}

// --- Kombinasi ---

private fun Pen.summary() {
  val head = 74f
  face(12f, 8f, head - 8f)
  val flame = "${data.streak}"
  val flameWidth = widthOf(flame, 14f, SEMIBOLD) + 47f
  val x = head + 14f
  val room = w - x - flameWidth - PAD - 4f
  line(data.salute, x, 30f, room, 17f, color("text"), TITLE, least = 0.65f)
  text("${data.todayName}, ${data.todayDate}", x, 43f, room, 13f, color("textMuted"))
  pill(flame, w - PAD - flameWidth, 25f, 32f, 14f, color("primarySoft"), color("primary"), data.art(if (data.streakLit) "flame" else "flameOff"), flameWidth)
  tap(0f, 0f, w, head, HOME, data.salute)
  tap(0f, 0f, x - 6f, head, PROFILE, data.profile.getString("name").ifEmpty { data.text("openApp") })
  tap(w - PAD - flameWidth - 6f, 0f, flameWidth + PAD + 6f, head, STREAK, data.counted("streakPill", data.streak))

  val tile = (h - head - 14f - GAP) / 2
  val c = data.next
  panel(12f, head + 2f, w - 24f, tile, hero("bg")) {
    val cy = h / 2
    if (c == null) {
      val (title, sub) = noClassTexts()
      line(title, 16f, cy - 10f, w - 32f, 15f, hero("text"), TITLE)
      line(sub, 16f, cy + 11f, w - 32f, 12.5f, hero("soft"))
      tap(0f, 0f, w, h, scheduleLink(), "$title. $sub")
    } else {
      val clock = WidgetData.clock(c.start)
      val used = pill(clock, 14f, cy - 17f, 34f, 17f, hero("spot"), hero("bg"), role = TITLE)
      val left = 14f + used + 12f
      line(c.title, left, cy - 9.5f, w - left - 12f, 15.5f, hero("text"), TITLE)
      val sub = listOf(if (data.isOngoing(c)) data.text("now") else whenLabel(c), c.room).filter { it.isNotEmpty() }.joinToString(" · ")
      line(sub, left, cy + 11f, w - left - 12f, 12.5f, hero("soft"))
      tap(0f, 0f, w, h, calendarLink(c.day), "$clock, ${c.title}, $sub")
    }
  }
  val task = data.tasks.firstOrNull()
  panel(12f, head + 2f + tile + GAP, w - 24f, tile, color("surfaceSunken")) {
    if (task == null) {
      line(data.text("allDone"), 16f, h / 2, w - 90f, 15f, color("text"), TITLE)
      kayo("kayoHappy", w - 70f, h - 52f, 54f, 54f)
      tap(0f, 0f, w, h, TASKS, data.text("allDone"))
    } else taskRow(task, 16f, 0f, w - 32f, h)
  }
}
