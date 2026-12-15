// eslint-disable-next-line import-x/no-extraneous-dependencies
import { app, BrowserWindow, Menu, dialog, ipcMain, shell } from "electron";
import { promises as fs } from "fs";
import { fileURLToPath } from "url";
import * as path from "path";
import process from "node:process";
import { bundledDocs } from "./docs.js";

const __filename = fileURLToPath(import.meta.url); // get the resolved path to the file
const __dirname = path.dirname(__filename); // get the name of the directory

const resourcesPath = app.isPackaged
  ? process.resourcesPath
  : path.join(__dirname);
console.log(resourcesPath);

const bundledDocsDirectory = path.join(
  __dirname,
  "dist",
  "resources",
  "docs",
);

const packageInfo = JSON.parse(
  await fs.readFile(path.join(resourcesPath, "package.json"), "utf8"),
);

let currentZoom = 1.0;
const zoomFactor = 0.1; // 10% zoom in/out

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    show: false,
    width: 1920,
    height: 1080,
    icon: path.join(__dirname, "build", "icons", "png", "icon.png"),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      enableRemoteModule: false,
      preload: path.join(__dirname, "preload.js"),
    },
  });

  mainWindow.loadFile(path.join(__dirname, "dist", "index.html"));

  mainWindow.webContents.on("before-input-event", (event, input) => {
    if (input.control && input.key.toLowerCase() === "i") {
      mainWindow.webContents.toggleDevTools();
      event.preventDefault();
    }
  });
}

function createAppMenu() {
  const template = [
    {
      label: "File",
      submenu: [
        {
          label: "Open...",
          accelerator: "CmdOrCtrl+O",
          click: () => handleFileOpen(),
        },
        { type: "separator" },
        { role: "quit" },
      ],
    },
    {
      label: "View",
      submenu: [
        {
          label: "Zoom In",
          accelerator: "CommandOrControl+=",
          click: () => {
            currentZoom += zoomFactor;
            mainWindow.webContents.setZoomFactor(currentZoom);
          },
        },
        {
          label: "Zoom Out",
          accelerator: "CommandOrControl+-",
          click: () => {
            currentZoom = Math.max(0.2, currentZoom - zoomFactor);
            mainWindow.webContents.setZoomFactor(currentZoom);
          },
        },
        {
          label: "Reset Zoom",
          accelerator: "CommandOrControl+0",
          click: () => {
            currentZoom = 1.0;
            mainWindow.webContents.setZoomFactor(currentZoom);
          },
        },
      ],
    },
    {
      role: "help",
      submenu: [
        {
          label: "Learn More",
          click: async () => {
            await shell.openExternal("https://openscd.org");
          },
        },
        {
          label: "Documentation",
          click: async () => {
            await shell.openExternal(
              "https://github.com/OMICRONEnergyOSS/oscd-academy",
            );
          },
        },
        {
          label: "Dev Tools",
          accelerator: "CommandOrControl+Shift+I",
          click: () => {
            mainWindow.webContents.toggleDevTools();
          },
        },
        {
          label: "About",
          click: () => {
            dialog.showMessageBoxSync({
              title: "About",
              message: `${packageInfo.build?.productName ?? "Unknown"} v${
                packageInfo.version ?? "Unknown"
              }`,
              detail: `${
                packageInfo.description ?? "Unknown"
              }\n\nCopyright © ${new Date().getFullYear()} ${
                packageInfo.author ?? "Unknown"
              }`,
              buttons: ["OK"],
              icon: path.join(__dirname, "build", "icons", "png", "icon.png"),
            });
          },
        },
      ],
    },
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

async function handleFileOpen() {
  const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
    properties: ["openFile"],
    filters: [
      {
        name: "SCL Files",
        extensions: ["scd", "icd", "iid", "ssd", "cid", "sed"],
      },
      { name: "All Files", extensions: ["*"] },
    ],
  });

  if (!canceled) {
    mainWindow.webContents.send(
      "file-opened",
      path.basename(filePaths[0]),
      filePaths[0],
    );
  }
}

ipcMain.handle("read-file", async (_, filePath) => {
  try {
    const content = await fs.readFile(filePath, "utf8");
    return content;
  } catch (err) {
    console.error("Error reading file:", err);
    throw err;
  }
});

ipcMain.handle("read-bundled-doc-texts", async (event) => {
  if (!mainWindow || event.sender !== mainWindow.webContents) {
    throw new Error("Unexpected bundled-document request sender");
  }

  const entries = await Promise.all(
    Object.entries(bundledDocs).map(async ([docName, relativePath]) => {
      const filePath = path.resolve(bundledDocsDirectory, relativePath);
      const relativeToDocs = path.relative(bundledDocsDirectory, filePath);
      if (
        relativeToDocs === ".." ||
        relativeToDocs.startsWith(`..${path.sep}`) ||
        path.isAbsolute(relativeToDocs)
      ) {
        throw new Error(
          `Bundled document path escapes docs directory: ${relativePath}`,
        );
      }

      return [docName, await fs.readFile(filePath, "utf8")];
    }),
  );

  return Object.fromEntries(entries);
});

ipcMain.handle("dialog:openFile", handleFileOpen);

ipcMain.handle("zoom", (_event, direction) => {
  if (direction === "in") {
    currentZoom += zoomFactor;
  } else if (direction === "out") {
    currentZoom = Math.max(0.2, currentZoom - zoomFactor);
  }
  if (mainWindow) {
    mainWindow.webContents.setZoomFactor(currentZoom);
  }
  return currentZoom;
});

app.whenReady().then(() => {
  const inputFilePath = process.argv
    .slice(app.isPackaged ? 1 : 2)
    .find(argument => !argument.startsWith("-"));
  ipcMain.once("renderer-ready", event => {
    if (event.sender !== mainWindow.webContents) {
      throw new Error("Unexpected renderer-ready sender");
    }
    if (inputFilePath) {
      mainWindow.webContents.send(
        "file-opened",
        path.basename(inputFilePath),
        inputFilePath,
      );
    }
  });
  createWindow();
  createAppMenu();

  mainWindow.once("ready-to-show", () => {
    mainWindow.maximize();
    mainWindow.show();
  });

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
