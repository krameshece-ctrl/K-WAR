
export class LoadingScreen {
    constructor(options = {}) {
        this.title = options.title ?? "KRITHIK TPS WAR";
        this.subtitle = options.subtitle ?? "PREPARING BATTLEFIELD";

        this.progress = 0;
        this.tasks = new Map();

        this.container = null;
        this.progressBar = null;
        this.progressText = null;
        this.statusText = null;

        this.create();
    }

    create() {
        if (typeof document === "undefined") return;

        this.container = document.createElement("div");

        Object.assign(this.container.style, {
            position: "fixed",
            inset: "0",
            zIndex: "100000",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            background: "radial-gradient(circle at center, #243445, #080d14 75%)",
            color: "#ffffff",
            fontFamily: "Arial, sans-serif",
            textAlign: "center"
        });

        const heading = document.createElement("h1");
        heading.textContent = this.title;

        Object.assign(heading.style, {
            fontSize: "clamp(28px, 5vw, 58px)",
            letterSpacing: "5px",
            marginBottom: "12px"
        });

        const subtitle = document.createElement("p");
        subtitle.textContent = this.subtitle;

        Object.assign(subtitle.style, {
            fontSize: "13px",
            letterSpacing: "4px",
            color: "#9eb4c9"
        });

        const barBackground = document.createElement("div");

        Object.assign(barBackground.style, {
            width: "min(420px, 75vw)",
            height: "8px",
            background: "#263444",
            borderRadius: "20px",
            overflow: "hidden",
            marginTop: "35px"
        });

        this.progressBar = document.createElement("div");

        Object.assign(this.progressBar.style, {
            width: "0%",
            height: "100%",
            background: "linear-gradient(90deg, #138cff, #52d8ff)",
            transition: "width 0.2s ease"
        });

        barBackground.appendChild(this.progressBar);

        this.progressText = document.createElement("p");
        this.progressText.textContent = "0%";

        this.statusText = document.createElement("p");
        this.statusText.textContent = "Initializing game...";

        Object.assign(this.statusText.style, {
            color: "#a9bacb",
            fontSize: "12px",
            marginTop: "5px"
        });

        this.container.append(
            heading,
            subtitle,
            barBackground,
            this.progressText,
            this.statusText
        );

        document.body.appendChild(this.container);
    }

    addTask(name, weight = 1) {
        if (this.tasks.has(name)) return;

        this.tasks.set(name, {
            weight: Math.max(0, weight),
            progress: 0,
            completed: false
        });

        this.calculateProgress();
    }

    updateTask(name, progress, status = null) {
        const task = this.tasks.get(name);

        if (!task) return;

        task.progress = Math.max(
            0,
            Math.min(100, progress)
        );

        task.completed = task.progress >= 100;

        if (status && this.statusText) {
            this.statusText.textContent = status;
        }

        this.calculateProgress();
    }

    completeTask(name) {
        this.updateTask(name, 100, `${name} ready`);
    }

    calculateProgress() {
        let totalWeight = 0;
        let completedWeight = 0;

        for (const task of this.tasks.values()) {
            totalWeight += task.weight;

            completedWeight +=
                task.weight * task.progress / 100;
        }

        this.progress = totalWeight > 0
            ? completedWeight / totalWeight * 100
            : 0;

        this.progress = Math.round(this.progress);

        if (this.progressBar) {
            this.progressBar.style.width =
                `${this.progress}%`;
        }

        if (this.progressText) {
            this.progressText.textContent =
                `${this.progress}%`;
        }
    }

    setStatus(message) {
        if (this.statusText) {
            this.statusText.textContent = message;
        }
    }

    async finish() {
        this.progress = 100;
        this.calculateProgress();

        this.setStatus("Battlefield ready!");

        await new Promise(resolve => setTimeout(resolve, 350));

        this.hide();
    }

    hide() {
        if (!this.container) return;

        this.container.style.transition = "opacity 0.35s ease";
        this.container.style.opacity = "0";

        const element = this.container;

        setTimeout(() => {
            element.remove();

            if (this.container === element) {
                this.container = null;
            }
        }, 400);
    }

    dispose() {
        if (this.container) {
            this.container.remove();
            this.container = null;
        }

        this.tasks.clear();
    }
}
