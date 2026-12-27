const fsPromises = require('fs').promises;
const path = require('path');

const IGNORED_FOLDERS = new Set(['images', 'assets', 'img', 'static', 'node_modules', '.git']);
const IGNORED_FILES = new Set(['.DS_Store', 'Thumbs.db']);
const DOC_EXTENSIONS = ['.md', '.markdown', '.ipynb'];

class FileStructureManager {
    constructor() {
        this.cache = new Map();
        this.cacheTimeout = 5000;
    }

    async getFileStructure(dirPath, basePath = '') {
        const cached = this.cache.get(dirPath);
        if (cached && Date.now() - cached.timestamp < this.cacheTimeout) {
            return cached.data;
        }

        const structure = await this.buildStructure(dirPath, basePath);
        this.cache.set(dirPath, { timestamp: Date.now(), data: structure });
        return structure;
    }

    async buildStructure(dirPath, basePath = '') {
        try {
            const items = await fsPromises.readdir(dirPath);
            const entries = await Promise.all(
                items
                    .filter((item) => !IGNORED_FILES.has(item))
                    .map(async (item) => {
                        const fullPath = path.join(dirPath, item);
                        const stat = await fsPromises.stat(fullPath);
                        return { item, fullPath, stat };
                    })
            );

            entries.sort((a, b) => {
                if (a.stat.isDirectory() !== b.stat.isDirectory()) {
                    return a.stat.isDirectory() ? -1 : 1;
                }
                return a.item.localeCompare(b.item);
            });

            const structure = [];

            for (const { item, fullPath, stat } of entries) {
                const relativePath = basePath ? `${basePath}/${item}` : item;

                if (stat.isDirectory()) {
                    if (IGNORED_FOLDERS.has(item.toLowerCase())) continue;
                    const children = await this.buildStructure(fullPath, relativePath);
                    if (children.length > 0) {
                        structure.push({ name: item, type: 'directory', path: relativePath, children });
                    }
                    continue;
                }

                if (this.isDocumentationFile(item)) {
                    structure.push({
                        name: item,
                        type: 'file',
                        path: relativePath,
                        fileType: this.getFileType(item)
                    });
                }
            }

            return structure;
        } catch (error) {
            console.error(`Error reading directory: ${dirPath}`, error);
            return [];
        }
    }

    isDocumentationFile(filename) {
        const lower = filename.toLowerCase();
        return DOC_EXTENSIONS.some((ext) => lower.endsWith(ext));
    }

    getFileType(filename) {
        const ext = path.extname(filename).toLowerCase();
        if (ext === '.md' || ext === '.markdown') return 'markdown';
        if (ext === '.ipynb') return 'jupyter';
        return 'unknown';
    }

    findFirstDocument(structure) {
        for (const item of structure) {
            if (item.type === 'file') return item;
            if (item.type === 'directory' && item.children) {
                const found = this.findFirstDocument(item.children);
                if (found) return found;
            }
        }
        return null;
    }

    async checkDocsDirectory(docsPath) {
        try {
            await fsPromises.access(docsPath);
            return { exists: true };
        } catch {
            try {
                await fsPromises.mkdir(docsPath, { recursive: true });
                const sampleFile = path.join(docsPath, 'index.md');
                await fsPromises.writeFile(
                    sampleFile,
                    '# Welcome to Documentation\n\nAdd your Markdown or Jupyter Notebook files to the `docs` folder.\n'
                );
                return { exists: true, created: true };
            } catch (mkdirError) {
                console.error('Error creating docs folder:', mkdirError);
                return { exists: false };
            }
        }
    }

    clearCache() {
        this.cache.clear();
    }
}

module.exports = new FileStructureManager();
