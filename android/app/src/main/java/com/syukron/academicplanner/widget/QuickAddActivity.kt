package com.syukron.academicplanner.widget

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.content.res.ColorStateList
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Path
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.RippleDrawable
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.text.InputFilter
import android.text.InputType
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.view.WindowManager
import android.view.accessibility.AccessibilityEvent
import android.view.inputmethod.EditorInfo
import android.view.inputmethod.InputMethodManager
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import androidx.core.content.res.ResourcesCompat
import com.syukron.academicplanner.DisplayScale
import com.syukron.academicplanner.MainActivity
import com.syukron.academicplanner.R
import com.syukron.academicplanner.alarm.AlarmFonts
import java.util.Calendar
import kotlin.math.roundToInt

/** Jendela kecil di atas layar utama untuk mencatat tugas tanpa membuka app. */
class QuickAddActivity : Activity() {
  private lateinit var data: WidgetData
  private lateinit var field: EditText
  private lateinit var error: TextView
  private lateinit var note: TextView
  private lateinit var chips: List<TextView>
  private lateinit var form: LinearLayout
  private lateinit var calendar: LinearLayout
  private var dark = false
  /** Tanggal tenggat; jamnya selalu 23:59 seperti bawaan form tugas. */
  private var day = WidgetData.dayOf(System.currentTimeMillis())
  private var choice = 1
  /** Yang sedang disorot di kalender, dan bulan yang dilihat (tanggal 1). */
  private var picked = day
  private var month: Calendar = Calendar.getInstance()

  override fun attachBaseContext(base: Context) = super.attachBaseContext(DisplayScale.wrap(base))

