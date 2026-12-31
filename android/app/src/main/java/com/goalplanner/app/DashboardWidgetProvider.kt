package com.goalplanner.app

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews

class DashboardWidgetProvider : AppWidgetProvider() {

    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        val cached = WidgetDataStore.loadCachedSummary(context)
        for (id in appWidgetIds) {
            renderWidget(context, appWidgetManager, id, cached)
        }
        val pendingResult = goAsync()
        Thread {
            try {
                val fresh = WidgetDataStore.fetchAndCacheSummary(context)
                for (id in appWidgetIds) {
                    renderWidget(context, appWidgetManager, id, fresh)
                }
            } finally {
                pendingResult.finish()
            }
        }.start()
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        if (intent.action == ACTION_REFRESH_WIDGET) {
            val manager = AppWidgetManager.getInstance(context)
            val ids = manager.getAppWidgetIds(
                ComponentName(context, DashboardWidgetProvider::class.java)
            )
            if (ids.isEmpty()) return

            val pendingResult = goAsync()
            Thread {
                try {
                    val fresh = WidgetDataStore.fetchAndCacheSummary(context)
                    for (id in ids) {
                        renderWidget(context, manager, id, fresh)
                    }
                } finally {
                    pendingResult.finish()
                }
            }.start()
        }
    }

    companion object {
        const val ACTION_REFRESH_WIDGET = "com.goalplanner.app.ACTION_REFRESH_WIDGET"

        fun triggerRefresh(context: Context) {
            val intent = Intent(context, DashboardWidgetProvider::class.java).apply {
                action = ACTION_REFRESH_WIDGET
            }
            context.sendBroadcast(intent)
        }

        private fun renderWidget(
            context: Context,
            manager: AppWidgetManager,
            widgetId: Int,
            summary: DashboardSummary
        ) {
            val views = RemoteViews(context.packageName, R.layout.widget_dashboard)

            views.setTextViewText(R.id.widget_overall_pct, "${summary.overallPercent}%")
            views.setProgressBar(R.id.widget_overall_bar, 100, summary.overallPercent, false)

            views.setTextViewText(R.id.widget_prayers_val, "${summary.prayersPercent}%")
            views.setTextViewText(
                R.id.widget_prayers_sub,
                "${summary.prayerDaysLogged}d · ${summary.jamaahCount}J"
            )

            views.setTextViewText(
                R.id.widget_hifz_val,
                "${summary.hifzPages}/${summary.hifzTotal}"
            )
            views.setTextViewText(R.id.widget_hifz_sub, "${summary.hifzPercent}%")

            views.setTextViewText(
                R.id.widget_books_val,
                "${summary.booksCompleted}/${summary.booksTotal}"
            )
            views.setTextViewText(R.id.widget_books_sub, "${summary.pagesRead}p read")

            views.setTextViewText(R.id.widget_weight_val, summary.weightCurrentText)
            views.setTextViewText(R.id.widget_weight_sub, summary.weightTargetText)

            views.setTextViewText(R.id.widget_updated_at, summary.updatedLabel)

            // Open main dashboard on card tap
            val openIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
                putExtra(MainActivity.EXTRA_URL, WidgetDataStore.BASE_URL)
            }
            val openPending = PendingIntent.getActivity(
                context,
                100,
                openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widget_root, openPending)

            // Open step-by-step daily check-in wizard directly
            val checkInIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
                putExtra(MainActivity.EXTRA_URL, "${WidgetDataStore.BASE_URL}/?checkin=1")
            }
            val checkInPending = PendingIntent.getActivity(
                context,
                101,
                checkInIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widget_checkin_btn, checkInPending)

            // Live refresh button
            val refreshIntent = Intent(context, DashboardWidgetProvider::class.java).apply {
                action = ACTION_REFRESH_WIDGET
            }
            val refreshPending = PendingIntent.getBroadcast(
                context,
                102,
                refreshIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widget_refresh_btn, refreshPending)

            manager.updateAppWidget(widgetId, views)
        }
    }
}
