const homeView = document.querySelector("#homeView");
const editorView = document.querySelector("#editorView");
const projectList = document.querySelector("#projectList");
const newProjectBtn = document.querySelector("#newProjectBtn");
const formatChoices = document.querySelector("#formatChoices");
const mdToPdfBtn = document.querySelector("#mdToPdfBtn");
const backBtn = document.querySelector("#backBtn");
const projectTitle = document.querySelector("#projectTitle");
const saveProjectBtn = document.querySelector("#saveProjectBtn");
const makePdfBtn = document.querySelector("#makePdfBtn");
const openPdfBtn = document.querySelector("#openPdfBtn");
const addDocBtn = document.querySelector("#addDocBtn");
const importDocBtn = document.querySelector("#importDocBtn");
const docList = document.querySelector("#docList");
const docTitle = document.querySelector("#docTitle");
const docEditor = document.querySelector("#docEditor");
const removeDocBtn = document.querySelector("#removeDocBtn");
const preview = document.querySelector("#preview");
const saveState = document.querySelector("#saveState");

let projects = [];
let currentProject = null;
let selectedDocId = null;
let lastPdfPath = "";
let saveTimer = null;

const sampleMarkdown = `# First document

Write your markdown here.

- Add as many docs as you need
- Drag docs to rearrange
- Make one PDF when ready
`;

function uid() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function markdownToHtml(markdown) {
  marked.setOptions({
    async: false,
    breaks: false,
    gfm: true,
    headerIds: false,
    mangle: false
  });
  return marked.parse(String(markdown || ""));
}

function currentDoc() {
  return currentProject?.docs.find((doc) => doc.id === selectedDocId) || null;
}

function setDirty() {
  saveState.textContent = "Editing";
  window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(saveCurrentProject, 500);
}

async function saveCurrentProject() {
  if (!currentProject) return;
  currentProject.name = projectTitle.value.trim() || "Untitled PDF";
  const saved = await window.docMaker.saveProject(currentProject);
  currentProject = saved;
  projects = await window.docMaker.listProjects();
  saveState.textContent = "Saved";
}

function renderProjects() {
  projectList.innerHTML = "";
  if (!projects.length) {
    projectList.innerHTML = '<div class="empty-note">No previous work yet. Start a new project.</div>';
    return;
  }

  projects.forEach((project) => {
    const row = document.createElement("div");
    row.className = "project-row";

    const openButton = document.createElement("button");
    openButton.className = "project-card";
    openButton.innerHTML = `<strong>${escapeHtml(project.name || "Untitled PDF")}</strong><span>${project.docs?.length || 0} docs · ${new Date(project.updatedAt || project.createdAt).toLocaleString()}</span>`;
    openButton.addEventListener("click", () => openProject(project));

    const actions = document.createElement("div");
    actions.className = "project-actions";

    const copyButton = document.createElement("button");
    copyButton.className = "project-action-btn";
    copyButton.textContent = "Copy";
    copyButton.addEventListener("click", () => copyProject(project));

    const deleteButton = document.createElement("button");
    deleteButton.className = "project-action-btn danger-action";
    deleteButton.textContent = "Delete";
    deleteButton.addEventListener("click", () => deleteProject(project));

    actions.append(copyButton, deleteButton);
    row.append(openButton, actions);
    projectList.appendChild(row);
  });
}

async function copyProject(project) {
  const copy = {
    ...structuredClone(project),
    id: uid(),
    name: `Copy of ${project.name || "Untitled PDF"}`,
    createdAt: undefined,
    updatedAt: undefined,
    docs: (project.docs || []).map((doc) => ({
      ...doc,
      id: uid()
    }))
  };
  await window.docMaker.saveProject(copy);
  projects = await window.docMaker.listProjects();
  renderProjects();
}

async function deleteProject(project) {
  const name = project.name || "Untitled PDF";
  if (!window.confirm(`Delete "${name}" from previous work?`)) return;
  projects = await window.docMaker.deleteProject(project.id);
  renderProjects();
}

function renderDocList() {
  docList.innerHTML = "";
  currentProject.docs.forEach((doc, index) => {
    const button = document.createElement("button");
    button.className = `doc-card${doc.id === selectedDocId ? " active" : ""}`;
    button.draggable = true;
    button.dataset.docId = doc.id;
    button.innerHTML = `<strong>${index + 1}. ${escapeHtml(doc.title || "Untitled doc")}</strong><span>${doc.content.length} chars</span>`;
    button.addEventListener("click", () => selectDoc(doc.id));
    button.addEventListener("dragstart", () => button.classList.add("dragging"));
    button.addEventListener("dragend", () => button.classList.remove("dragging"));
    button.addEventListener("dragover", (event) => event.preventDefault());
    button.addEventListener("drop", (event) => {
      event.preventDefault();
      const dragged = document.querySelector(".doc-card.dragging");
      if (!dragged || dragged.dataset.docId === doc.id) return;
      moveDoc(dragged.dataset.docId, doc.id);
    });
    docList.appendChild(button);
  });
}

function renderEditor() {
  const doc = currentDoc();
  if (!doc) return;
  projectTitle.value = currentProject.name;
  docTitle.value = doc.title;
  docEditor.value = doc.content;
  preview.innerHTML = markdownToHtml(doc.content);
  removeDocBtn.disabled = currentProject.docs.length <= 1;
  renderDocList();
}

function selectDoc(docId) {
  selectedDocId = docId;
  renderEditor();
}

