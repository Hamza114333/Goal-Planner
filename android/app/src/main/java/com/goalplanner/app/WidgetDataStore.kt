package com.goalplanner.app

import android.content.Context
import org.json.JSONObject
import java.io.BufferedReader
import java.io.InputStreamReader
import java.net.HttpURLConnection
import java.net.URL
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

data class DashboardSummary(
    val overallPercent: Int = 0,
    val prayersPercent: Int = 0,
    val prayerDaysLogged: Int = 0,
    val jamaahCount: Int = 0,
    val hifzPages: Int = 0,
    val hifzTotal: Int = 180,
    val hifzPercent: Int = 0,
    val booksCompleted: Int = 0,
    val booksTotal: Int = 12,
    val pagesRead: Int = 0,
    val weightCurrentText: String = "-- kg",
    val weightTargetText: String = "Goal 75 kg",
    val updatedLabel: String = "Tap ↻ to sync",
    val errorHint: String? = null
)

object WidgetDataStore {
    const val BASE_URL = "https://goal-planner-smoky.vercel.app"
    private const val WIDGET_ENDPOINT = "$BASE_URL/api/widget"
    private const val PREFS = "goal_planner_widget_prefs"
    private const val KEY_SUMMARY_JSON = "summary_json"
    private const val KEY_UPDATED_AT = "updated_at_label"
    private const val KEY_API_TOKEN = "api_token"

    fun saveApiToken(context: Context, token: String) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_API_TOKEN, token.trim())
            .apply()
    }

    fun getApiToken(context: Context): String {
        return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .getString(KEY_API_TOKEN, "")
            ?.trim()
            .orEmpty()
    }

    fun loadCachedSummary(context: Context): DashboardSummary {
        val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val raw = prefs.getString(KEY_SUMMARY_JSON, null) ?: return DashboardSummary()
        val updatedLabel = prefs.getString(KEY_UPDATED_AT, "Saved") ?: "Saved"
        return parseSummary(raw, updatedLabel)
    }

    fun fetchAndCacheSummary(context: Context): DashboardSummary {
        var connection: HttpURLConnection? = null
        return try {
            val url = URL(WIDGET_ENDPOINT)
            connection = (url.openConnection() as HttpURLConnection).apply {
                requestMethod = "GET"
                connectTimeout = 8000
                readTimeout = 8000
                setRequestProperty("Accept", "application/json")
                setRequestProperty("Cache-Control", "no-cache")
                val token = getApiToken(context)
                if (token.isNotEmpty()) {
                    setRequestProperty("Authorization", "Bearer $token")
                }
            }

            val code = connection.responseCode
            if (code == 401) {
                return loadCachedSummary(context).copy(
                    updatedLabel = "Token needed",
                    errorHint = "Set API token in Settings"
                )
            }
            if (code !in 200..299) {
                return loadCachedSummary(context).copy(updatedLabel = "Offline ($code)")
            }

            val body = BufferedReader(InputStreamReader(connection.inputStream)).use { it.readText() }
            val root = JSONObject(body)
            val summaryObj = root.optJSONObject("summary") ?: return loadCachedSummary(context)
            val rawSummary = summaryObj.toString()
            val timeLabel = "Synced " + SimpleDateFormat("HH:mm", Locale.getDefault()).format(Date())

            context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                .edit()
                .putString(KEY_SUMMARY_JSON, rawSummary)
                .putString(KEY_UPDATED_AT, timeLabel)
                .apply()

            parseSummary(rawSummary, timeLabel)
        } catch (_: Exception) {
            loadCachedSummary(context).copy(updatedLabel = "Offline")
        } finally {
            connection?.disconnect()
        }
    }

    private fun parseSummary(raw: String, updatedLabel: String): DashboardSummary {
        return try {
            val obj = JSONObject(raw)
            val currentKg = if (obj.isNull("weightCurrentKg")) {
                "-- kg"
            } else {
                val valNum = obj.optDouble("weightCurrentKg", Double.NaN)
                if (valNum.isNaN()) "-- kg" else String.format(Locale.getDefault(), "%.1f kg", valNum)
            }
            val targetKg = obj.optDouble("weightTargetKg", 75.0)
            val targetText = String.format(Locale.getDefault(), "Goal %.0f kg", targetKg)

            DashboardSummary(
                overallPercent = obj.optInt("overallPercent", 0).coerceIn(0, 100),
                prayersPercent = obj.optInt("prayersPercent", 0).coerceIn(0, 100),
                prayerDaysLogged = obj.optInt("prayerDaysLogged", 0),
                jamaahCount = obj.optInt("jamaahCount", 0),
                hifzPages = obj.optInt("hifzPages", 0),
                hifzTotal = obj.optInt("hifzTotal", 180),
                hifzPercent = obj.optInt("hifzPercent", 0).coerceIn(0, 100),
                booksCompleted = obj.optInt("booksCompleted", 0),
                booksTotal = obj.optInt("booksTotal", 12),
                pagesRead = obj.optInt("pagesRead", 0),
                weightCurrentText = currentKg,
                weightTargetText = targetText,
                updatedLabel = updatedLabel
            )
        } catch (_: Exception) {
            DashboardSummary(updatedLabel = updatedLabel)
        }
    }
}
