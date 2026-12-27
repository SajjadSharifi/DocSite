const fsPromises = require('fs').promises;
const path = require('path');
const { Marked, Renderer } = require('marked');
const hljs = require('highlight.js');

const SUPPORTED_EXTENSIONS = new Set(['.md', '.markdown']);

const stripHtml = (html) => String(html || '').replace(/<[^>]*>/g, '');

const createSlug = (text) =>
    stripHtml(text)
        .toLowerCase()
        .trim()
        .replace(/[^\w\u0600-\u06FF]+/g, '-')
        .replace(/^-+|-+$/g, '');

const highlightCode = (code, language) => {
    const validLang = language && hljs.getLanguage(language) ? language : null;
    const html = validLang
        ? hljs.highlight(code, { language: validLang }).value
        : hljs.highlightAuto(code).value;

    return { validLang: validLang || '', html };
};

class MarkdownProcessor {
    isMarkdownFile(filePath) {
        return SUPPORTED_EXTENSIONS.has(path.extname(filePath).toLowerCase());
    }

    async processFile(filePath) {
        try {
            const markdownContent = await fsPromises.readFile(filePath, 'utf-8');
            const htmlContent = this.renderWithLineIds(markdownContent);
            const title = this.extractTitle({ filePath, content: markdownContent });

            return {
                success: true,
                html: htmlContent,
                title,
                rawContent: markdownContent
            };
        } catch (error) {
            console.error(`Error processing markdown file: ${filePath}`, error);
            return {
                success: false,
                error: error.message,
                html: null,
                title: null,
                rawContent: null
            };
        }
    }

    renderWithLineIds(markdownContent) {
        let currentLine = 0;
        const defaultRenderer = new Renderer();
        const renderer = new Renderer();

        const nextLineId = () => `line-${++currentLine}`;

        renderer.paragraph = function (textOrToken) {
            const text = typeof textOrToken === 'object' && textOrToken !== null
                ? this.parser.parseInline(textOrToken.tokens)
                : textOrToken;
            return `<p id="${nextLineId()}" class="line-anchor-target">${text}</p>\n`;
        };

        renderer.heading = function (textOrToken, level) {
            const isToken = typeof textOrToken === 'object' && textOrToken !== null;
            const text = isToken ? this.parser.parseInline(textOrToken.tokens) : textOrToken;
            const depth = isToken ? textOrToken.depth : level;
            const slug = createSlug(text);
            return `<h${depth} id="${nextLineId()}" class="line-anchor-target" data-slug="${slug}">${text}</h${depth}>\n`;
        };

        renderer.listitem = function (itemOrText) {
            const lineId = nextLineId();
            if (typeof itemOrText === 'object' && itemOrText !== null) {
                const checkbox = itemOrText.task
                    ? `<input type="checkbox" disabled ${itemOrText.checked ? 'checked' : ''}> `
                    : '';
                const body = this.parser.parse(itemOrText.tokens);
                return `<li id="${lineId}" class="line-anchor-target">${checkbox}${body}</li>\n`;
            }
            return `<li id="${lineId}" class="line-anchor-target">${itemOrText}</li>\n`;
        };

        renderer.code = function (codeOrToken, language) {
            const isToken = typeof codeOrToken === 'object' && codeOrToken !== null;
            const rawCode = isToken ? codeOrToken.text : codeOrToken;
            const lang = isToken ? codeOrToken.lang : language;
            const { validLang, html } = highlightCode(rawCode, lang);
            return `<pre id="${nextLineId()}" class="line-anchor-target" data-language="${validLang}"><code class="hljs language-${validLang}">${html}</code></pre>\n`;
        };

        renderer.blockquote = function (quoteOrToken) {
            const body = typeof quoteOrToken === 'object' && quoteOrToken !== null
                ? this.parser.parse(quoteOrToken.tokens)
                : quoteOrToken;
            return `<blockquote id="${nextLineId()}" class="line-anchor-target">${body}</blockquote>\n`;
        };

        renderer.table = function (...args) {
            const tableHtml = defaultRenderer.table.apply(this, args);
            return `<div id="${nextLineId()}" class="table-wrapper line-anchor-target">${tableHtml}</div>\n`;
        };

        const markedInstance = new Marked({ gfm: true, breaks: true, renderer });
        return markedInstance.parse(markdownContent);
    }

    extractTitle({ filePath, content }) {
        const headingMatch = content.match(/^#\s+(.+)$/m);
        if (headingMatch) return headingMatch[1].trim();
        return path.basename(filePath, path.extname(filePath));
    }
}

module.exports = new MarkdownProcessor();
