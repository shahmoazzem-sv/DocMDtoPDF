const { app, BrowserWindow, dialog, ipcMain, shell } = require("electron");
const fs = require("fs/promises");
const path = require("path");

let mainWindow;

function dataFile() {
  return path.join(app.getPath("userData"), "projects.json");
}

async function readProjects() {
  try {
    const raw = await fs.readFile(dataFile(), "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeProjects(projects) {
  await fs.mkdir(app.getPath("userData"), { recursive: true });
  await fs.writeFile(dataFile(), JSON.stringify(projects, null, 2), "utf8");
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1180,
    height: 760,
    minWidth: 920,
    minHeight: 620,
    title: "Doc PD Maker",
    backgroundColor: "#f4ead2",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, "index.html"));
}

app.whenReady().then(createWindow);

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

ipcMain.handle("projects:list", readProjects);

ipcMain.handle("projects:save", async (_event, project) => {
  const projects = await readProjects();
  const now = new Date().toISOString();
  const nextProject = {
    ...project,
    updatedAt: now,
    createdAt: project.createdAt || now
  };
  const index = projects.findIndex((item) => item.id === nextProject.id);
  if (index >= 0) projects[index] = nextProject;
  else projects.unshift(nextProject);
  projects.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  await writeProjects(projects);
  return nextProject;
});

ipcMain.handle("projects:delete", async (_event, projectId) => {
  const projects = await readProjects();
  const nextProjects = projects.filter((project) => project.id !== projectId);
  await writeProjects(nextProjects);
  return nextProjects;
});

ipcMain.handle("files:importMarkdown", async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: "Add markdown documents",
    filters: [{ name: "Markdown and text", extensions: ["md", "markdown", "txt"] }],
    properties: ["openFile", "multiSelections"]
  });

  if (result.canceled) return [];
  return Promise.all(
    result.filePaths.map(async (filePath) => ({
      name: path.basename(filePath),
      content: await fs.readFile(filePath, "utf8"),
      sourcePath: filePath
    }))
  );
});

ipcMain.handle("pdf:generate", async (_event, { html, defaultName }) => {
  const safeName = String(defaultName || "document")
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, "")
    .trim() || "document";

  const result = await dialog.showSaveDialog(mainWindow, {
    title: "Save PDF",
    defaultPath: path.join(app.getPath("desktop"), `${safeName}.pdf`),
    filters: [{ name: "PDF", extensions: ["pdf"] }]
  });

  if (result.canceled || !result.filePath) return { canceled: true };

  const pdfWindow = new BrowserWindow({
    show: false,
    webPreferences: {
      offscreen: true
    }
  });

  await pdfWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
  const pdf = await pdfWindow.webContents.printToPDF({
    printBackground: true,
    preferCSSPageSize: true,
    marginsType: 0
  });
  await fs.writeFile(result.filePath, pdf);
  pdfWindow.close();
  return { canceled: false, filePath: result.filePath };
});

ipcMain.handle("pdf:open", async (_event, filePath) => {
  if (!filePath) return false;
  await shell.openPath(filePath);
  return true;
});
