const express = require('express');
const fsPromises = require('fs').promises;
const path = require('path');
const markdownProcessor = require('./processors/markdownProcessor');
const jupyterProcessor = require('./processors/jupyterProcessor');
const fileStructureManager = require('./utils/fileStructure');
const searchEngine = require('./utils/searchEngine');

const app = express();
const PORT = process.env.PORT || 3000;

const PATHS = {
    docs: path.resolve(__dirname, 'docs'),
    static: path.resolve(__dirname, 'static'),
    docsImages: path.resolve(__dirname, 'docs', 'images'),
    template: path.resolve(__dirname, 'static', 'template.html')
};

const CONFIG = {
    author: 'Sajjad Sharifi Panah',
    siteName: 'Easy_Project_Documentation',
    footerText: 'Made By'
};

// ===== Pure Helpers =====

const normalizeSlashes = (filePath) => filePath.replace(/\\/g, '/');

const encodeUrlPath = (filePath) =>
    normalizeSlashes(filePath)
        .split('/')
        .map(encodeURIComponent)
        .join('/');

const escapeHtml = (text) =>
    String(text ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');

const getFileStats = (filePath) =>
    fsPromises.stat(filePath).catch(() => null);

const asyncRoute = (handler) => (req, res, next) =>
    Promise.resolve(handler(req, res, next)).catch(next);

function resolveSafeDocPath({ docsDir, requestedPath }) {
    const resolvedPath = path.resolve(docsDir, requestedPath);
    const relativePath = path.relative(docsDir, resolvedPath);
    const isOutsideDocs = relativePath.startsWith('..') || path.isAbsolute(relativePath);

    if (isOutsideDocs) return null;
    return resolvedPath;
}

function selectProcessor(filePath) {
    if (markdownProcessor.isMarkdownFile(filePath)) return markdownProcessor;
    if (jupyterProcessor.isJupyterFile(filePath)) return jupyterProcessor;
    return null;
}

async function renderTemplate({ templatePath, variables }) {
    const rawTemplate = await fsPromises.readFile(templatePath, 'utf-8');

    return Object.entries(variables).reduce(
        (html, [key, value]) => html.replaceAll(`{%${key}%}`, () => String(value ?? '')),
        rawTemplate
    );
}

// ===== Navigation Rendering =====

function renderFolderNode({ item, currentPath }) {
    const normalizedItemPath = normalizeSlashes(item.path);
    const isExpanded = currentPath.startsWith(`${normalizedItemPath}/`);
    const openClass = isExpanded ? 'open' : '';
    const chevron = isExpanded ? '▼' : '▶';
    const displayStyle = isExpanded ? 'block' : 'none';
    const childrenHtml = renderNavList({ items: item.children || [], currentPath });

    return `
        <li class="nav-item nav-folder ${openClass}">
            <div class="nav-folder-header">
                <span class="folder-icon"><svg class="icon"><use href="#icon-folder"></use></svg></span>
                <span>${escapeHtml(item.name)}</span>
                <span class="chevron">${chevron}</span>
            </div>
            <div class="nav-folder-content" style="display: ${displayStyle};">
                ${childrenHtml}
            </div>
        </li>`;
}

function renderFileNode({ item, currentPath }) {
    const normalizedItemPath = normalizeSlashes(item.path);
    const isActive = normalizedItemPath === currentPath;
    const activeClass = isActive ? 'active' : '';
    const displayName = item.name.replace(/\.(md|markdown|ipynb)$/i, '');
    const iconId = item.fileType === 'jupyter' ? '#icon-jupyter' : '#icon-file';

    return `
        <li class="nav-item nav-file ${activeClass}">
            <a href="/docs/${encodeUrlPath(item.path)}" class="nav-link">
                <span class="file-icon"><svg class="icon"><use href="${iconId}"></use></svg></span>
                <span>${escapeHtml(displayName)}</span>
            </a>
        </li>`;
}

function renderNavList({ items, currentPath }) {
    const listItems = items
        .map((item) =>
            item.type === 'directory'
                ? renderFolderNode({ item, currentPath })
                : renderFileNode({ item, currentPath })
        )
        .join('');

    return `<ul class="nav-list">${listItems}</ul>`;
}

// ===== Route Handlers =====

async function redirectToFirstDocument(req, res) {
    const docsCheck = await fileStructureManager.checkDocsDirectory(PATHS.docs);
    if (!docsCheck.exists) return res.status(404).send('No docs folder found. Please create a "docs" folder.');

    const structure = await fileStructureManager.getFileStructure(PATHS.docs);
    const firstDoc = fileStructureManager.findFirstDocument(structure);
    if (!firstDoc) return res.status(404).send('No documentation files found in the docs folder.');

    return res.redirect(`/docs/${encodeUrlPath(firstDoc.path)}`);
}

async function serveDocument(req, res) {
    const requestedPath = normalizeSlashes(req.params[0] || '');
    const fullPath = resolveSafeDocPath({ docsDir: PATHS.docs, requestedPath });
    if (!fullPath) return res.status(403).send('Access denied');

    const stats = await getFileStats(fullPath);
    if (!stats || !stats.isFile()) return res.status(404).send('Document not found');

    const processor = selectProcessor(fullPath);
    if (!processor) return res.sendFile(fullPath);

    const processedDoc = await processor.processFile(fullPath);
    if (!processedDoc.success) return res.status(500).send(`Error processing document: ${processedDoc.error}`);

    const structure = await fileStructureManager.getFileStructure(PATHS.docs);
    const navigation = renderNavList({ items: structure, currentPath: requestedPath });

    const renderedHtml = await renderTemplate({
        templatePath: PATHS.template,
        variables: {
            Title: escapeHtml(processedDoc.title),
            Content: processedDoc.html,
            Navigation: navigation,
            Year: new Date().getFullYear(),
            CurrentPath: escapeHtml(requestedPath),
            Author: escapeHtml(CONFIG.author),
            FooterText: escapeHtml(CONFIG.footerText)
        }
    });

    return res.send(renderedHtml);
}

async function getRawFile(req, res) {
    const requestedPath = normalizeSlashes(req.params[0] || '');
    const fullPath = resolveSafeDocPath({ docsDir: PATHS.docs, requestedPath });
    if (!fullPath) return res.status(403).json({ error: 'Access denied' });

    const stats = await getFileStats(fullPath);
    if (!stats || !stats.isFile()) return res.status(404).json({ error: 'File not found' });

    const content = await fsPromises.readFile(fullPath, 'utf-8');
    return res.json({ content });
}

async function handleSearch(req, res) {
    const query = String(req.query.q || '');
    const results = await searchEngine.search(query, PATHS.docs);

    return res.json({
        success: true,
        query,
        results,
        count: results.length
    });
}

// ===== Middleware & Routes =====

app.use(express.json());
app.use('/static', express.static(PATHS.static));
app.use('/docs/images', express.static(PATHS.docsImages));

app.get(['/', '/docs', '/docs/'], asyncRoute(redirectToFirstDocument));
app.get('/docs/*', asyncRoute(serveDocument));

app.get('/api/structure', asyncRoute(async (req, res) => {
    const structure = await fileStructureManager.getFileStructure(PATHS.docs);
    res.json(structure);
}));

app.get('/api/raw/*', asyncRoute(getRawFile));
app.get('/api/search', asyncRoute(handleSearch));

// 404 & Centralized Error Handler
app.use((req, res) => res.status(404).send('Page not found'));

app.use((error, req, res, next) => {
    console.error(`[${req.method} ${req.originalUrl}]`, error);

    if (req.path.startsWith('/api/')) {
        return res.status(500).json({ success: false, error: 'Internal server error' });
    }
    return res.status(500).send('Internal server error');
});

app.listen(PORT, () => {
    console.log(`Documentation server running at http://localhost:${PORT}`);
    console.log(`Docs folder: ${PATHS.docs}`);
    console.log('Press Ctrl+C to stop the server');
});
