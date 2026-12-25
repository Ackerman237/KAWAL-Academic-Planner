package com.syukron.academicplanner.widget

import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.os.Build
import android.os.Bundle
import android.util.SizeF
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.modules.core.DeviceEventManagerModule
import org.json.JSONArray
import org.json.JSONObject
import java.lang.ref.WeakReference

class KawalWidgetModule(private val context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
  override fun getName(): String = "KawalWidget"

  init {
    current = WeakReference(context)
  }

  private fun work(promise: Promise, block: () -> Any?) = WidgetUpdater.run(null) {
    try {
      promise.resolve(block())
    } catch (e: Exception) {
      promise.reject("E_WIDGET", e)
    }
  }

  @ReactMethod
  fun publish(snapshot: String, promise: Promise) = work(promise) {
    WidgetData.save(context, snapshot)
    WidgetUpdater.updateAll(context)
    true
  }

  @ReactMethod(isBlockingSynchronousMethod = true)
  fun readDone(): String {
    val list = JSONArray()
    WidgetDone.all(context).forEach { (id, entry) -> list.put(JSONObject().put("id", id).put("at", entry.at)) }
    return list.toString()
  }

  @ReactMethod(isBlockingSynchronousMethod = true)
  fun readAdded(): String = JSONArray(WidgetAdded.all(context)).toString()

  @ReactMethod
  fun clearAdded(ids: ReadableArray, promise: Promise) = work(promise) {
    WidgetAdded.clear(context, (0 until ids.size()).mapNotNull { ids.getString(it) })
    WidgetUpdater.updateAll(context)
    true
  }

  @ReactMethod
  fun clearDone(ids: ReadableArray, promise: Promise) = work(promise) {
    WidgetDone.clear(context, (0 until ids.size()).mapNotNull { ids.getString(it) })
    WidgetUpdater.updateAll(context)
    true
  }

  @ReactMethod
  fun preview(kind: String, dark: Boolean, promise: Promise) = work(promise) {
    WidgetKind.of(kind)?.let { WidgetUpdater.preview(context, it, dark) }
  }

  private fun canPinNow() =
    Build.VERSION.SDK_INT >= 26 && AppWidgetManager.getInstance(context).isRequestPinAppWidgetSupported

  @ReactMethod
  fun canPin(promise: Promise) = work(promise) { canPinNow() }

  @ReactMethod
  fun pin(kind: String, promise: Promise) = work(promise) {
    val widget = WidgetKind.of(kind)
    if (widget == null || Build.VERSION.SDK_INT < 26 || !canPinNow()) false
    else {
      val data = WidgetData.load(context)
      val extras = data?.let {
        Bundle().apply {
          putParcelable(
            AppWidgetManager.EXTRA_APPWIDGET_PREVIEW,
            WidgetUpdater.views(context, widget, it, listOf(SizeF(widget.width, widget.height))),
          )
        }
      }
      AppWidgetManager.getInstance(context).requestPinAppWidget(ComponentName(context, widget.provider), extras, null)
    }
  }

  @ReactMethod
  fun placed(promise: Promise) = work(promise) {
    Arguments.createArray().apply {
      WidgetKind.entries.filter { WidgetUpdater.ids(context, it).isNotEmpty() }.forEach { pushString(it.key) }
    }
  }

  companion object {
    private const val EVENT_ADDED = "KawalWidgetAdded"
    private var current = WeakReference<ReactApplicationContext>(null)

    /** Android 12 ke atas berganti sendiri karena widget menyimpan kedua warnanya. */
    fun onSystemModeChanged(app: Context) {
      if (Build.VERSION.SDK_INT < 31) WidgetUpdater.run(null) { WidgetUpdater.updateAll(app) }
    }

    /** Bila app masih hidup di latar belakang, tugas baru langsung dimasukkan tanpa menunggu dibuka. */
    fun notifyAdded() {
      current.get()?.takeIf { it.hasActiveReactInstance() }
        ?.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
        ?.emit(EVENT_ADDED, null)
    }
  }
}
