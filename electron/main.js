const { app, BrowserWindow, shell, Menu } = require("electron");
const { createServer } = require("http");
const { parse } = require("url");
const path = require("path");
const net = require("net");

let mainWindow;
let httpServer;
let serverPort;

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, "127.0.0.1", () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
    srv.on("error", reject);
  });
}

async function startNextServer() {
  // The desktop app runs on the user's own machine, so reaching their LAN (a NAS, etc.)
  // is expected. The SSRF guard in app/api/_netguard.ts is for hosted web deployments.
  process.env.BUCKETFOX_ALLOW_PRIVATE_HOSTS = "true";
  // Single local user: no need to rate-limit the proxy routes.
  process.env.BUCKETFOX_RATE_LIMIT_PER_MIN = "0";
  serverPort = await getFreePort();

  // With asar:false, packaged app files live at resources/app/ as a real directory
  const appDir = app.isPackaged
    ? path.join(process.resourcesPath, "app")
    : path.join(__dirname, "..");

  const nextMod = require(path.join(appDir, "node_modules", "next"));
  const nextFn = nextMod.default || nextMod;
  const nextApp = nextFn({ dev: false, dir: appDir });
  const handle = nextApp.getRequestHandler();

  await nextApp.prepare();

  httpServer = createServer((req, res) => {
    handle(req, res, parse(req.url, true));
  });

  await new Promise((resolve, reject) => {
    httpServer.listen(serverPort, "127.0.0.1", (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
}

function buildMenu() {
  const isMac = process.platform === "darwin";
  const template = [
    ...(isMac ? [{ role: "appMenu" }] : []),
    {
      label: "File",
      submenu: [
        { label: "New Window", accelerator: "CmdOrCtrl+N", click: createWindow },
        { type: "separator" },
        isMac ? { role: "close" } : { role: "quit" },
      ],
    },
    { role: "editMenu" },
    {
      label: "View",
      submenu: [
        { role: "reload" },
        { role: "forceReload" },
        { type: "separator" },
        { role: "resetZoom" },
        { role: "zoomIn" },
        { role: "zoomOut" },
        { type: "separator" },
        { role: "togglefullscreen" },
      ],
    },
    { role: "windowMenu" },
    {
      label: "Help",
      submenu: [
        {
          label: "BucketFox Docs",
          click: () => shell.openExternal("https://bucketfox.dev/docs"),
        },
        {
          label: "Report an Issue",
          click: () => shell.openExternal("https://github.com/bucketfox/bucketfox/issues"),
        },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1340,
    height: 860,
    minWidth: 920,
    minHeight: 620,
    title: "BucketFox",
    backgroundColor: "#0b1117",
    titleBarStyle: process.platform === "darwin" ? "hiddenInset" : "default",
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, "preload.js"),
    },
    icon: path.join(__dirname, "icons", "icon.png"),
    show: false,
  });

  mainWindow.loadFile(path.join(__dirname, "loading.html"));
  mainWindow.show();

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });

  mainWindow.loadURL(`http://127.0.0.1:${serverPort}`);
}

app.whenReady().then(async () => {
  buildMenu();
  await startNextServer();
  await createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("quit", () => {
  if (httpServer) httpServer.close();
});
