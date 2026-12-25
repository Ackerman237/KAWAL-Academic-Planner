package com.syukron.academicplanner.widget

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.os.Bundle

/**
 * Semua widget KAWAL. [key] sama dengan `WidgetKind` di `src/domain/widget.ts`; [width] dan [height] adalah
 * ukuran rancangan dalam dp, yang lalu dibesarkan atau dikecilkan mengikuti ukuran di layar utama.
 */
enum class WidgetKind(val key: String, val provider: Class<out KawalWidget>, val width: Float, val height: Float) {
  NEXT("next", NextWidget::class.java, 320f, 152f),
  TODAY("today", TodayWidget::class.java, 320f, 236f),
  MINI("mini", MiniWidget::class.java, 152f, 152f),
  TASKS("tasks", TasksWidget::class.java, 320f, 152f),
  TASK_KAYO("taskKayo", TaskKayoWidget::class.java, 152f, 152f),
  CARD("card", CardWidget::class.java, 320f, 152f),
  GREETING("greeting", GreetingWidget::class.java, 320f, 152f),
  NEXT_FRAME("nextFrame", NextFrameWidget::class.java, 320f, 152f),
  PHOTO("photo", PhotoWidget::class.java, 152f, 152f),
  STREAK("streak", StreakWidget::class.java, 152f, 152f),
  STREAK_WEEK("streakWeek", StreakWeekWidget::class.java, 320f, 152f),
  ADD_KAYO("addKayo", AddKayoWidget::class.java, 320f, 76f),
  ADD_ROW("addRow", AddRowWidget::class.java, 320f, 76f),
  ADD_TASK("addTask", AddTaskWidget::class.java, 320f, 76f),
  SUMMARY("summary", SummaryWidget::class.java, 320f, 236f),
  NEXT_ADD("nextAdd", NextAddWidget::class.java, 320f, 236f);

  companion object {
    fun of(key: String): WidgetKind? = entries.firstOrNull { it.key == key }
  }
}

/** Satu kelas per widget karena Android membedakannya lewat nama kelas. */
abstract class KawalWidget : AppWidgetProvider() {
  private val kind get() = WidgetKind.entries.first { it.provider == javaClass }

  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    val pending = goAsync()
    WidgetUpdater.run(pending) {
      WidgetUpdater.update(context, kind, ids)
      WidgetUpdater.scheduleNext(context)
    }
  }

  override fun onAppWidgetOptionsChanged(context: Context, manager: AppWidgetManager, id: Int, options: Bundle?) {
    val pending = goAsync()
    WidgetUpdater.run(pending) { WidgetUpdater.update(context, kind, intArrayOf(id)) }
  }
}

class NextWidget : KawalWidget()
class TodayWidget : KawalWidget()
class MiniWidget : KawalWidget()
class TasksWidget : KawalWidget()
class TaskKayoWidget : KawalWidget()
class CardWidget : KawalWidget()
class GreetingWidget : KawalWidget()
class NextFrameWidget : KawalWidget()
class PhotoWidget : KawalWidget()
class StreakWidget : KawalWidget()
class StreakWeekWidget : KawalWidget()
class AddKayoWidget : KawalWidget()
class AddRowWidget : KawalWidget()
class AddTaskWidget : KawalWidget()
class SummaryWidget : KawalWidget()
class NextAddWidget : KawalWidget()
