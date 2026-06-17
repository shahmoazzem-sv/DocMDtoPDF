# Doc PD Maker 📄✨

A retro-styled desktop application designed to compile multiple Markdown documents into a single, beautifully formatted PDF.

---

## 🚀 Download & Quick Start

You do not need to install Node.js or Electron to run this application! A **portable Windows executable (`.exe`)** is compiled and made available with every release.

### 📥 How to Download the Portable EXE
1. Go to the **[Releases](../../releases)** page of this GitHub repository.
2. Under the latest release version (e.g., `v1.0.0`), expand the **Assets** section.
3. Click on **`Doc.PD.Maker.exe`** to download it.

### 🏃‍♂️ Running the App
- Once downloaded, double-click the **`Doc.PD.Maker.exe`** file.
- The application will launch instantly. No installation, setup, or administrative access is required.

---

## ✨ Features

- **Project Management**: Save and open previous `.md to pdf` compile projects.
- **Easy Importing**: Add new blank Markdown files, or import existing `.md`, `.markdown`, and `.txt` files.
- **Drag-and-Drop Reordering**: Drag documents within the sidebar list to arrange their compile order in the final PDF.
- **Split-Screen Editor**: Edit your Markdown documents on the fly with a real-time live preview rendering side-by-side.
- **Combined PDF Compilation**: Compile all documents into a single PDF, complete with customizable file destination saving.
- **Automatic PDF Preview**: Opens your new PDF document immediately after creation.

---

## 🛠️ Local Development & Manual Building

If you want to run the code locally or build the portable executable yourself:

### ⚙️ Prerequisites
- [Node.js](https://nodejs.org/) (v20+ recommended)
- Git

### 📦 Installation
1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd DocMDtoPDF
   ```
2. Install dependencies:
   ```bash
   npm install
   ```

### 💻 Running Locally
To launch the app in development mode:
```bash
npm start
```

### 🔨 Building the Portable EXE Locally
To compile the portable Windows application:
```bash
npm run build
```
Once finished, the portable `.exe` will be located in the `dist/` directory.

#### ⚠️ Troubleshooting local build errors on Windows:
If you encounter this error during compilation:
```text
Cannot create symbolic link : A required privilege is not held by the client
```
This happens because `electron-builder` extracts platform binaries containing macOS symbolic links. To fix it, you can:
1. **Enable Developer Mode** (Recommended): Open Windows Settings -> Privacy & security -> For developers -> Toggle **Developer Mode** to **On**. Restart your terminal and rerun `npm run build`.
2. **Run as Administrator**: Close your terminal, reopen it by right-clicking and selecting **"Run as Administrator"**, then run `npm run build`.

---

## 🤖 CI/CD Release Pipeline (GitHub Actions)

This project has an automated workflow configured at `.github/workflows/release.yml`. When you push a Git tag matching `v*`, GitHub will automatically:
1. Start a Windows builder environment.
2. Build the production-ready portable EXE.
3. Create a new GitHub Release with the tag name.
4. Attach the compiled executable to the release automatically.

### Triggering a Release
To publish a new version of the app:
```bash
git tag v1.0.0
git push origin v1.0.0
```
Check the **Actions** tab of your repository on GitHub to watch the build progress.
