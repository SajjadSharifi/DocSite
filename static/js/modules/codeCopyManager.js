class CodeCopyManager {
    constructor() {
        this.addCopyButtons();
    }

    addCopyButtons() {
        const blocks = document.querySelectorAll('.document-content pre, .cell-input pre');

        blocks.forEach((block) => {
            if (block.querySelector('.copy-button')) return;

            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'copy-button';
            button.title = 'کپی کد';
            button.setAttribute('aria-label', 'کپی کد');
            button.innerHTML = '<svg class="icon"><use href="#icon-copy"></use></svg>';

            button.addEventListener('click', () => this.copyCode(button, block));
            block.appendChild(button);
        });
    }

    async copyCode(button, block) {
        const codeEl = block.querySelector('code');
        const text = codeEl ? codeEl.textContent : block.textContent;

        try {
            await navigator.clipboard.writeText(text);
            button.classList.add('copied');
            button.innerHTML = '<svg class="icon"><use href="#icon-check"></use></svg>';

            setTimeout(() => {
                button.classList.remove('copied');
                button.innerHTML = '<svg class="icon"><use href="#icon-copy"></use></svg>';
            }, 1500);
        } catch (err) {
            console.error('Failed to copy:', err);
        }
    }
}

window.CodeCopyManager = CodeCopyManager;
