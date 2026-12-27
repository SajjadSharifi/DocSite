# Build Guide

Two ways to package DocSite for deployment or sharing. Both scripts run directly from the project root—no need to move them out of `build-ways/`.

Make sure you've installed dependencies and compiled the CSS first:

```bash
npm install
npm run build:css
```

## 1. Bundle (`dist/`)

Bundles the server and all runtime dependencies into a single `dist/server.js` using `esbuild`, alongside the compiled `static/` assets. Requires Node.js on the target machine.

```bash
npm run build
```

Run the output:

```bash
cd dist
node server.js
```

## 2. Windows Portable (`DocsSite-Portable/`)

Creates a self-contained Windows folder that bundles a portable Node.js runtime so the target machine doesn't need Node.js installed.

1. Download the Windows `.zip` binary from [nodejs.org](https://nodejs.org/en/download) (not the `.msi` installer).
2. Extract the `node-v*-win-x64` folder into the project root.
3. Build the portable package:

```bash
npm run build:portable
```

Copy `DocsSite-Portable/` to any Windows machine, drop your `.md` or `.ipynb` files into its `docs/` folder, and double-click `Start-Docs.bat`.

> If you renamed the extracted Node folder, pass its name explicitly: `node build-ways/build-portable.js my-node-folder`