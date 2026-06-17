const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("docMaker", {
  listProjects: () => ipcRenderer.invoke("projects:list"),
  saveProject: (project) => ipcRenderer.invoke("projects:save", project),
  deleteProject: (projectId) => ipcRenderer.invoke("projects:delete", projectId),
  importMarkdown: () => ipcRenderer.invoke("files:importMarkdown"),
  generatePdf: (payload) => ipcRenderer.invoke("pdf:generate", payload),
  openPdf: (filePath) => ipcRenderer.invoke("pdf:open", filePath)
});
