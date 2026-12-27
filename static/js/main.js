class App {
    constructor() {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => this.initialize());
        } else {
            this.initialize();
        }
    }

    safeInit(name, factory) {
        try {
            return factory();
        } catch (error) {
            console.error(`Failed to initialize ${name}:`, error);
            return null;
        }
    }

    initialize() {
        this.themeManager = this.safeInit('ThemeManager', () => new ThemeManager());
        this.mobileManager = this.safeInit('MobileManager', () => new MobileManager());
        this.searchManager = this.safeInit('SearchManager', () => new SearchManager());
        this.directionManager = this.safeInit('DirectionManager', () => new DirectionManager());
        this.tocManager = this.safeInit('TocManager', () => new TocManager());
        this.codeCopyManager = this.safeInit('CodeCopyManager', () => new CodeCopyManager());
        this.mathManager = this.safeInit('MathManager', () => new MathManager());
        this.pdfExportManager = this.safeInit('PdfExportManager', () => new PdfExportManager());
        this.uiManager = this.safeInit('UiManager', () => new UiManager());

        this.handleInitialHash();
    }

    handleInitialHash() {
        if (!window.location.hash) return;

        const targetId = decodeURIComponent(window.location.hash.substring(1));
        setTimeout(() => {
            const target = document.getElementById(targetId);
            if (!target) return;

            target.scrollIntoView({ behavior: 'smooth', block: 'center' });
            target.classList.add('highlight-target');
            setTimeout(() => target.classList.remove('highlight-target'), 2500);
        }, 250);
    }
}

window.app = new App();
