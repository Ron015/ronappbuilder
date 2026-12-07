import os
import json
import base64
import shutil
import zipfile
from io import BytesIO
from PIL import Image

def main():
    config_b64 = os.environ.get("CONFIG_JSON", "")
    if not config_b64:
        raise ValueError("CONFIG_JSON input is missing!")

    config = json.loads(base64.b64decode(config_b64).decode("utf-8"))

    app_name = config.get("appName", "RonWeb App")
    package_name = config.get("packageName", "com.ronweb.webapp")
    mode = config.get("mode", "url")  # 'url' or 'html'
    target_url = config.get("websiteUrl", "https://example.com")
    status_color = config.get("statusBarColor", "#0F172A")
    nav_color = config.get("navBarColor", "#0F172A")
    splash_bg = config.get("splashBgColor", "#0F172A")
    splash_duration = int(config.get("splashDuration", 1500))
    enable_js = bool(config.get("enableJs", True))
    enable_zoom = bool(config.get("enableZoom", False))
    pull_refresh = bool(config.get("pullToRefresh", True))
    minify_enabled = bool(config.get("minifyEnabled", True))
    shrink_resources = bool(config.get("shrinkResources", True))

    base_dir = "android-template"
    app_dir = os.path.join(base_dir, "app")
    res_dir = os.path.join(app_dir, "src", "main", "res")
    assets_www_dir = os.path.join(app_dir, "src", "main", "assets", "www")

    # 1. Update build.gradle.kts with dynamic package, R8 minify & resource shrinking
    gradle_path = os.path.join(app_dir, "build.gradle.kts")
    with open(gradle_path, "r", encoding="utf-8") as f:
        gradle_content = f.read()

    gradle_content = gradle_content.replace("com.ronweb.template", package_name)
    gradle_content = gradle_content.replace("MINIFY_PLACEHOLDER", "true" if minify_enabled else "false")
    gradle_content = gradle_content.replace("SHRINK_PLACEHOLDER", "true" if shrink_resources else "false")

    with open(gradle_path, "w", encoding="utf-8") as f:
        f.write(gradle_content)

    # 2. Update strings.xml & colors.xml
    strings_path = os.path.join(res_dir, "values", "strings.xml")
    with open(strings_path, "w", encoding="utf-8") as f:
        f.write(f'''<resources>
    <string name="app_name">{app_name}</string>
</resources>
''')

    colors_path = os.path.join(res_dir, "values", "colors.xml")
    with open(colors_path, "w", encoding="utf-8") as f:
        f.write(f'''<resources>
    <color name="status_bar_color">{status_color}</color>
    <color name="nav_bar_color">{nav_color}</color>
    <color name="splash_bg_color">{splash_bg}</color>
    <color name="white">#FFFFFF</color>
</resources>
''')

    # 3. Handle HTML/ZIP Assets or Live URL
    os.makedirs(assets_www_dir, exist_ok=True)
    asset_zip_b64 = os.environ.get("ASSET_ZIP_B64", "").strip()
    if mode == "html" and asset_zip_b64:
        raw_bytes = base64.b64decode(asset_zip_b64)
        # Check if ZIP or single HTML
        if raw_bytes[:4] == b'PK\x03\x04':
            with zipfile.ZipFile(BytesIO(raw_bytes)) as zf:
                zf.extractall(assets_www_dir)
        else:
            with open(os.path.join(assets_www_dir, "index.html"), "wb") as hf:
                hf.write(raw_bytes)
        final_url = "file:///android_asset/www/index.html"
    else:
        final_url = target_url

    # 4. Generate AppConfig.java inside dynamic package folder
    pkg_rel_path = os.path.join(*package_name.split("."))
    java_src_dir = os.path.join(app_dir, "src", "main", "java", pkg_rel_path)
    os.makedirs(java_src_dir, exist_ok=True)

    # Move MainActivity.java to new package directory & update package declaration
    old_main = os.path.join(app_dir, "src", "main", "java", "com", "ronweb", "template", "MainActivity.java")
    new_main = os.path.join(java_src_dir, "MainActivity.java")
    with open(old_main, "r", encoding="utf-8") as f:
        main_code = f.read()
    main_code = main_code.replace("package com.ronweb.template;", f"package {package_name};")
    with open(new_main, "w", encoding="utf-8") as f:
        f.write(main_code)

    if os.path.abspath(old_main) != os.path.abspath(new_main):
        os.remove(old_main)

    app_config_java = f'''package {package_name};

public class AppConfig {{
    public static final String TARGET_URL = "{final_url}";
    public static final boolean ENABLE_JS = {"true" if enable_js else "false"};
    public static final boolean ENABLE_ZOOM = {"true" if enable_zoom else "false"};
    public static final boolean PULL_TO_REFRESH = {"true" if pull_refresh else "false"};
    public static final int SPLASH_DURATION_MS = {splash_duration};
}}
'''
    with open(os.path.join(java_src_dir, "AppConfig.java"), "w", encoding="utf-8") as f:
        f.write(app_config_java)

    # 5. Generate Launcher Icons across all mipmap densities
    icon_b64 = os.environ.get("ICON_B64", "").strip()
    if icon_b64:
        if "," in icon_b64:
            icon_b64 = icon_b64.split(",", 1)[1]
        img = Image.open(BytesIO(base64.b64decode(icon_b64))).convert("RGBA")
    else:
        img = Image.new("RGBA", (512, 512), (59, 130, 246, 255))

    densities = {
        "mipmap-mdpi": 48,
        "mipmap-hdpi": 72,
        "mipmap-xhdpi": 96,
        "mipmap-xxhdpi": 144,
        "mipmap-xxxhdpi": 192,
    }
    for folder, size in densities.items():
        out_folder = os.path.join(res_dir, folder)
        os.makedirs(out_folder, exist_ok=True)
        resized = img.resize((size, size), Image.Resampling.LANCZOS)
        resized.save(os.path.join(out_folder, "ic_launcher.png"), "PNG")
        resized.save(os.path.join(out_folder, "ic_launcher_round.png"), "PNG")

    # Also save splash logo in drawable
    drawable_dir = os.path.join(res_dir, "drawable")
    os.makedirs(drawable_dir, exist_ok=True)
    img.resize((256, 256), Image.Resampling.LANCZOS).save(os.path.join(drawable_dir, "splash_logo.png"), "PNG")

    print(f"Successfully configured {app_name} ({package_name}) -> {final_url}")

if __name__ == "__main__":
    main()
