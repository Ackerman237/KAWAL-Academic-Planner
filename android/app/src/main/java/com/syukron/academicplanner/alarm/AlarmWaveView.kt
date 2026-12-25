package com.syukron.academicplanner.alarm

import android.content.Context
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.drawable.Drawable
import android.view.View
import androidx.core.content.ContextCompat
import com.syukron.academicplanner.R
import kotlin.math.min

/** Tiga gelombang statis dengan ikon di lingkaran kuning (24:9648). */
class AlarmWaveView(context: Context, private val icon: Drawable?) : View(context) {
  private val paint = Paint(Paint.ANTI_ALIAS_FLAG)

  override fun onDraw(canvas: Canvas) {
    val density = resources.displayMetrics.density
    // Di layar pendek seluruh gambar ikut mengecil supaya tidak menimpa jam.
    val scale = min(1f, height / (WAVE_HEIGHT * density))
    val unit = density * scale
    val x = width / 2f
    val y = height / 2f
    val wave = ContextCompat.getColor(context, R.color.kawal_alarm_text)
    for ((size, alpha) in WAVES) {
      paint.color = wave
      paint.alpha = (alpha * 255).toInt()
      canvas.drawCircle(x, y, size / 2 * unit, paint)
    }
    paint.color = ContextCompat.getColor(context, R.color.kawal_alarm_accent)
    paint.alpha = 255
    canvas.drawCircle(x, y, CENTER / 2 * unit, paint)
    icon?.let {
      val half = (ICON / 2 * unit).toInt()
      it.setBounds(x.toInt() - half, y.toInt() - half, x.toInt() + half, y.toInt() + half)
      it.draw(canvas)
    }
  }

  private companion object {
    val WAVES = listOf(420f to 0.06f, 308f to 0.10f, 200f to 0.16f)
    const val CENTER = 96f
    const val ICON = 44f
    const val WAVE_HEIGHT = 380f
  }
}
