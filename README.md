# 🚀 RonWeb Builder (Web2APK & AAB Generator)

Convert any Website URL or local HTML/ZIP bundle into an optimized, signed Android **APK & AAB** directly via **GitHub Pages + GitHub Actions**!

## ✨ Features Included
- **Dual Input Mode**: Supports both live Website URLs and local HTML / ZIP web bundles (`file:///android_asset/www/index.html`).
- **Dynamic Configuration**: Custom App Name, Package Name, Version Name/Code, Status/Navigation Bar Colors, Splash Screen, and JS toggle.
- **Auto Icon Generation**: Automatically generates all Android `mipmap` launcher icons (`mdpi`, `hdpi`, `xhdpi`, `xxhdpi`, `xxxhdpi`) from your uploaded PNG/JPG icon.
- **Full WebView Capabilities**:
  - `WebChromeClient` for File Uploads (`<input type="file">`) & Geolocation/Permissions.
  - `DownloadManager` integration for seamless file downloads.
  - Hardware Back-Button WebView history navigation.
  - Pull-to-Refresh & Custom Splash Screen.
- **Release Optimization**: R8 Code Minification (`isMinifyEnabled = true`), Resource Shrinking (`isShrinkResources = true`), ProGuard rules, Auto-Signing with Keystore, and SHA-256 Checksum generation.

---

## 🛠️ Setup Instructions

### 1. Create a GitHub Repository
1. Create a new repository on GitHub (e.g., `ronweb-builder`).
2. Upload all files from this ZIP to the root of your repository.

### 2. Enable GitHub Pages
1. Go to **Settings → Pages** in your GitHub repository.
2. Under **Build and deployment**, select **Deploy from a branch**.
3. Choose `main` branch and `/docs` folder, then click **Save**.

### 3. Configure GitHub Actions Permissions
1. Go to **Settings → Actions → General**.
2. Under **Workflow permissions**, select **Read and write permissions** and click **Save**.

### 4. Create a Fine-Grained Personal Access Token (PAT)
To trigger workflows from the web UI (or via your secure Cloudflare Worker proxy):
1. Go to **GitHub Settings → Developer settings → Personal access tokens → Fine-grained tokens**.
2. Select your `ronweb-builder` repository.
3. Grant **Actions: Read and write** and **Contents: Read and write** permissions.
4. *(Recommended for public deployments)* Deploy `cloudflare-worker/worker.js` to Cloudflare Workers and store your token as a secret (`GITHUB_TOKEN`) so your PAT is never exposed in frontend code!

### 5. Build Your First App!
1. Open your GitHub Pages URL (`https://<username>.github.io/ronweb-builder/`).
2. Enter your App Name, Package Name, URL (or upload HTML/ZIP), and App Icon.
3. Click **Build APK & AAB** and watch GitHub Actions compile and sign your release!
