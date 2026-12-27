class UiManager {
    constructor() {
        this.setupFolderToggle();
        this.setupExternalLinks();
        this.setupImageViewer();
    }

    setupFolderToggle() {
        document.querySelectorAll('.nav-folder-header').forEach((header) => {
            header.addEventListener('click', () => {
                const folderItem = header.parentElement;
                const folderContent = header.nextElementSibling;
                const chevron = header.querySelector('.chevron');
                const isOpen = folderItem.classList.toggle('open');

                if (folderContent) folderContent.style.display = isOpen ? 'block' : 'none';
                if (chevron) chevron.textContent = isOpen ? '▼' : '▶';
            });
        });
    }

    setupExternalLinks() {
        document.querySelectorAll('.document-content a[href^="http"]').forEach((link) => {
            link.setAttribute('target', '_blank');
            link.setAttribute('rel', 'noopener noreferrer');
        });
    }

    setupImageViewer() {
        const viewer = document.createElement('div');
        viewer.className = 'image-viewer';
        viewer.id = 'imageViewer';
        document.body.appendChild(viewer);

        const closeViewer = () => {
            viewer.classList.remove('active');
            viewer.innerHTML = '';
        };

        document.addEventListener('click', (e) => {
            const img = e.target.closest('.document-content img, .markdown-cell img');
            if (!img) return;

            viewer.innerHTML = '';
            viewer.appendChild(img.cloneNode(true));
            viewer.classList.add('active');
        });

        viewer.addEventListener('click', closeViewer);
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') closeViewer();
        });
    }
}

window.UiManager = UiManager;
