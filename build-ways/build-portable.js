const esbuild = require('esbuild');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'DocsSite-Portable');

function findPortableNodeDir(rootDir) {
    const match = fs
        .readdirSync(rootDir, { withFileTypes: true })
        .find((entry) => entry.isDirectory() && /^node-.*-win-x64$/i.test(entry.name));

    return match ? match.name : null;
}

async function buildPortable() {
    const nodeFolderName = process.argv[2] || findPortableNodeDir(ROOT);

    if (!nodeFolderName) {
        console.error('Error: Portable Node.js folder not found in project root.');
        console.error('Download the Windows .zip from nodejs.org and extract "node-v*-win-x64" into the project root.');
        process.exit(1);
    }

    const nodeSourcePath = path.join(ROOT, nodeFolderName);
    const nodeExeSource = path.join(nodeSourcePath, 'node.exe');

    if (!fs.existsSync(nodeExeSource)) {
        console.error(`Error: node.exe not found inside "${nodeSourcePath}".`);
        process.exit(1);
    }

    fs.rmSync(OUT_DIR, { recursive: true, force: true });
    fs.mkdirSync(OUT_DIR, { recursive: true });

    console.log('1/4 Copying static assets...');
    fs.cpSync(path.join(ROOT, 'static'), path.join(OUT_DIR, 'static'), {
        recursive: true,
        filter: (src) => path.basename(src).toLowerCase() !== 'scss'
    });

    console.log('2/4 Bundling server.js...');
    await esbuild.build({
        entryPoints: [path.join(ROOT, 'server.js')],
        bundle: true,
        platform: 'node',
        target: 'node18',
        outfile: path.join(OUT_DIR, 'server.js'),
        minify: true,
        logLevel: 'warning'
    });

    console.log(`3/4 Copying Node.js runtime (${nodeFolderName})...`);
    fs.cpSync(nodeSourcePath, path.join(OUT_DIR, nodeFolderName), { recursive: true });

    console.log('4/4 Creating docs/, launcher, and README...');
    const docsDir = path.join(OUT_DIR, 'docs');
    fs.mkdirSync(docsDir, { recursive: true });
    fs.writeFileSync(
        path.join(docsDir, 'index.md'),
        '# Welcome to Documentation\n\nAdd your Markdown (`.md`) or Jupyter Notebook (`.ipynb`) files to the `docs` folder.\n'
    );

    const batContent = [
        '@echo off',
        'title DocSite',
        'echo Starting DocSite at http://localhost:3000',
        'echo Press Ctrl+C to stop.',
        'echo.',
        `"%~dp0${nodeFolderName}\\node.exe" "%~dp0server.js"`,
        'pause',
        ''
    ].join('\r\n');

    fs.writeFileSync(path.join(OUT_DIR, 'Start-Docs.bat'), batContent);

    const readmeContent = `# DocSite (Portable)

## Usage

1. Put your \`.md\` or \`.ipynb\` files inside the \`docs/\` folder.
2. Double-click \`Start-Docs.bat\`.
3. Open \`http://localhost:3000\` in your browser.
`;

    fs.writeFileSync(path.join(OUT_DIR, 'README.md'), readmeContent);

    console.log(`\nPortable build ready: ${path.relative(ROOT, OUT_DIR)}/`);
}

buildPortable().catch((error) => {
    console.error('Portable build failed:', error);
    process.exit(1);
});
