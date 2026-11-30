
export class IntegrationManager {
    constructor(options = {}) {
        this.systems = new Map();
        this.initialized = false;
        this.disposed = false;

        this.onError = options.onError ?? ((name, error) => {
            console.error(`[IntegrationManager] ${name}:`, error);
        });
    }

    register(name, system, options = {}) {
        if (this.disposed) {
            throw new Error("IntegrationManager has been disposed.");
        }

        if (!name || !system) {
            throw new Error("A system name and instance are required.");
        }

        if (this.systems.has(name)) {
            throw new Error(`System already registered: ${name}`);
        }

        this.systems.set(name, {
            instance: system,
            enabled: options.enabled ?? true,
            priority: options.priority ?? 0,
            initialized: false
        });

        return system;
    }

    get(name) {
        return this.systems.get(name)?.instance ?? null;
    }

    async initialize() {
        if (this.disposed) {
            throw new Error("Cannot initialize a disposed manager.");
        }

        if (this.initialized) return;

        const ordered = [...this.systems.entries()]
            .sort((a, b) => a[1].priority - b[1].priority);

        for (const [name, entry] of ordered) {
            if (!entry.enabled) continue;

            try {
                if (typeof entry.instance.initialize === "function") {
                    await entry.instance.initialize();
                }

                entry.initialized = true;
            } catch (error) {
                this.onError(name, error);
                throw error;
            }
        }

        this.initialized = true;
    }

    update(deltaTime, context = {}) {
        if (!this.initialized || this.disposed) return;

        for (const [name, entry] of this.systems) {
            if (!entry.enabled || !entry.initialized) continue;

            try {
                if (typeof entry.instance.update === "function") {
                    entry.instance.update(deltaTime, context);
                }
            } catch (error) {
                this.onError(name, error);
            }
        }
    }

    enable(name) {
        const entry = this.systems.get(name);

        if (!entry) return false;

        entry.enabled = true;
        return true;
    }

    disable(name) {
        const entry = this.systems.get(name);

        if (!entry) return false;

        entry.enabled = false;
        return true;
    }

    unregister(name) {
        const entry = this.systems.get(name);

        if (!entry) return false;

        try {
            if (typeof entry.instance.dispose === "function") {
                entry.instance.dispose();
            }
        } catch (error) {
            this.onError(name, error);
        }

        this.systems.delete(name);
        return true;
    }

    getStatus() {
        return [...this.systems.entries()].map(([name, entry]) => ({
            name,
            enabled: entry.enabled,
            initialized: entry.initialized
        }));
    }

    dispose() {
        if (this.disposed) return;

        const entries = [...this.systems.entries()].reverse();

        for (const [name, entry] of entries) {
            try {
                if (typeof entry.instance.dispose === "function") {
                    entry.instance.dispose();
                }
            } catch (error) {
                this.onError(name, error);
            }
        }

        this.systems.clear();
        this.initialized = false;
        this.disposed = true;
    }
}
