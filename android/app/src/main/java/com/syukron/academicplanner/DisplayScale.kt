package com.syukron.academicplanner

import android.content.Context
import android.content.res.Configuration
import kotlin.math.roundToInt

/**
 * Menyamakan skala tampilan di berbagai DPI. Di ponsel yang lebarnya jauh di atas desain (misalnya
 * karena "zoom layar" diperkecil), seluruh aplikasi diperbesar sampai selebar ponsel biasa.
 * Ukuran huruf sistem tetap berlaku. Ponsel biasa dan tablet tidak diubah.
 */
object DisplayScale {
  private const val TARGET_WIDTH_DP = 411
  private const val MAX_PHONE_WIDTH_DP = 430
  private const val TABLET_WIDTH_DP = 600

  fun wrap(base: Context): Context {
    val current = base.resources.configuration
    val width = current.smallestScreenWidthDp
    if (width <= MAX_PHONE_WIDTH_DP || width >= TABLET_WIDTH_DP) return base
    val override = Configuration()
    override.fontScale = 0f // 0 = ikut pengaturan sistem
    override.densityDpi = (current.densityDpi * width.toFloat() / TARGET_WIDTH_DP).roundToInt()
    return base.createConfigurationContext(override)
  }
}