function moveDoc(draggedId, targetId) {
  const docs = currentProject.docs;
  const from = docs.findIndex((doc) => doc.id === draggedId);
  const to = docs.findIndex((doc) => doc.id === targetId);
  if (from < 0 || to < 0) return;
  const [doc] = docs.splice(from, 1);
  docs.splice(to, 0, doc);
  renderDocList();
  setDirty();
}

function openProject(project) {
  currentProject = structuredClone(project);
  selectedDocId = currentProject.docs[0]?.id;
  lastPdfPath = "";
  openPdfBtn.disabled = true;
  homeView.hidden = true;
  editorView.hidden = false;
  renderEditor();
}

function newProject() {
  const project = {
    id: uid(),
    name: "Untitled PDF",
    docs: [{ id: uid(), title: "Doc one", content: sampleMarkdown }]
  };
  openProject(project);
  setDirty();
}

function addDoc(title = "New doc", content = "") {
  const doc = { id: uid(), title, content };
  currentProject.docs.push(doc);
  selectedDocId = doc.id;
  renderEditor();
  setDirty();
}

function buildPdfHtml() {
  const body = currentProject.docs
    .map((doc) => {
      const content = doc.content.trim() ? doc.content : `# ${doc.title || "Untitled doc"}`;
      return `<section class="pdf-doc" data-title="${escapeHtml(doc.title || "Untitled doc")}">${markdownToHtml(content)}</section>`;
    })
    .join("");

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<style>
  @page { size: A4; margin: 20mm 18mm; }
  * { box-sizing: border-box; }
  body {
    color: #181818;
    font-family: Georgia, "Times New Roman", serif;
    font-size: 11.5pt;
    line-height: 1.58;
    margin: 0;
  }
  .pdf-doc {
    break-before: page;
    page-break-before: always;
  }
  .pdf-doc:first-child {
    break-before: auto;
    page-break-before: auto;
  }
  h1, h2, h3, h4 {
    line-height: 1.22;
    margin: 0 0 0.45em;
  }
  h1 { font-size: 24pt; }
  h2 { font-size: 18pt; margin-top: 1.1em; }
  h3 { font-size: 14pt; margin-top: 1em; }
  p, ul, ol, blockquote, table, pre { margin: 0 0 0.9em; }
  ul, ol { padding-left: 1.45em; }
  li + li { margin-top: 0.25em; }
  blockquote {
    border-left: 3px solid #b7b7b7;
    color: #4d4d4d;
    padding: 0.1em 0 0.1em 0.9em;
  }
  pre {
    white-space: pre-wrap;
    word-break: break-word;
    background: #f1f1f1;
    padding: 10px;
    border: 1px solid #ccc;
  }
  code {
    background: #f1f1f1;
    padding: 2px 4px;
    font-family: Consolas, "Courier New", monospace;
    font-size: 0.92em;
  }
  pre code { padding: 0; }
  table {
    width: 100%;
    border-collapse: collapse;
    break-inside: avoid;
  }
  th, td {
    border: 1px solid #c9c9c9;
    padding: 6px 8px;
    text-align: left;
    vertical-align: top;
  }
  img {
    display: block;
    max-width: 100%;
    height: auto;
    break-inside: avoid;
  }
  hr {
    border: 0;
    border-top: 1px solid #bdbdbd;
    margin: 1.2em 0;
  }
  a { color: #174f82; }
</style>
</head>
<body>${body}</body>
</html>`;
}

projectTitle.addEventListener("input", () => {
  currentProject.name = projectTitle.value;
  setDirty();
});

docTitle.addEventListener("input", () => {
  const doc = currentDoc();
  doc.title = docTitle.value;
  renderDocList();
  setDirty();
});

docEditor.addEventListener("input", () => {
  const doc = currentDoc();
  doc.content = docEditor.value;
  preview.innerHTML = markdownToHtml(doc.content);
  renderDocList();
  setDirty();
});

newProjectBtn.addEventListener("click", () => {
  formatChoices.hidden = !formatChoices.hidden;
});

mdToPdfBtn.addEventListener("click", newProject);
backBtn.addEventListener("click", async () => {
  await saveCurrentProject();
  projects = await window.docMaker.listProjects();
  renderProjects();
  editorView.hidden = true;
  homeView.hidden = false;
});
saveProjectBtn.addEventListener("click", saveCurrentProject);
addDocBtn.addEventListener("click", () => addDoc());
importDocBtn.addEventListener("click", async () => {
  const files = await window.docMaker.importMarkdown();
  files.forEach((file) => addDoc(file.name.replace(/\.(md|markdown|txt)$/i, ""), file.content));
});
removeDocBtn.addEventListener("click", () => {
  const index = currentProject.docs.findIndex((doc) => doc.id === selectedDocId);
  if (index < 0 || currentProject.docs.length <= 1) return;
  currentProject.docs.splice(index, 1);
  selectedDocId = currentProject.docs[Math.max(0, index - 1)].id;
  renderEditor();
  setDirty();
});
makePdfBtn.addEventListener("click", async () => {
  await saveCurrentProject();
  makePdfBtn.disabled = true;
  makePdfBtn.textContent = "Making...";
  const result = await window.docMaker.generatePdf({
    html: buildPdfHtml(),
    defaultName: currentProject.name
  });
  makePdfBtn.disabled = false;
  makePdfBtn.textContent = "Make PDF";
  if (!result.canceled) {
    lastPdfPath = result.filePath;
    openPdfBtn.disabled = false;
  }
});
openPdfBtn.addEventListener("click", () => window.docMaker.openPdf(lastPdfPath));

(async function init() {
  projects = await window.docMaker.listProjects();
  renderProjects();
})();
