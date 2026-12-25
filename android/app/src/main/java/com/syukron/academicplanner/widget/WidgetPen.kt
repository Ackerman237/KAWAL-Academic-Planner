package com.syukron.academicplanner.widget

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.BitmapShader
import android.graphics.Canvas
import android.graphics.ColorMatrix
import android.graphics.ColorMatrixColorFilter
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.PorterDuff
import android.graphics.PorterDuffXfermode
import android.graphics.RectF
import android.graphics.Shader
import android.graphics.Typeface
import android.net.Uri
import android.text.Layout
import android.text.StaticLayout
import android.text.TextPaint
import android.text.TextUtils
import android.util.LruCache
import androidx.core.content.res.ResourcesCompat
import com.caverock.androidsvg.SVG
import com.syukron.academicplanner.R
import com.syukron.academicplanner.alarm.AlarmFonts
import org.json.JSONObject
import kotlin.math.ceil
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/** Bagian yang bisa diketuk. [action] alamat di app ("/tasks"), atau "done:<id>" untuk mencentang tugas. */
internal class Zone(val rect: RectF, val action: String, val label: String)

internal enum class Align { START, CENTER, END }

/**
 * Alat gambar widget. Semua ukuran dalam satuan rancangan; [w] dan [h] ukuran panel yang sedang digambar.
 * Widget digambar jadi satu gambar supaya font, warna, dan bingkai foto sama persis dengan app di semua versi Android.
 */
internal class Pen(private val context: Context, val canvas: Canvas, val data: WidgetData, val dark: Boolean, private val scale: Float) {
  val zones = mutableListOf<Zone>()
  var w = 0f
    private set
  var h = 0f
    private set
  private var originX = 0f
  private var originY = 0f

  private val colors = data.colors(dark)
  fun color(key: String): Int = colorOf(colors.getString(key))
  fun hero(key: String): Int = colorOf(data.hero.getString(key))
  /** Bidang samar di atas latar gelap: pil dan lingkaran di belakang Kayo. */
  val veil: Int get() = hero("text") and 0xFFFFFF or (0x1F shl 24)

  /** Panel bersudut bulat; isinya dipotong mengikuti sudutnya. */
  fun panel(x: Float, y: Float, width: Float, height: Float, fill: Int, draw: Pen.() -> Unit) {
    val before = floatArrayOf(w, h, originX, originY)
    canvas.save()
    canvas.translate(x, y)
    w = width
    h = height
    originX += x
    originY += y
    val box = RectF(0f, 0f, w, h)
    canvas.saveLayer(box, null)
    canvas.drawRect(box, Paint().apply { color = fill })
    draw()
    canvas.saveLayer(box, Paint().apply { xfermode = PorterDuffXfermode(PorterDuff.Mode.DST_IN) })
    canvas.drawRoundRect(box, RADIUS, RADIUS, Paint(Paint.ANTI_ALIAS_FLAG))
    canvas.restore()
    canvas.restore()
    canvas.restore()
    w = before[0]
    h = before[1]
    originX = before[2]
    originY = before[3]
  }

  /** Tanpa latar. */
  fun bare(width: Float, height: Float, draw: Pen.() -> Unit) {
    w = width
    h = height
    draw()
  }

  fun tap(x: Float, y: Float, width: Float, height: Float, action: String, label: String) {
    zones += Zone(RectF(originX + x, originY + y, originX + x + width, originY + y + height), action, label)
  }

  fun box(x: Float, y: Float, width: Float, height: Float, radius: Float, fill: Int) {
    canvas.drawRoundRect(RectF(x, y, x + width, y + height), radius, radius, Paint(Paint.ANTI_ALIAS_FLAG).apply { color = fill })
  }

