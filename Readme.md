# DocSite

A lightweight Node.js documentation server for **Markdown (`.md`)** and **Jupyter Notebook (`.ipynb`)** files, built with RTL/LTR support and print-ready PDF export.

## Screenshots

**Light Mode**

![Light Mode](Readme_Images/screenshot-light.png)

**Dark Mode**

![Dark Mode](Readme_Images/screenshot-dark.png)

## Features

- Renders Markdown (`.md`, `.markdown`) and Jupyter Notebooks (`.ipynb`)
- Full-text search across all documents (`Ctrl+K` / `Cmd+K`)
- Auto, RTL, and LTR text direction switcher
- Print-to-PDF export with a dedicated light print stylesheet
- Light and dark theme support (follows system preference by default)
- Table of contents with active heading tracking
- Syntax highlighting with one-click code copy
- MathJax formula rendering and local image support
- Responsive layout for desktop, tablet, and mobile

## Quick Start

Requires [Node.js](https://nodejs.org/).

```bash
npm install
npm start
```

Open `http://localhost:3000` in your browser.

For development with auto-reload:

```bash
npm run dev
```

## Adding Documents

- Drop your `.md` or `.ipynb` files into the `docs/` folder.
- Subfolders automatically become collapsible sections in the sidebar.
- The first file found alphabetically is used as the landing page.
- Store local images in `docs/images/` (or alongside your documents).

See `docs/Quick Guide.md` (and `Quick Guide (Persian).md`) for formatting and image examples.

## Configuration

### Site Settings & Port

Edit the `CONFIG` object at the top of `server.js`:

```javascript
const CONFIG = {
    author: 'Your Name',
    siteName: 'Documentation',
    footerText: 'Made By'
};
```

By default the server listens on port `3000`. You can override it with an environment variable:

```bash
PORT=8080 npm start
```

Page titles are extracted automatically from the first `# Heading` in each file (or fall back to the filename).

### Styling & Theme

Colors and layout tokens are defined as CSS variables in `static/Scss/_variables.scss`:

```scss
:root {
    --content-bg: #faf9f6;
    --text-color: #18181b;
    --accent-color: #0f766e;
}

[data-theme="dark"] {
    --content-bg: #111113;
    --text-color: #ededef;
    --accent-color: #2dd4bf;
}
```

After editing any file in `static/Scss/`, rebuild the stylesheet:

```bash
npm run build:css
```

Or watch for changes while editing:

```bash
npm run watch:css
```

## Packaging / Portable Builds

See [`build-ways/readme.md`](build-ways/readme.md) for instructions on bundling the app with `esbuild` or creating a standalone Windows portable folder.
