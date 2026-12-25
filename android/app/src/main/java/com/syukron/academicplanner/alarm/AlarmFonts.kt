package com.syukron.academicplanner.alarm

import android.content.Context
import android.graphics.Typeface
import android.net.Uri
import java.io.File

/**
 * Font pilihan untuk layar alarm. Berkasnya disalin dari aset aplikasi ke filesDir, supaya tetap ada
 * saat alarm berbunyi sementara bagian JavaScript belum hidup. Kosong berarti memakai font bawaan.
 */
object AlarmFonts {
  const val TITLE = "title"
  const val MEDIUM = "medium"
  const val SEMIBOLD = "semibold"

  private fun dir(context: Context) = File(context.filesDir, "alarm_fonts")

  fun set(context: Context, uris: Map<String, String>, minSize: Float) {
    val dir = dir(context)
    dir.deleteRecursively()
    if (uris.values.any { it.isEmpty() }) return
    try {
      dir.mkdirs()
      File(dir, "min_size").writeText(minSize.toString())
      uris.forEach { (role, uri) ->
        File(requireNotNull(Uri.parse(uri).path)).copyTo(File(dir, "$role.ttf"), overwrite = true)
      }
    } catch (e: Exception) {
      // Sebagian saja tersalin akan tampak campur; lebih baik seluruhnya bawaan.
      dir.deleteRecursively()
      throw e
    }
  }

  fun typeface(context: Context, role: String, sizeSp: Float): Typeface? {
    // Teks isi yang terlalu kecil untuk font pilihan tetap memakai font bawaan.
    val minSize = File(dir(context), "min_size").takeIf { it.exists() }?.readText()?.toFloatOrNull() ?: 0f
    if (role != TITLE && sizeSp < minSize) return null
    val file = File(dir(context), "$role.ttf")
    if (!file.exists()) return null
    return try {
      Typeface.createFromFile(file)
    } catch (e: Exception) {
      null
    }
  }
}
