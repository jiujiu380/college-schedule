const { app, BrowserWindow, Menu, Tray, globalShortcut, nativeImage, shell } = require("electron");
const http = require("http");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "web");
let baseUrl = "";
let mainWindow = null;
let miniWindow = null;
let tray = null;
let quitting = false;

const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ttf": "font/ttf",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon",
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
      let file = path.join(root, urlPath);
      if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
        file = path.join(root, "index.html");
      }
      const ext = path.extname(file).toLowerCase();
      res.writeHead(200, { "Content-Type": types[ext] || "application/octet-stream", "Cache-Control": "no-store" });
      fs.createReadStream(file).pipe(res);
    });
    server.listen(0, "127.0.0.1", () => resolve(server.address().port));
  });
}

function createMainWindow() {
  if (mainWindow) {
    mainWindow.show();
    mainWindow.focus();
    return mainWindow;
  }
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 900,
    minWidth: 980,
    minHeight: 700,
    title: "知酷课程表",
    icon: path.join(__dirname, "build", "icon.ico"),
    autoHideMenuBar: true,
    backgroundColor: "#F5F6FA",
    webPreferences: { contextIsolation: true, nodeIntegration: false },
  });
  mainWindow.loadURL(baseUrl);
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });
  mainWindow.on("close", (event) => {
    if (!quitting && tray) {
      event.preventDefault();
      mainWindow.hide();
    }
  });
  return mainWindow;
}

function createMiniWindow() {
  if (miniWindow) {
    if (miniWindow.isVisible()) miniWindow.hide();
    else { miniWindow.show(); miniWindow.focus(); }
    return miniWindow;
  }
  miniWindow = new BrowserWindow({
    width: 380,
    height: 230,
    minWidth: 320,
    minHeight: 190,
    frame: false,
    resizable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    backgroundColor: "#080D18",
    icon: path.join(__dirname, "build", "icon.ico"),
    webPreferences: { contextIsolation: true, nodeIntegration: false },
  });
  miniWindow.loadURL(baseUrl + "/mini");
  miniWindow.on("closed", () => { miniWindow = null; });
  return miniWindow;
}

function createTray() {
  try {
    const icon = nativeImage.createFromPath(path.join(__dirname, "build", "icon.ico"));
    tray = new Tray(icon.resize({ width: 16, height: 16 }));
    tray.setToolTip("知酷课程表");
    tray.setContextMenu(Menu.buildFromTemplate([
      { label: "显示主窗口", click: () => createMainWindow() },
      { label: "下一节课小窗", click: () => createMiniWindow() },
      { type: "separator" },
      { label: "退出", click: () => { quitting = true; app.quit(); } },
    ]));
    tray.on("double-click", () => createMainWindow());
  } catch {
    tray = null;
  }
}

app.whenReady().then(async () => {
  const port = await startServer();
  baseUrl = "http://127.0.0.1:" + port;
  createMainWindow();
  createTray();
  globalShortcut.register("CommandOrControl+Shift+M", () => createMiniWindow());
});

app.on("window-all-closed", () => {
  if (!tray) app.quit();
});

app.on("before-quit", () => {
  quitting = true;
  globalShortcut.unregisterAll();
});

app.on("activate", () => {
  if (!mainWindow) createMainWindow();
  else createMainWindow();
});