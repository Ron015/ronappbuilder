# Keep AppConfig and MainActivity WebView interfaces
-keep class **.AppConfig { *; }
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keepattributes *Annotation*
-keepattributes JavascriptInterface
