class MathManager {
    constructor() {
        this.init();
    }

    init() {
        this.enforceLtrForCodeAndMath();

        if (window.MathJax?.typesetPromise) {
            window.MathJax.typesetPromise()
                .then(() => this.enforceLtrForCodeAndMath())
                .catch((err) => console.error('MathJax typeset failed:', err));
        }
    }

    enforceLtrForCodeAndMath() {
        document.querySelectorAll('pre, code, .cell-input, mjx-container, .output-latex').forEach((el) => {
            el.setAttribute('dir', 'ltr');
        });
    }
}

window.MathManager = MathManager;
