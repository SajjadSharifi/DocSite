const VALID_MODES = ['auto', 'rtl', 'ltr'];
const RTL_CHAR_REGEX = /[\u0590-\u05FF\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
const LTR_CHAR_REGEX = /[A-Za-z]/;
const TEXT_SELECTOR = 'p, h1, h2, h3, h4, h5, h6, li, blockquote, td, th, ul, ol, table, .cell-content';

class DirectionManager {
    constructor() {
        this.storageKey = 'docs-direction-mode';
        this.currentMode = this.loadPreference();
        this.buttons = Array.from(document.querySelectorAll('.direction-btn'));
        this.init();
    }

    init() {
        this.buttons.forEach((btn) => {
            btn.addEventListener('click', () => {
                const mode = btn.getAttribute('data-mode');
                this.setMode(mode);
            });
        });

        this.updateActiveButtons();
        this.applyDirection();
    }

    loadPreference() {
        const saved = localStorage.getItem(this.storageKey);
        if (saved === 'default') return 'auto';
        if (saved && VALID_MODES.includes(saved)) return saved;
        return 'auto';
    }

    setMode(mode) {
        if (!VALID_MODES.includes(mode)) return;

        this.currentMode = mode;
        localStorage.setItem(this.storageKey, mode);
        this.updateActiveButtons();
        this.applyDirection();
    }

    updateActiveButtons() {
        this.buttons.forEach((btn) => {
            const isActive = btn.getAttribute('data-mode') === this.currentMode;
            btn.classList.toggle('active', isActive);
            btn.setAttribute('aria-pressed', String(isActive));
        });
    }

    applyDirection() {
        const content = document.querySelector('.document-content');
        if (!content) return;

        if (this.currentMode === 'rtl') return this.applyFixedDirection(content, 'rtl');
        if (this.currentMode === 'ltr') return this.applyFixedDirection(content, 'ltr');
        this.applyAutoDirection(content);
    }

    applyFixedDirection(content, dir) {
        content.setAttribute('dir', dir);
        content.style.direction = dir;

        content.querySelectorAll(TEXT_SELECTOR).forEach((el) => {
            if (this.shouldSkip(el)) return;
            el.setAttribute('dir', dir);
            el.style.direction = dir;
            el.style.textAlign = '';
        });
    }

    applyAutoDirection(content) {
        const docDir = this.detectDirection(content.textContent || '');
        content.setAttribute('dir', docDir);
        content.style.direction = docDir;

        content.querySelectorAll(TEXT_SELECTOR).forEach((el) => {
            if (this.shouldSkip(el)) return;

            const text = (el.textContent || '').trim();
            if (!text) return;

            const dir = this.detectDirection(text);
            el.setAttribute('dir', dir);
            el.style.direction = dir;
            el.style.textAlign = '';
        });
    }

    shouldSkip(el) {
        return Boolean(el.closest('pre, code, mjx-container'));
    }

    detectDirection(text) {
        for (const char of text) {
            if (RTL_CHAR_REGEX.test(char)) return 'rtl';
            if (LTR_CHAR_REGEX.test(char)) return 'ltr';
        }
        return 'rtl';
    }
}

window.DirectionManager = DirectionManager;
