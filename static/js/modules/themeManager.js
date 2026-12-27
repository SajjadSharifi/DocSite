class ThemeManager {
    constructor() {
        this.themeIcon = document.querySelector('.theme-icon use');
        this.init();
    }

    init() {
        this.loadTheme();

        const toggle = document.querySelector('.theme-toggle');
        if (toggle) toggle.addEventListener('click', () => this.toggleTheme());
    }

    applyTheme(theme) {
        const isDark = theme === 'dark';

        if (isDark) {
            document.body.setAttribute('data-theme', 'dark');
        } else {
            document.body.removeAttribute('data-theme');
        }

        if (this.themeIcon) {
            this.themeIcon.setAttribute('href', isDark ? '#icon-sun' : '#icon-moon');
        }
    }

    toggleTheme() {
        const isCurrentlyDark = document.body.getAttribute('data-theme') === 'dark';
        const nextTheme = isCurrentlyDark ? 'light' : 'dark';
        this.applyTheme(nextTheme);
        localStorage.setItem('theme', nextTheme);
    }

    loadTheme() {
        const saved = localStorage.getItem('theme');
        if (saved === 'dark' || saved === 'light') {
            return this.applyTheme(saved);
        }

        const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
        this.applyTheme(prefersDark ? 'dark' : 'light');
    }
}

window.ThemeManager = ThemeManager;