  fun circle(cx: Float, cy: Float, r: Float, fill: Int, stroke: Float = 0f) {
    canvas.drawCircle(cx, cy, r, Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = fill
      if (stroke > 0) {
        style = Paint.Style.STROKE
        strokeWidth = stroke
      }
    })
  }

  // --- Tulisan ---

  private fun typeface(role: String, size: Float): Typeface? =
    AlarmFonts.typeface(context, role, size) ?: ResourcesCompat.getFont(
      context,
      when (role) {
        AlarmFonts.TITLE -> R.font.kawal_poppins_semibold
        AlarmFonts.SEMIBOLD -> R.font.kawal_dmsans_semibold
        else -> R.font.kawal_dmsans_medium
      },
    )

  private fun paint(role: String, size: Float, fill: Int) = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
    typeface = typeface(role, size)
    textSize = size
    color = fill
    // Ukurannya dibesarkan kanvas, jadi jarak hurufnya dihitung tanpa pembulatan.
    isSubpixelText = true
    isLinearText = true
  }

  fun widthOf(text: String, size: Float, role: String = AlarmFonts.MEDIUM): Float = paint(role, size, 0).measureText(text)

  /**
   * Tulis dan kembalikan tingginya. [anchor]: letak [y] pada tulisan, 0 tepi atas, 0,5 tengah, 1 tepi bawah.
   * Yang tidak muat dikecilkan dulu sampai [least] kali ukurannya, baru dipotong.
   */
  fun text(
    text: String,
    x: Float,
    y: Float,
    width: Float,
    size: Float,
    fill: Int,
    role: String = AlarmFonts.MEDIUM,
    align: Align = Align.START,
    lines: Int = 1,
    strike: Boolean = false,
    anchor: Float = 0f,
    least: Float = 0.84f,
  ): Float {
    if (text.isEmpty() || width <= 0) return 0f
    val paint = paint(role, size, fill)
    paint.isStrikeThruText = strike
    val room = ceil(width).toInt()
    fun lay(limit: Int) = StaticLayout.Builder.obtain(text, 0, text.length, paint, room)
      .setAlignment(
        when (align) {
          Align.START -> Layout.Alignment.ALIGN_NORMAL
          Align.CENTER -> Layout.Alignment.ALIGN_CENTER
          Align.END -> Layout.Alignment.ALIGN_OPPOSITE
        },
      )
      .setIncludePad(false)
      .setEllipsize(TextUtils.TruncateAt.END)
      .setMaxLines(limit)
      .build()
    val smallest = max(11f, size * least)
    // Kata yang lebih panjang dari barisnya dipecah di tengah; itu juga dihitung tidak muat.
    fun fits() = lay(Int.MAX_VALUE).lineCount <= lines && text.split(' ').all { paint.measureText(it) <= room }
    while (!fits() && paint.textSize > smallest) paint.textSize = max(smallest, paint.textSize - 0.5f)
    val layout = lay(lines)
    canvas.save()
    canvas.translate(x, y - layout.height * anchor)
    layout.draw(canvas)
    canvas.restore()
    return layout.height.toFloat()
  }

  /** Satu baris yang ditengahkan tegak lurus di [cy]. */
  fun line(text: String, x: Float, cy: Float, width: Float, size: Float, fill: Int, role: String = AlarmFonts.MEDIUM, align: Align = Align.START, strike: Boolean = false, least: Float = 0.84f) {
    text(text, x, cy, width, size, fill, role, align, 1, strike, 0.5f, least)
  }

  /** Pil setinggi [height]; mengembalikan lebarnya. [icon] SVG berwarna atau ikon garis. */
  fun pill(text: String, x: Float, y: Float, height: Float, size: Float, back: Int, fill: Int, icon: String? = null, maxWidth: Float = 400f, role: String = AlarmFonts.SEMIBOLD): Float {
    val mark = if (icon == null) 0f else height * 0.58f + 5f
    val pad = height * 0.4f
    val width = min(maxWidth, ceil(widthOf(text, size, role)) + 1 + pad * 2 + mark)
    box(x, y, width, height, height / 2, back)
    if (icon != null) svg(icon, x + pad - 1, y + height * 0.21f, height * 0.58f, height * 0.58f, fill)
    line(text, x + pad + mark, y + height / 2, width - pad * 2 - mark + 1, size, fill, role)
    return width
  }

  // --- Gambar ---

  /** SVG dimuatkan di kotaknya: di tengah, menempel ke bawah bila [bottom]. */
  fun svg(source: String, x: Float, y: Float, width: Float, height: Float, tint: Int = 0, bottom: Boolean = false, paint: Paint? = null) {
    if (source.isEmpty()) return
    val pxW = (width * scale).roundToInt()
    val pxH = (height * scale).roundToInt()
    if (pxW <= 0 || pxH <= 0) return
    val key = "${source.hashCode()}/${source.length}/$tint/$pxW/$pxH/$bottom"
    val bitmap = cache.get(key) ?: render(source, tint, pxW, pxH, bottom).also { cache.put(key, it) }
    canvas.drawBitmap(bitmap, null, RectF(x, y, x + width, y + height), paint ?: Paint(Paint.FILTER_BITMAP_FLAG))
  }

  private fun render(source: String, tint: Int, pxW: Int, pxH: Int, bottom: Boolean): Bitmap {
    val out = Bitmap.createBitmap(pxW, pxH, Bitmap.Config.ARGB_8888)
    val image = SVG.getFromString(source.replace("currentColor", String.format("#%06X", tint and 0xFFFFFF)))
    val view = image.documentViewBox ?: return out
    val fit = min(pxW / view.width(), pxH / view.height())
    val artW = view.width() * fit
    val artH = view.height() * fit
    image.setDocumentWidth("100%")
    image.setDocumentHeight("100%")
    val left = (pxW - artW) / 2
    val top = if (bottom) pxH - artH else (pxH - artH) / 2
    image.renderToCanvas(Canvas(out), RectF(left, top, left + artW, top + artH))
    return out
  }

  fun kayo(pose: String, x: Float, y: Float, width: Float, height: Float) = svg(data.art(pose), x, y, width, height, bottom = true)

  /** Foto (atau huruf depan nama) dengan bingkainya, muat di kotak selebar [size]. */
  fun face(x: Float, y: Float, size: Float, frame: JSONObject = data.profile.getJSONObject("frame"), locked: Boolean = false) {
    val unit = size / 100f
    val photo = frame.getDouble("photo").toFloat() * unit
    val left = x + frame.getDouble("left").toFloat() * unit
    val top = y + frame.getDouble("top").toFloat() * unit
    val layer = frame.getDouble("layer").toFloat() * unit
    val inset = (layer - photo) / 2
    val muted = Paint(Paint.FILTER_BITMAP_FLAG).apply {
      if (locked) {
        colorFilter = ColorMatrixColorFilter(ColorMatrix().apply { setSaturation(0f) })
        alpha = 130
      }
    }
    svg(frame.getString("back"), left - inset, top - inset, layer, layer, paint = muted)
    val circle = RectF(left, top, left + photo, top + photo)
    val picture = photo(data.profile.optString("photo"), (photo * scale).roundToInt())
    if (picture != null) {
      val fill = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
      val fit = photo / min(picture.width, picture.height)
      fill.shader = BitmapShader(picture, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP).apply {
        setLocalMatrix(Matrix().apply {
          setScale(fit, fit)
          postTranslate(left - (picture.width * fit - photo) / 2, top - (picture.height * fit - photo) / 2)
        })
      }
      if (locked) {
        fill.colorFilter = muted.colorFilter
        fill.alpha = muted.alpha
      }
      canvas.drawOval(circle, fill)
    } else {
      circle(circle.centerX(), circle.centerY(), photo / 2, color("primarySoft"))
      val initial = data.profile.optString("initial")
      if (initial.isEmpty()) svg(data.art("personal"), circle.centerX() - photo / 4, circle.centerY() - photo / 4, photo / 2, photo / 2, color("primary"))
      else line(initial, left, circle.centerY(), photo, photo * 0.42f, color("primary"), AlarmFonts.TITLE, Align.CENTER)
    }
    svg(frame.getString("front"), left - inset, top - inset, layer, layer, paint = muted)
  }

  /** Dikecilkan saat dibaca, supaya foto besar tidak memenuhi memori. */
  private fun photo(uri: String, px: Int): Bitmap? {
    if (uri.isEmpty()) return null
    val path = Uri.parse(uri).path ?: return null
    val key = "$path@$px"
    cache.get(key)?.let { return it }
    val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    BitmapFactory.decodeFile(path, bounds)
    var sample = 1
    while (min(bounds.outWidth, bounds.outHeight) / (sample * 2) >= px) sample *= 2
    return BitmapFactory.decodeFile(path, BitmapFactory.Options().apply { inSampleSize = sample })?.also { cache.put(key, it) }
  }

  companion object {
    const val RADIUS = 26f
    private val cache = object : LruCache<String, Bitmap>(12 * 1024 * 1024) {
      override fun sizeOf(key: String, value: Bitmap) = value.byteCount
    }
  }
}
