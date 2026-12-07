let currentMode = "url";
let iconBase64 = "";
let assetZipBase64 = "";

// Elements
const tabUrl = document.getElementById("tabUrl");
const tabHtml = document.getElementById("tabHtml");
const urlInputBox = document.getElementById("urlInputBox");
const htmlInputBox = document.getElementById("htmlInputBox");
const statusLog = document.getElementById("statusLog");

// Restore saved repo details
document.getElementById("ghOwner").value = localStorage.getItem("rw_owner") || "";
document.getElementById("ghRepo").value = localStorage.getItem("rw_repo") || "";
document.getElementById("ghAuth").value = localStorage.getItem("rw_auth") || "";

function logMsg(msg, type = "info") {
  const colors = {
    info: "text-slate-300",
    success: "text-emerald-400",
    error: "text-rose-400",
    warn: "text-amber-400"
  };
  const line = document.createElement("div");
  line.className = colors[type] || colors.info;
  line.textContent = `[${new Date().toLocaleTimeString()}] ${msg}`;
  statusLog.prepend(line);
}

// Mode Switcher
tabUrl.addEventListener("click", () => {
  currentMode = "url";
  tabUrl.className = "py-2 px-3 rounded-lg text-xs font-semibold bg-blue-600 text-white transition";
  tabHtml.className = "py-2 px-3 rounded-lg text-xs font-semibold text-slate-400 hover:text-white transition";
  urlInputBox.classList.remove("hidden");
  htmlInputBox.classList.add("hidden");
  document.getElementById("previewUrlText").textContent = document.getElementById("websiteUrl").value;
});

tabHtml.addEventListener("click", () => {
  currentMode = "html";
  tabHtml.className = "py-2 px-3 rounded-lg text-xs font-semibold bg-blue-600 text-white transition";
  tabUrl.className = "py-2 px-3 rounded-lg text-xs font-semibold text-slate-400 hover:text-white transition";
  htmlInputBox.classList.remove("hidden");
  urlInputBox.classList.add("hidden");
  document.getElementById("previewUrlText").textContent = "file:///android_asset/www/index.html";
});

// Live Preview Listeners
document.getElementById("appName").addEventListener("input", (e) => {
  document.getElementById("previewAppName").textContent = e.target.value || "My Web App";
});
document.getElementById("websiteUrl").addEventListener("input", (e) => {
  if (currentMode === "url") {
    document.getElementById("previewUrlText").textContent = e.target.value;
  }
});
document.getElementById("statusBarColor").addEventListener("input", (e) => {
  document.getElementById("previewStatusBar").style.backgroundColor = e.target.value;
});
document.getElementById("navBarColor").addEventListener("input", (e) => {
  document.getElementById("previewNavBar").style.backgroundColor = e.target.value;
});

// Handle Icon Upload & Resize on Client to stay well within GitHub Dispatch payload limits
document.getElementById("appIconInput").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 192;
      canvas.height = 192;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, 192, 192);
      iconBase64 = canvas.toDataURL("image/png");
      document.getElementById("previewIcon").src = iconBase64;
      logMsg("App icon loaded & optimized for launcher generation.", "success");
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
});

// Handle HTML / ZIP File Upload
document.getElementById("webAssetFile").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  if (file.size > 48000) {
    logMsg("Warning: File exceeds 48KB GitHub workflow_dispatch limit. Consider hosting assets externally.", "warn");
  }
  const reader = new FileReader();
  reader.onload = (ev) => {
    const base64 = ev.target.result.split(",")[1];
    assetZipBase64 = base64;
    logMsg(`Loaded ${file.name} (${Math.round(file.size / 1024)} KB)`, "success");
  };
  reader.readAsDataURL(file);
});

// Trigger Build
document.getElementById("buildBtn").addEventListener("click", async () => {
  const owner = document.getElementById("ghOwner").value.trim();
  const repo = document.getElementById("ghRepo").value.trim();
  const auth = document.getElementById("ghAuth").value.trim();

  if (!owner || !repo || !auth) {
    logMsg("Please enter GitHub Owner, Repo Name, and PAT Token / Worker URL.", "error");
    return;
  }

  localStorage.setItem("rw_owner", owner);
  localStorage.setItem("rw_repo", repo);
  localStorage.setItem("rw_auth", auth);

  const configObj = {
    appName: document.getElementById("appName").value.trim() || "RonWeb App",
    packageName: document.getElementById("packageName").value.trim() || "com.ronweb.app",
    mode: currentMode,
    websiteUrl: document.getElementById("websiteUrl").value.trim(),
    statusBarColor: document.getElementById("statusBarColor").value,
    navBarColor: document.getElementById("navBarColor").value,
    splashBgColor: document.getElementById("splashBgColor").value,
    enableJs: document.getElementById("enableJs").checked,
    pullToRefresh: document.getElementById("pullToRefresh").checked,
    minifyEnabled: document.getElementById("minifyEnabled").checked,
    shrinkResources: document.getElementById("shrinkResources").checked
  };

  const configB64 = btoa(unescape(encodeURIComponent(JSON.stringify(configObj))));

  const inputs = {
    config_json: configB64,
    asset_zip_b64: currentMode === "html" ? assetZipBase64 : "",
    icon_b64: iconBase64
  };

  logMsg("Dispatching build workflow to GitHub Actions...", "info");

  try {
    let response;
    if (auth.startsWith("http")) {
      // Cloudflare Worker Proxy
      response = await fetch(`${auth.replace(/\/$/, "")}/build`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inputs })
      });
    } else {
      // Direct GitHub API
      response = await fetch(`https://api.github.com/repos/${owner}/${repo}/actions/workflows/build-android.yml/dispatches`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${auth}`,
          "Accept": "application/vnd.github+json",
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ ref: "main", inputs })
      });
    }

    if (response.ok) {
      logMsg("Build triggered! Compiling APK & AAB on GitHub runners (~2-3 mins)...", "success");
      setTimeout(checkRuns, 5000);
    } else {
      const err = await response.text();
      logMsg(`GitHub API Error (${response.status}): ${err}`, "error");
    }
  } catch (e) {
    logMsg(`Network Error: ${e.message}`, "error");
  }
});

async function checkRuns() {
  const owner = document.getElementById("ghOwner").value.trim();
  const repo = document.getElementById("ghRepo").value.trim();
  const auth = document.getElementById("ghAuth").value.trim();
  if (!owner || !repo || !auth) return;

  try {
    let res;
    if (auth.startsWith("http")) {
      res = await fetch(`${auth.replace(/\/$/, "")}/status`);
    } else {
      res = await fetch(`https://api.github.com/repos/${owner}/${repo}/actions/runs?per_page=3`, {
        headers: {
          "Authorization": `Bearer ${auth}`,
          "Accept": "application/vnd.github+json"
        }
      });
    }
    const data = await res.json();
    if (data.workflow_runs && data.workflow_runs.length > 0) {
      const latest = data.workflow_runs[0];
      logMsg(`Run #${latest.run_number}: ${latest.status.toUpperCase()} (${latest.conclusion || "in progress"})`, latest.conclusion === "success" ? "success" : "info");
      if (latest.conclusion === "success") {
        const link = document.createElement("a");
        link.href = latest.html_url;
        link.target = "_blank";
        link.className = "block text-blue-400 underline font-semibold";
        link.textContent = `👉 Download APK & AAB Artifacts (Run #${latest.run_number})`;
        statusLog.prepend(link);
      }
    }
  } catch (e) {
    logMsg(`Status check failed: ${e.message}`, "error");
  }
}

document.getElementById("refreshRunsBtn").addEventListener("click", checkRuns);
