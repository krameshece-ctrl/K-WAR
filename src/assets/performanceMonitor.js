
export class PerformanceMonitor {
    constructor(options = {}) {
        this.enabled = options.enabled ?? true;
        this.sampleInterval = options.sampleInterval ?? 500;
        this.maxSamples = options.maxSamples ?? 60;

        this.frameCount = 0;
        this.lastSampleTime = performance.now();
        this.lastFrameTime = performance.now();

        this.fps = 0;
        this.frameTime = 0;
        this.lowestFPS = Infinity;
        this.highestFPS = 0;

        this.samples = [];
        this.frameTimes = [];

        this.element = null;

        if (options.showOverlay) {
            this.createOverlay();
        }
    }

    update() {
        if (!this.enabled) return;

        const now = performance.now();

        const delta = now - this.lastFrameTime;

        this.lastFrameTime = now;
        this.frameCount++;

        this.frameTimes.push(delta);

        if (this.frameTimes.length > 120) {
            this.frameTimes.shift();
        }

        if (now - this.lastSampleTime >= this.sampleInterval) {
            const elapsed = now - this.lastSampleTime;

            this.fps = Math.round(
                this.frameCount * 1000 / elapsed
            );

            this.frameTime = this.frameTimes.length
                ? this.frameTimes.reduce((a, b) => a + b, 0) /
                    this.frameTimes.length
                : 0;

            this.lowestFPS = Math.min(
                this.lowestFPS,
                this.fps
            );

            this.highestFPS = Math.max(
                this.highestFPS,
                this.fps
            );

            this.samples.push({
                fps: this.fps,
                frameTime: this.frameTime,
                timestamp: now
            });

            if (this.samples.length > this.maxSamples) {
                this.samples.shift();
            }

            this.frameCount = 0;
            this.lastSampleTime = now;

            this.updateOverlay();
        }
    }

    createOverlay() {
        if (typeof document === "undefined") return;

        this.element = document.createElement("div");

        Object.assign(this.element.style, {
            position: "fixed",
            top: "10px",
            right: "10px",
            zIndex: "99999",
            padding: "9px 12px",
            background: "rgba(0,0,0,0.8)",
            color: "#80ffb0",
            font: "12px monospace",
            borderRadius: "6px",
            pointerEvents: "none",
            whiteSpace: "pre-line"
        });

        this.element.textContent = "Performance monitor";

        document.body.appendChild(this.element);
    }

    updateOverlay() {
        if (!this.element) return;

        this.element.textContent =
            `FPS: ${this.fps}\n` +
            `Frame time: ${this.frameTime.toFixed(2)} ms\n` +
            `Lowest FPS: ${this.lowestFPS}`;
    }

    getStats() {
        return {
            fps: this.fps,
            frameTime: this.frameTime,
            lowestFPS: this.lowestFPS,
            highestFPS: this.highestFPS,
            samples: [...this.samples]
        };
    }

    reset() {
        this.frameCount = 0;
        this.lastSampleTime = performance.now();
        this.lastFrameTime = performance.now();

        this.fps = 0;
        this.frameTime = 0;
        this.lowestFPS = Infinity;
        this.highestFPS = 0;

        this.samples = [];
        this.frameTimes = [];

        this.updateOverlay();
    }

    setEnabled(enabled) {
        this.enabled = Boolean(enabled);
    }

    dispose() {
        if (this.element) {
            this.element.remove();
            this.element = null;
        }

        this.samples = [];
        this.frameTimes = [];
    }
}