  override fun onCreate(state: Bundle?) {
    super.onCreate(state)
    val loaded = WidgetData.load(this)
    if (loaded == null || !loaded.canQuickAdd) {
      openApp("/?add=task")
      return
    }
    data = loaded
    dark = data.mode == "DARK" || (data.mode == "SYSTEM" && WidgetData.systemDark(this))
    choice = state?.getInt("choice") ?: 1
    day = state?.getString("day") ?: dayAhead(1)
    window.setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE or WindowManager.LayoutParams.SOFT_INPUT_STATE_VISIBLE)
    setContentView(layout())
    state?.getString("title")?.let(field::setText)
    showChoice()
    field.requestFocus()
  }

  override fun onSaveInstanceState(state: Bundle) {
    super.onSaveInstanceState(state)
    if (!::field.isInitialized) return
    state.putString("title", field.text.toString())
    state.putString("day", day)
    state.putInt("choice", choice)
  }

  // --- Isi ---

  private fun layout(): View {
    val kayo = 84
    form = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
    calendar = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      visibility = View.GONE
    }
    val card = FrameLayout(this).apply {
      background = shape(color("surface"), 26)
      setPadding(dp(20), dp(20), dp(20), dp(12))
      isClickable = true
      addView(form, FrameLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT))
      addView(calendar, FrameLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT))
    }
    form.addView(label(data.text("addTask"), 20f, "text", AlarmFonts.TITLE))

    field = EditText(this).apply {
      style(this, 16f, "text", AlarmFonts.MEDIUM)
      hint = data.text("quickHint")
      setHintTextColor(color("textMuted"))
      background = shape(color("surfaceSunken"), 16)
      setPadding(dp(16), dp(14), dp(16), dp(14))
      inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_CAP_SENTENCES
      filters = arrayOf(InputFilter.LengthFilter(120))
      imeOptions = EditorInfo.IME_ACTION_DONE
      highlightColor = faded("primary", 0x55)
      if (Build.VERSION.SDK_INT >= 29) textCursorDrawable?.setTint(color("primary"))
      setOnEditorActionListener { _, _, _ -> save(openAfter = false); true }
    }
    form.addView(field, row(top = 14))
    error = label(data.text("quickEmpty"), 13f, "danger", AlarmFonts.MEDIUM).apply { visibility = View.GONE }
    form.addView(error, row(top = 6))

    val names = listOf(data.text("today"), data.text("tomorrow"), data.text("quickPick"))
    chips = names.mapIndexed { i, name ->
      label(name, 14f, "text", AlarmFonts.SEMIBOLD).apply {
        gravity = Gravity.CENTER
        maxLines = 1
        minHeight = dp(44)
        setPadding(dp(8), 0, dp(8), 0)
        setOnClickListener { choose(i) }
      }
    }
    form.addView(label(data.text("quickDue"), 13f, "textMuted", AlarmFonts.MEDIUM), row(top = 16))
    form.addView(
      LinearLayout(this).apply {
        chips.forEachIndexed { i, chip ->
          addView(chip, LinearLayout.LayoutParams(0, WRAP_CONTENT, 1f).apply { if (i > 0) marginStart = dp(8) })
        }
      },
      row(top = 8),
    )
    note = label("", 13f, "textMuted", AlarmFonts.MEDIUM)
    form.addView(note, row(top = 8))

    form.addView(
      button(data.text("quickSave"), "onPrimary", color("primary")) { save(openAfter = false) },
      row(top = 16),
    )
    form.addView(button(data.text("quickMore"), "primary", 0) { save(openAfter = true) }, row(top = 4))

    // Kayo mengintip dari balik tepi atas kartu.
    val stage = FrameLayout(this).apply {
      setOnClickListener { finish() }
      addView(
        ImageView(context).apply {
          setImageBitmap(kayoBitmap(kayo))
          importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
        },
        FrameLayout.LayoutParams(dp(kayo), dp(kayo), Gravity.TOP or Gravity.END).apply { marginEnd = dp(22) },
      )
      addView(card, FrameLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT).apply { topMargin = dp(kayo - 20) })
    }
    return FrameLayout(this).apply {
      fitsSystemWindows = true
      setOnClickListener { finish() }
      addView(
        // Bisa digulir bila layarnya pendek, misalnya HP mendatar dengan keyboard terbuka.
        ScrollView(context).apply {
          isVerticalScrollBarEnabled = false
          addView(stage)
        },
        FrameLayout.LayoutParams(minOf(resources.displayMetrics.widthPixels - dp(32), dp(480)), WRAP_CONTENT, Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL)
          .apply { bottomMargin = dp(16) },
      )
    }
  }

  private fun kayoBitmap(size: Int): Bitmap {
    val px = dp(size)
    val bitmap = Bitmap.createBitmap(px, px, Bitmap.Config.ARGB_8888)
    val scale = px / size.toFloat()
    val canvas = Canvas(bitmap).apply { scale(scale, scale) }
    Pen(this, canvas, data, dark, scale).kayo("kayoEager", 0f, 0f, size.toFloat(), size.toFloat())
    return bitmap
  }

  // --- Tenggat ---

  private fun dayAhead(days: Int): String =
    WidgetData.dayOf(Calendar.getInstance().apply { add(Calendar.DAY_OF_MONTH, days) }.timeInMillis)

  private fun choose(index: Int) {
    if (index < 2) {
      choice = index
      day = dayAhead(index)
      showChoice()
      return
    }
    look(day)
    showCalendar(true)
  }

  // --- Kalender, isinya sama dengan `AppDateSheet` di app ---

  /** Sorot [date] dan tampilkan bulannya. */
  private fun look(date: String) {
    picked = date
    month = Calendar.getInstance().apply {
      timeInMillis = WidgetData.millisOf(date)
      set(Calendar.DAY_OF_MONTH, 1)
    }
    drawCalendar()
  }

  private fun showCalendar(open: Boolean) {
    val keyboard = getSystemService(Context.INPUT_METHOD_SERVICE) as InputMethodManager
    if (open) keyboard.hideSoftInputFromWindow(field.windowToken, 0)
    val (shown, hidden) = if (open) calendar to form else form to calendar
    hidden.visibility = View.GONE
    shown.visibility = View.VISIBLE
    shown.alpha = 0f
    shown.animate().alpha(1f).setDuration(160)
    if (!open) {
      field.requestFocus()
      keyboard.showSoftInput(field, InputMethodManager.SHOW_IMPLICIT)
    }
  }

  @Deprecated("Deprecated in Java")
  override fun onBackPressed() {
    if (::calendar.isInitialized && calendar.visibility == View.VISIBLE) showCalendar(false)
    else @Suppress("DEPRECATION") super.onBackPressed()
  }

  private fun drawCalendar() {
    val today = dayAhead(0)
    calendar.removeAllViews()
    calendar.addView(
      LinearLayout(this).apply {
        gravity = Gravity.CENTER_VERTICAL
        addView(label(data.text("quickPick"), 20f, "text", AlarmFonts.TITLE), LinearLayout.LayoutParams(0, WRAP_CONTENT, 1f))
        addView(
          label(data.text("today"), 14f, "textMuted", AlarmFonts.SEMIBOLD).apply {
            gravity = Gravity.CENTER
            minHeight = dp(44)
            setPadding(dp(12), 0, dp(12), 0)
            background = pressable(0, 22)
            setOnClickListener { look(today) }
          },
        )
      },
    )
    calendar.addView(
      LinearLayout(this).apply {
        gravity = Gravity.CENTER_VERTICAL
        // Bulan yang sudah lewat tidak punya tanggal yang bisa dipilih.
        addView(arrow("quickPrev", -1, WidgetData.dayOf(month.timeInMillis) > today))
        addView(
          label(data.monthTitle(month), 16f, "text", AlarmFonts.SEMIBOLD).apply { gravity = Gravity.CENTER },
          LinearLayout.LayoutParams(0, WRAP_CONTENT, 1f),
        )
        addView(arrow("quickNext", 1, true))
      },
    )
    calendar.addView(week { i -> label(data.weekdays[i], 12f, "textMuted", AlarmFonts.MEDIUM).apply { gravity = Gravity.CENTER } }, row(top = 4))

    val cursor = (month.clone() as Calendar).apply { add(Calendar.DAY_OF_MONTH, -((get(Calendar.DAY_OF_WEEK) + 5) % 7)) }
    // Selalu enam pekan, supaya tinggi kartu tidak berubah saat pindah bulan.
    repeat(6) { calendar.addView(week { dayCell(cursor, today) }, row(top = 4)) }

    calendar.addView(
      LinearLayout(this).apply {
        addView(button(data.text("quickCancel"), "text", color("surfaceSunken")) { showCalendar(false) }, LinearLayout.LayoutParams(0, WRAP_CONTENT, 1f))
        addView(
          button(data.text("quickPick"), "onPrimary", color("primary")) {
            day = picked
            choice = listOf(dayAhead(0), dayAhead(1)).indexOf(day).let { if (it < 0) 2 else it }
            showChoice()
            showCalendar(false)
          },
          LinearLayout.LayoutParams(0, WRAP_CONTENT, 1f).apply { marginStart = dp(10) },
        )
      },
      row(top = 14).apply { bottomMargin = dp(8) },
    )
  }

  /** Bentuk ikon Chevron yang dipakai `AppDateSheet`, dalam kotak 24. */
  private fun chevron(step: Int): Bitmap {
    val px = dp(20)
    val bitmap = Bitmap.createBitmap(px, px, Bitmap.Config.ARGB_8888)
    val path = Path().apply {
      moveTo(12f - 3f * step, 6f)
      lineTo(12f + 3f * step, 12f)
      lineTo(12f - 3f * step, 18f)
    }
    val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = this@QuickAddActivity.color("text")
      style = Paint.Style.STROKE
      strokeWidth = 2f
      strokeCap = Paint.Cap.ROUND
      strokeJoin = Paint.Join.ROUND
    }
    Canvas(bitmap).apply { scale(px / 24f, px / 24f) }.drawPath(path, paint)
    return bitmap
  }

  private fun week(cell: (Int) -> View) = LinearLayout(this).apply {
    repeat(7) { addView(cell(it), LinearLayout.LayoutParams(0, WRAP_CONTENT, 1f)) }
  }

  /** Satu tanggal, lalu [cursor] maju sehari. */
  private fun dayCell(cursor: Calendar, today: String): View {
    val date = WidgetData.dayOf(cursor.timeInMillis)
    val on = date == picked
    val past = date < today
    val inMonth = cursor.get(Calendar.MONTH) == month.get(Calendar.MONTH)
    val circle = label(cursor.get(Calendar.DAY_OF_MONTH).toString(), 15f, if (on) "onPrimary" else "text", AlarmFonts.MEDIUM).apply {
      gravity = Gravity.CENTER
      if (!on && (past || !inMonth)) alpha = OUTSIDE_ALPHA
      background = shape(if (on) color("primary") else 0, 20).apply { if (date == today) setStroke(dp(2), color("primary")) }
    }
    cursor.add(Calendar.DAY_OF_MONTH, 1)
    return FrameLayout(this).apply {
      addView(circle, FrameLayout.LayoutParams(dp(DAY_SIZE), dp(DAY_SIZE), Gravity.CENTER))
      contentDescription = data.dayName(date)
      isSelected = on
      isEnabled = !past
      if (!past) setOnClickListener { look(date) }
    }
  }

  private fun arrow(name: String, step: Int, enabled: Boolean) = ImageView(this).apply {
    setImageBitmap(chevron(step))
    scaleType = ImageView.ScaleType.CENTER
    layoutParams = LinearLayout.LayoutParams(dp(48), dp(48))
    contentDescription = data.text(name)
    background = pressable(0, 24)
    isEnabled = enabled
    alpha = if (enabled) 1f else OUTSIDE_ALPHA
    setOnClickListener {
      month.add(Calendar.MONTH, step)
      drawCalendar()
    }
  }

  private fun dueAt(): Long = Calendar.getInstance().run {
    timeInMillis = WidgetData.millisOf(day)
    set(Calendar.HOUR_OF_DAY, 23)
    set(Calendar.MINUTE, 59)
    timeInMillis
  }

  private fun showChoice() {
    chips.forEachIndexed { i, chip ->
      val on = i == choice
      chip.isSelected = on
      chip.background = pressable(color(if (on) "primary" else "surfaceSunken"), 22)
      chip.setTextColor(color(if (on) "onPrimary" else "text"))
    }
    chips[2].text = if (choice == 2) data.dayName(day) else data.text("quickPick")
    note.text = data.text(if (WidgetAdded.remindAt(dueAt()) > System.currentTimeMillis()) "quickNote" else "quickNoteLate")
  }

  // --- Simpan ---

  private fun save(openAfter: Boolean) {
    val title = field.text.toString().trim()
    if (title.isEmpty()) {
      if (openAfter) return openApp("/?add=task")
      error.visibility = View.VISIBLE
      error.sendAccessibilityEvent(AccessibilityEvent.TYPE_VIEW_FOCUSED)
      field.requestFocus()
      return
    }
    val id = WidgetAdded.add(this, title, dueAt())
    val app = applicationContext
    WidgetUpdater.run(null) { WidgetUpdater.updateAll(app) }
    KawalWidgetModule.notifyAdded()
    if (openAfter) return openApp("/task/$id")
    Toast.makeText(this, data.text("quickSaved"), Toast.LENGTH_SHORT).show()
    finish()
  }

  private fun openApp(path: String) {
    startActivity(
      Intent(Intent.ACTION_VIEW, Uri.parse("academicplanner://$path"), this, MainActivity::class.java)
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
    )
    finish()
  }

  // --- Alat ---

  private fun dp(v: Int) = (v * resources.displayMetrics.density).roundToInt()
  private fun color(key: String) = colorOf(data.colors(dark).getString(key))
  private fun faded(key: String, alpha: Int) = color(key) and 0xFFFFFF or (alpha shl 24)
  private fun row(top: Int) = LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT).apply { topMargin = dp(top) }

  private fun shape(fill: Int, radius: Int) = GradientDrawable().apply {
    setColor(fill)
    cornerRadius = dp(radius).toFloat()
  }

  private fun pressable(fill: Int, radius: Int) = RippleDrawable(
    ColorStateList.valueOf(faded("text", 0x22)),
    if (fill == 0) null else shape(fill, radius),
    shape(-1, radius),
  )

  private fun style(view: TextView, size: Float, fill: String, role: String) {
    view.typeface = AlarmFonts.typeface(this, role, size) ?: ResourcesCompat.getFont(
      this,
      when (role) {
        AlarmFonts.TITLE -> R.font.kawal_poppins_semibold
        AlarmFonts.SEMIBOLD -> R.font.kawal_dmsans_semibold
        else -> R.font.kawal_dmsans_medium
      },
    )
    view.setTextSize(TypedValue.COMPLEX_UNIT_SP, size)
    view.setTextColor(color(fill))
    view.includeFontPadding = false
  }

  private fun label(value: String, size: Float, fill: String, role: String) = TextView(this).apply {
    style(this, size, fill, role)
    text = value
  }

  private fun button(value: String, textColor: String, fill: Int, onClick: () -> Unit) =
    label(value, 15f, textColor, AlarmFonts.SEMIBOLD).apply {
      gravity = Gravity.CENTER
      minHeight = dp(48)
      background = pressable(fill, 24)
      setOnClickListener { onClick() }
    }

  private companion object {
    /** `form.day` dan `outsideDayOpacity` di tokens.ts. */
    const val DAY_SIZE = 40
    const val OUTSIDE_ALPHA = 0.45f
  }
}
