package com.syukron.academicplanner

import android.os.Handler
import android.os.Looper
import android.os.Process
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

/**
 * Menutup aplikasi sepenuhnya (activity + proses) agar JavaScript dimuat ulang
 * dari awal saat pengguna membukanya lagi. Dipakai setelah mengganti tema,
 * karena palet warna dibaca sekali saat aplikasi dibuka.
 */
class AppControlModule(reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = "AppControl"

  @ReactMethod
  fun exitApp() {
    currentActivity?.finishAffinity()
    // Beri waktu singkat agar activity tertutup rapi, lalu matikan proses
    // sehingga runtime JS (dan token tema lama) benar-benar dibuang.
    Handler(Looper.getMainLooper()).postDelayed({ Process.killProcess(Process.myPid()) }, 200)
  }
}
