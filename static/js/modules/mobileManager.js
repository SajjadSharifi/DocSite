class MobileManager {
    constructor() {
        this.sidebar = document.getElementById('sidebar');
        this.mobileToc = document.getElementById('mobileToc');
        this.overlay = document.getElementById('sidebarOverlay');
        this.init();
    }

    init() {
        const hamburger = document.querySelector('.hamburger-menu');
        if (hamburger) hamburger.addEventListener('click', () => this.toggleSidebar());

        if (this.overlay) this.overlay.addEventListener('click', () => this.closeAll());

        const mobileTocBtn = document.getElementById('mobileTocButton');
        if (mobileTocBtn) mobileTocBtn.addEventListener('click', () => this.toggleMobileToc());

        const mobileTocClose = document.querySelector('.mobile-toc-header button');
        if (mobileTocClose) mobileTocClose.addEventListener('click', () => this.closeMobileToc());

        window.addEventListener('resize', () => {
            if (window.innerWidth > 1230) this.closeAll();
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') this.closeAll();
        });
    }

    toggleSidebar() {
        if (!this.sidebar || !this.overlay) return;
        this.closeMobileToc();
        this.sidebar.classList.toggle('mobile-open');
        this.overlay.classList.toggle('active');
    }

    toggleMobileToc() {
        if (!this.mobileToc) return;
        this.mobileToc.classList.toggle('active');
    }

    closeMobileToc() {
        if (this.mobileToc) this.mobileToc.classList.remove('active');
    }

    closeAll() {
        if (this.sidebar) this.sidebar.classList.remove('mobile-open');
        if (this.overlay) this.overlay.classList.remove('active');
        this.closeMobileToc();
    }
}

window.MobileManager = MobileManager;
