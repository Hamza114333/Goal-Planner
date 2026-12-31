package com.goalplanner.app

import android.annotation.SuppressLint
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        webView = WebView(this)
        setContentView(webView)

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            cacheMode = WebSettings.LOAD_DEFAULT
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            useWideViewPort = true
            loadWithOverviewMode = true
            userAgentString = "$userAgentString GoalPlannerAndroid/1.0"
        }

        webView.addJavascriptInterface(NativeBridge(), "GoalPlannerNative")

        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?
            ): Boolean {
                val uri = request?.url ?: return false
                val host = uri.host.orEmpty()
                return if (host == "goal-planner-smoky.vercel.app") {
                    false
                } else {
                    try {
                        startActivity(Intent(Intent.ACTION_VIEW, uri))
                    } catch (_: Exception) {
                        // ignore missing handler
                    }
                    true
                }
            }
        }
        webView.webChromeClient = WebChromeClient()

        val initialUrl = intent?.getStringExtra(EXTRA_URL) ?: WidgetDataStore.BASE_URL
        webView.loadUrl(initialUrl)

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack()) {
                    webView.goBack()
                } else {
                    isEnabled = false
                    onBackPressedDispatcher.onBackPressed()
                }
            }
        })
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        val url = intent.getStringExtra(EXTRA_URL)
        if (!url.isNullOrBlank()) {
            webView.loadUrl(url)
        }
    }

    override fun onPause() {
        super.onPause()
        DashboardWidgetProvider.triggerRefresh(this)
    }

    inner class NativeBridge {
        @JavascriptInterface
        fun isNativeAndroid(): Boolean = true

        @JavascriptInterface
        fun supportsPinWidget(): Boolean {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return false
            val manager = getSystemService(AppWidgetManager::class.java) ?: return false
            return manager.isRequestPinAppWidgetSupported
        }

        @JavascriptInterface
        fun pinDashboardWidget(): Boolean {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return false
            val manager = getSystemService(AppWidgetManager::class.java) ?: return false
            if (!manager.isRequestPinAppWidgetSupported) return false
            runOnUiThread {
                val provider = ComponentName(this@MainActivity, DashboardWidgetProvider::class.java)
                manager.requestPinAppWidget(provider, null, null)
            }
            return true
        }

        @JavascriptInterface
        fun refreshWidgets() {
            DashboardWidgetProvider.triggerRefresh(this@MainActivity)
        }

        @JavascriptInterface
        fun setApiToken(token: String?) {
            WidgetDataStore.saveApiToken(this@MainActivity, token.orEmpty())
            DashboardWidgetProvider.triggerRefresh(this@MainActivity)
        }

        @JavascriptInterface
        fun openExternal(url: String?) {
            if (url.isNullOrBlank()) return
            runOnUiThread {
                try {
                    startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
                } catch (_: Exception) {
                    // ignore invalid url
                }
            }
        }
    }

    companion object {
        const val EXTRA_URL = "extra_url"
    }
}
