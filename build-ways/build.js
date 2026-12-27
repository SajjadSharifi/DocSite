const esbuild = require('esbuild');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'dist');
const STATIC_SRC = path.join(ROOT, 'static');
const CSS_FILE = path.join(STATIC_SRC, 'css', 'style.css');

async function build() {
    if (!fs.existsSync(CSS_FILE)) {
        console.error('Error: static/css/style.css not found. Run "npm run build:css" first.');
        process.exit(1);
    }

    fs.rmSync(OUT_DIR, { recursive: true, force: true });
    fs.mkdirSync(OUT_DIR, { recursive: true });

    console.log('1/3 Copying static assets...');
    fs.cpSync(STATIC_SRC, path.join(OUT_DIR, 'static'), {
        recursive: true,
        filter: (src) => path.basename(src).toLowerCase() !== 'scss'
    });

    console.log('2/3 Bundling server.js...');
    await esbuild.build({
        entryPoints: [path.join(ROOT, 'server.js')],
        bundle: true,
        platform: 'node',
        target: 'node18',
        outfile: path.join(OUT_DIR, 'server.js'),
        minify: true,
        sourcemap: false,
        logLevel: 'warning'
    });

    console.log('3/3 Creating starter docs folder...');
    const docsOutDir = path.join(OUT_DIR, 'docs');
    fs.mkdirSync(docsOutDir, { recursive: true });
    fs.writeFileSync(
        path.join(docsOutDir, 'index.md'),
        '# Welcome to Documentation\n\nAdd your Markdown (`.md`) or Jupyter Notebook (`.ipynb`) files to the `docs` folder.\n'
    );

    console.log('\nBuild completed: dist/');
    console.log('Run with: cd dist && node server.js');
}

build().catch((error) => {
    console.error('Build failed:', error);
    process.exit(1);
});
