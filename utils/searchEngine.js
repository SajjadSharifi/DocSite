const fsPromises = require('fs').promises;
const path = require('path');

const IGNORED_FOLDERS = new Set(['images', 'assets', 'img', 'static', 'node_modules', '.git']);
const DOC_EXTENSIONS = ['.md', '.markdown', '.ipynb'];

class SearchEngine {
    constructor() {
        this.index = [];
        this.lastBuildTime = 0;
        this.cacheTimeout = 30000;
    }

    async buildIndex(docsPath) {
        const now = Date.now();
        if (this.index.length > 0 && now - this.lastBuildTime < this.cacheTimeout) {
            return this.index;
        }

        const freshIndex = [];

        try {
            const files = await this.getAllFiles(docsPath);

            for (const file of files) {
                const content = await fsPromises.readFile(file.fullPath, 'utf-8');
                if (file.extension === '.ipynb') {
                    this.indexJupyterNotebook(file, content, freshIndex);
                } else {
                    this.indexMarkdownFile(file, content, freshIndex);
                }
            }

            this.index = freshIndex;
            this.lastBuildTime = now;
        } catch (error) {
            console.error('Error building search index:', error);
        }

        return this.index;
    }

    async getAllFiles(dirPath, basePath = '') {
        const files = [];

        try {
            const items = await fsPromises.readdir(dirPath);

            for (const item of items) {
                const fullPath = path.join(dirPath, item);
                const relativePath = basePath ? `${basePath}/${item}` : item;
                const stat = await fsPromises.stat(fullPath);

                if (stat.isDirectory()) {
                    if (IGNORED_FOLDERS.has(item.toLowerCase())) continue;
                    const subFiles = await this.getAllFiles(fullPath, relativePath);
                    files.push(...subFiles);
                } else if (this.isDocumentationFile(item)) {
                    files.push({
                        fullPath,
                        relativePath,
                        name: item,
                        extension: path.extname(item).toLowerCase()
                    });
                }
            }
        } catch (error) {
            console.error(`Error reading directory: ${dirPath}`, error);
        }

        return files;
    }

    isDocumentationFile(filename) {
        const lower = filename.toLowerCase();
        return DOC_EXTENSIONS.some((ext) => lower.endsWith(ext));
    }

    indexMarkdownFile(file, content, targetIndex) {
        const lines = content.split('\n');
        let currentHeading = '';
        let blockIndex = 0;

        for (const rawLine of lines) {
            const trimmed = rawLine.trim();
            if (!trimmed) continue;

            blockIndex++;
            const headingMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
            if (headingMatch) currentHeading = headingMatch[2].trim();

            targetIndex.push({
                content: trimmed,
                heading: currentHeading,
                filePath: file.relativePath,
                fileName: file.name.replace(/\.(md|markdown)$/i, ''),
                lineNumber: blockIndex,
                type: 'markdown'
            });
        }
    }

    indexJupyterNotebook(file, content, targetIndex) {
        try {
            const notebook = JSON.parse(content);
            const cells = Array.isArray(notebook.cells) ? notebook.cells : [];

            cells.forEach((cell, i) => {
                const source = Array.isArray(cell.source) ? cell.source.join('') : String(cell.source || '');
                const trimmed = source.trim();
                if (!trimmed) return;

                targetIndex.push({
                    content: trimmed,
                    heading: cell.cell_type === 'markdown' ? 'Markdown Cell' : 'Code Cell',
                    filePath: file.relativePath,
                    fileName: file.name.replace(/\.ipynb$/i, ''),
                    lineNumber: i + 1,
                    type: 'jupyter'
                });
            });
        } catch (error) {
            console.error(`Error parsing Jupyter notebook: ${file.fullPath}`, error);
        }
    }

    async search(query, docsPath, limit = 20) {
        const searchTerm = String(query || '').toLowerCase().trim();
        if (searchTerm.length < 2) return [];

        const index = await this.buildIndex(docsPath);
        const results = [];
        const seen = new Set();

        for (const entry of index) {
            if (!entry.content.toLowerCase().includes(searchTerm)) continue;

            const key = `${entry.filePath}-${entry.content.substring(0, 50)}`;
            if (seen.has(key)) continue;
            seen.add(key);

            results.push({
                ...entry,
                preview: this.generatePreview(entry.content, searchTerm),
                score: this.calculateScore(entry, searchTerm)
            });
        }

        return results.sort((a, b) => b.score - a.score).slice(0, limit);
    }

    generatePreview(content, searchTerm) {
        const termIndex = content.toLowerCase().indexOf(searchTerm);
        if (termIndex === -1) return `${content.substring(0, 150)}...`;

        const start = Math.max(0, termIndex - 50);
        const end = Math.min(content.length, termIndex + searchTerm.length + 100);
        const prefix = start > 0 ? '...' : '';
        const suffix = end < content.length ? '...' : '';

        return `${prefix}${content.substring(start, end)}${suffix}`;
    }

    calculateScore(entry, searchTerm) {
        const lower = entry.content.toLowerCase();
        let score = Math.max(0, 10 - Math.floor(entry.content.length / 100));

        if (lower === searchTerm) score += 100;
        if (lower.startsWith(searchTerm)) score += 50;
        if (entry.fileName.toLowerCase().includes(searchTerm)) score += 30;
        if (entry.heading && entry.heading.toLowerCase().includes(searchTerm)) score += 20;

        return score;
    }

    clearIndex() {
        this.index = [];
        this.lastBuildTime = 0;
    }
}

module.exports = new SearchEngine();
