class PdfExportManager {
    constructor() {
        this.exportBtn = document.getElementById('exportPdfButton');
        this.init();
    }

    init() {
        if (!this.exportBtn) return;
        this.exportBtn.addEventListener('click', () => this.exportPdf());
    }

    async exportPdf() {
        this.exportBtn.disabled = true;
        this.exportBtn.classList.add('is-loading');

        try {
            if (window.MathJax?.typesetPromise) {
                await window.MathJax.typesetPromise();
            }
            window.print();
        } catch (error) {
            console.error('PDF export failed:', error);
            window.print();
        } finally {
            this.exportBtn.disabled = false;
            this.exportBtn.classList.remove('is-loading');
        }
    }
}

window.PdfExportManager = PdfExportManager;
