# Keep JavascriptInterface bridge methods
-keepclassmembers class com.goalplanner.app.MainActivity$NativeBridge {
    @android.webkit.JavascriptInterface <methods>;
}
