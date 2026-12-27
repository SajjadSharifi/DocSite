const fsPromises = require('fs').promises;
const path = require('path');
const { Marked } = require('marked');
const hljs = require('highlight.js');

const markedInstance = new Marked({ gfm: true, breaks: true });

const escapeHtml = (text) =>
    String(text ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');

const joinLines = (value) => {
    if (typeof value === 'string') return value;
    if (Array.isArray(value)) return value.join('');
    if (value && value.source !== undefined) return joinLines(value.source);
    if (value && value.text !== undefined) return joinLines(value.text);
    return '';
};

class JupyterProcessor {
    isJupyterFile(filePath) {
        return path.extname(filePath).toLowerCase() === '.ipynb';
    }

    async processFile(filePath) {
        try {
            const notebookContent = await fsPromises.readFile(filePath, 'utf-8');
            const notebook = JSON.parse(notebookContent);

            return {
                success: true,
                html: this.convertToHtml(notebook),
                title: this.getTitle(notebook, filePath),
                rawContent: notebookContent,
                notebookData: notebook
            };
        } catch (error) {
            console.error(`Error processing Jupyter notebook: ${filePath}`, error);
            return {
                success: false,
                error: error.message,
                html: null,
                title: null,
                rawContent: null,
                notebookData: null
            };
        }
    }

    convertToHtml(notebook) {
        const titleHtml = notebook.metadata?.title
            ? `<div class="notebook-title">${escapeHtml(notebook.metadata.title)}</div>`
            : '';

        const cells = Array.isArray(notebook.cells) ? notebook.cells : [];
        const cellsHtml = cells.map((cell, index) => this.processCell(cell, index)).join('');

        return `<div class="jupyter-notebook">${titleHtml}${cellsHtml}</div>`;
    }

    processCell(cell, index) {
        if (cell.cell_type === 'markdown') return this.processMarkdownCell(cell, index);
        if (cell.cell_type === 'code') return this.processCodeCell(cell, index);
        if (cell.cell_type === 'raw') return this.processRawCell(cell, index);
        return '';
    }

    processMarkdownCell(cell, index) {
        const html = markedInstance.parse(joinLines(cell.source));
        return `
            <div class="cell markdown-cell" id="cell-${index}">
                <div class="cell-content line-anchor-target" id="line-${index + 1}">
                    ${html}
                </div>
            </div>`;
    }

    processCodeCell(cell, index) {
        const source = joinLines(cell.source);
        const language = this.detectLanguage(cell, source);
        const validLang = hljs.getLanguage(language) ? language : null;
        const highlighted = validLang
            ? hljs.highlight(source, { language: validLang }).value
            : escapeHtml(source);

        const outputs = Array.isArray(cell.outputs) ? cell.outputs : [];
        const outputsHtml = outputs.length > 0
            ? `<div class="cell-outputs">${outputs.map((o) => this.processOutput(o)).join('')}</div>`
            : '';

        return `
            <div class="cell code-cell" id="cell-${index}">
                <div class="cell-input line-anchor-target" id="line-${index + 1}">
                    <pre data-language="${validLang || ''}"><code class="hljs language-${validLang || ''}">${highlighted}</code></pre>
                </div>
                ${outputsHtml}
            </div>`;
    }

    processRawCell(cell, index) {
        return `
            <div class="cell raw-cell" id="cell-${index}">
                <div class="line-anchor-target" id="line-${index + 1}">
                    <pre>${escapeHtml(joinLines(cell.source))}</pre>
                </div>
            </div>`;
    }

    processOutput(output) {
        if (output.output_type === 'stream') return this.processStreamOutput(output);
        if (output.output_type === 'display_data') return this.processRichData(output, 'display-output');
        if (output.output_type === 'execute_result') return this.processRichData(output, 'execute-result');
        if (output.output_type === 'error') return this.processErrorOutput(output);
        return '';
    }

    processStreamOutput(output) {
        return `<div class="output stream-output"><pre>${escapeHtml(joinLines(output.text))}</pre></div>`;
    }

    processRichData(output, className) {
        const data = output.data || {};
        const parts = [];

        if (data['image/png']) {
            parts.push(`<img src="data:image/png;base64,${joinLines(data['image/png']).trim()}" alt="Output Image" class="output-image">`);
        } else if (data['image/jpeg']) {
            parts.push(`<img src="data:image/jpeg;base64,${joinLines(data['image/jpeg']).trim()}" alt="Output Image" class="output-image">`);
        } else if (data['image/svg+xml']) {
            parts.push(`<div class="output-svg">${joinLines(data['image/svg+xml'])}</div>`);
        } else if (data['text/html']) {
            parts.push(`<div class="output-html">${joinLines(data['text/html'])}</div>`);
        } else if (data['text/markdown']) {
            parts.push(`<div class="output-markdown">${markedInstance.parse(joinLines(data['text/markdown']))}</div>`);
        } else if (data['text/latex']) {
            parts.push(`<div class="output-latex">${escapeHtml(joinLines(data['text/latex']))}</div>`);
        } else if (data['text/plain']) {
            parts.push(`<pre>${escapeHtml(joinLines(data['text/plain']))}</pre>`);
        }

        return `<div class="output ${className}">${parts.join('')}</div>`;
    }

    processErrorOutput(output) {
        const ename = escapeHtml(output.ename || 'Error');
        const evalue = escapeHtml(output.evalue || '');
        const traceback = escapeHtml(joinLines(output.traceback));

        return `
            <div class="output error-output">
                <div class="error-header"><span class="error-name">${ename}</span>: ${evalue}</div>
                <pre class="error-traceback">${traceback}</pre>
            </div>`;
    }

    getTitle(notebook, filePath) {
        if (notebook.metadata?.title) return notebook.metadata.title;

        const firstMdCell = (notebook.cells || []).find((c) => c.cell_type === 'markdown');
        if (firstMdCell) {
            const match = joinLines(firstMdCell.source).match(/^#\s+(.+)$/m);
            if (match) return match[1].trim();
        }

        return path.basename(filePath, '.ipynb');
    }

    detectLanguage(cell, source) {
        if (cell.metadata?.language) return cell.metadata.language;

        const lower = source.toLowerCase();
        if (lower.includes('function ') || lower.includes('console.log') || lower.includes('const ')) return 'javascript';
        if (lower.includes('ggplot') || lower.includes('library(')) return 'r';
        return 'python';
    }
}

module.exports = new JupyterProcessor();
