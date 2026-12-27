class TocManager {
    constructor() {
        this.headings = [];
        this.headingPositions = new Map();
        this.scrollTimer = null;
        this.init();
    }

    init() {
        const content = document.querySelector('.document-content');
        const tocContainer = document.getElementById('tocContainer');
        const mobileTocButton = document.getElementById('mobileTocButton');

        if (!content) return;

        this.headings = Array.from(content.querySelectorAll('h1, h2, h3'));

        if (this.headings.length === 0) {
            if (tocContainer) tocContainer.classList.add('is-empty');
            if (mobileTocButton) mobileTocButton.classList.add('is-empty');
            return;
        }

        this.headings.forEach((heading, index) => {
            if (!heading.id) heading.id = `section-${index}`;
        });

        this.buildDesktopToc(tocContainer);
        this.buildMobileToc();
        this.calculatePositions();
        this.setupListeners();
        this.handleScroll();
    }

    buildDesktopToc(tocContainer) {
        if (!tocContainer) return;

        tocContainer.classList.remove('is-empty');
        tocContainer.innerHTML = '';

        const header = document.createElement('div');
        header.className = 'toc-header';
        header.textContent = 'On This Page';

        const list = document.createElement('ul');
        list.className = 'toc-list';

        this.headings.forEach((heading) => {
            const item = document.createElement('li');
            item.className = 'toc-item';
            item.appendChild(this.createTocLink(heading, false));
            list.appendChild(item);
        });

        tocContainer.appendChild(header);
        tocContainer.appendChild(list);
    }

    buildMobileToc() {
        const mobileTocContent = document.getElementById('mobileTocContent');
        if (!mobileTocContent) return;

        mobileTocContent.innerHTML = '';

        this.headings.forEach((heading) => {
            mobileTocContent.appendChild(this.createTocLink(heading, true));
        });
    }

    createTocLink(heading, closeMobileOnClick) {
        const link = document.createElement('a');
        link.href = `#${heading.id}`;
        link.className = `toc-link toc-${heading.tagName.toLowerCase()}`;
        link.textContent = heading.textContent.trim();
        link.setAttribute('data-heading-id', heading.id);

        link.addEventListener('click', (e) => {
            e.preventDefault();
            this.scrollToHeading(heading.id);

            if (closeMobileOnClick) {
                const mobileToc = document.getElementById('mobileToc');
                if (mobileToc) mobileToc.classList.remove('active');
            }
        });

        return link;
    }

    calculatePositions() {
        this.headingPositions.clear();

        this.headings.forEach((heading) => {
            const top = heading.getBoundingClientRect().top + window.scrollY;
            this.headingPositions.set(heading.id, top);
        });
    }

    scrollToHeading(headingId) {
        this.calculatePositions();
        const position = this.headingPositions.get(headingId);
        if (position === undefined) return;

        window.scrollTo({ top: position - 76, behavior: 'smooth' });
        this.updateActiveLinks(headingId);
    }

    setupListeners() {
        window.addEventListener('scroll', () => {
            clearTimeout(this.scrollTimer);
            this.scrollTimer = setTimeout(() => this.handleScroll(), 60);
        }, { passive: true });

        window.addEventListener('resize', () => {
            this.calculatePositions();
            this.handleScroll();
        });

        window.addEventListener('load', () => {
            this.calculatePositions();
            this.handleScroll();
        });

        if (window.MathJax?.startup?.promise) {
            window.MathJax.startup.promise.then(() => {
                this.calculatePositions();
                this.handleScroll();
            });
        }
    }

    handleScroll() {
        if (this.headings.length === 0) return;

        const scrollY = window.scrollY;
        let activeId = this.headings[0].id;

        for (const heading of this.headings) {
            const position = this.headingPositions.get(heading.id);
            if (position !== undefined && position <= scrollY + 120) {
                activeId = heading.id;
            }
        }

        this.updateActiveLinks(activeId);
    }

    updateActiveLinks(activeId) {
        const activeIndex = this.headings.findIndex((h) => h.id === activeId);
        if (activeIndex === -1) return;

        document.querySelectorAll('.toc-link').forEach((link) => {
            const id = link.getAttribute('data-heading-id');
            const index = this.headings.findIndex((h) => h.id === id);
            if (index === -1) return;

            link.classList.toggle('active', index === activeIndex);
            link.classList.toggle('passed', index < activeIndex);
        });
    }
}

window.TocManager = TocManager;
