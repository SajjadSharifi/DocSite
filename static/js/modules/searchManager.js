class SearchManager {
    constructor() {
        this.searchModal = document.getElementById('searchModal');
        this.searchInput = document.getElementById('searchInput');
        this.searchResults = document.getElementById('searchResults');
        this.searchButton = document.getElementById('searchButton');
        this.debounceTimer = null;
        this.init();
    }

    init() {
        if (!this.searchModal) return;

        if (this.searchButton) {
            this.searchButton.addEventListener('click', () => this.openModal());
        }

        const overlay = this.searchModal.querySelector('.search-modal-overlay');
        if (overlay) overlay.addEventListener('click', () => this.closeModal());

        const closeButton = this.searchModal.querySelector('.search-modal-close');
        if (closeButton) closeButton.addEventListener('click', () => this.closeModal());

        if (this.searchInput) {
            this.searchInput.addEventListener('input', () => {
                clearTimeout(this.debounceTimer);
                this.debounceTimer = setTimeout(() => this.performSearch(), 250);
            });
        }

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.searchModal.classList.contains('active')) {
                this.closeModal();
            }
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                this.openModal();
            }
        });
    }

    async performSearch() {
        const query = this.searchInput.value.trim();
        if (query.length < 2) return this.showEmptyState();

        this.showLoading();

        try {
            const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
            const data = await response.json();

            if (data.success) {
                this.displayResults(data.results);
            } else {
                this.showError();
            }
        } catch (error) {
            console.error('Search error:', error);
            this.showError();
        }
    }

    openModal() {
        this.searchModal.classList.add('active');
        document.body.style.overflow = 'hidden';
        this.searchInput.value = '';
        this.showEmptyState();
        setTimeout(() => this.searchInput.focus(), 60);
    }

    closeModal() {
        this.searchModal.classList.remove('active');
        document.body.style.overflow = '';
        this.searchInput.value = '';
        this.searchResults.innerHTML = '';
    }

    showLoading() {
        this.searchResults.innerHTML = `
            <div class="search-loading">
                <div class="spinner"></div>
                <p>در حال جستجو...</p>
            </div>`;
    }

    showEmptyState() {
        this.searchResults.innerHTML = `
            <div class="search-empty">
                <svg class="icon"><use href="#icon-search"></use></svg>
                <p>برای جستجو حداقل ۲ کاراکتر تایپ کنید...</p>
            </div>`;
    }

    showError() {
        this.searchResults.innerHTML = `
            <div class="search-empty">
                <svg class="icon"><use href="#icon-close"></use></svg>
                <p>خطایی در جستجو رخ داد</p>
            </div>`;
    }

    displayResults(results) {
        if (!results || results.length === 0) {
            this.searchResults.innerHTML = `
                <div class="search-empty">
                    <svg class="icon"><use href="#icon-search"></use></svg>
                    <p>نتیجه‌ای یافت نشد</p>
                </div>`;
            return;
        }

        this.searchResults.innerHTML = results.map((result) => {
            const lineId = `line-${result.lineNumber}`;
            const iconId = result.type === 'jupyter' ? '#icon-jupyter' : '#icon-file';

            return `
                <div class="search-result-item" data-line-id="${lineId}" data-path="${this.escapeHtml(result.filePath)}">
                    <div class="search-result-icon">
                        <svg class="icon"><use href="${iconId}"></use></svg>
                    </div>
                    <div class="search-result-info">
                        <div class="search-result-title">${this.escapeHtml(result.fileName)}</div>
                        ${result.heading ? `<div class="search-result-heading">${this.escapeHtml(result.heading)}</div>` : ''}
                        <div class="search-result-preview">${this.escapeHtml(result.preview)}</div>
                    </div>
                </div>`;
        }).join('');

        this.searchResults.querySelectorAll('.search-result-item').forEach((item) => {
            item.addEventListener('click', () => {
                this.handleResultClick(
                    item.getAttribute('data-line-id'),
                    item.getAttribute('data-path')
                );
            });
        });
    }

    handleResultClick(lineId, targetPath) {
        const currentPath = this.getCurrentPath();
        const normalizedTarget = targetPath.replace(/\\/g, '/');

        this.closeModal();

        if (currentPath === normalizedTarget) {
            this.scrollToElement(lineId);
            return;
        }

        const encodedPath = normalizedTarget.split('/').map(encodeURIComponent).join('/');
        window.location.href = `/docs/${encodedPath}#${lineId}`;
    }

    scrollToElement(elementId) {
        const target = document.getElementById(elementId);
        if (!target) return;

        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        target.classList.add('highlight-target');
        setTimeout(() => target.classList.remove('highlight-target'), 2500);
    }

    getCurrentPath() {
        const match = window.location.pathname.match(/^\/docs\/(.+)$/);
        return match ? decodeURIComponent(match[1]) : '';
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text || '';
        return div.innerHTML;
    }
}

window.SearchManager = SearchManager;
