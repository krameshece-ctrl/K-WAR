
export class SaveSystem {
    constructor(options = {}) {
        this.storageKey = options.storageKey ?? "krithik_tps_settings";

        this.defaults = {
            graphics: {
                quality: "high",
                shadows: true,
                antialias: true,
                resolution: 1
            },

            audio: {
                master: 1,
                music: 0.65,
                effects: 1
            },

            controls: {
                sensitivity: 1,
                invertY: false,
                vibration: true
            },

            gameplay: {
                showDamageNumbers: true,
                showKillFeed: true,
                autoReload: false
            }
        };

        this.settings = this.load();
    }

    cloneDefaults() {
        return JSON.parse(JSON.stringify(this.defaults));
    }

    mergeDefaults(saved) {
        const result = this.cloneDefaults();

        if (!saved || typeof saved !== "object") {
            return result;
        }

        for (const section of Object.keys(result)) {
            if (
                saved[section] &&
                typeof saved[section] === "object"
            ) {
                Object.assign(result[section], saved[section]);
            }
        }

        return result;
    }

    load() {
        try {
            const saved = localStorage.getItem(this.storageKey);

            if (!saved) {
                return this.cloneDefaults();
            }

            return this.mergeDefaults(JSON.parse(saved));
        } catch (error) {
            console.warn("Settings could not be loaded:", error);
            return this.cloneDefaults();
        }
    }

    save() {
        try {
            localStorage.setItem(
                this.storageKey,
                JSON.stringify(this.settings)
            );

            return true;
        } catch (error) {
            console.warn("Settings could not be saved:", error);
            return false;
        }
    }

    get(section, key) {
        if (!this.settings[section]) {
            return undefined;
        }

        return this.settings[section][key];
    }

    set(section, key, value) {
        if (!this.settings[section]) {
            return false;
        }

        this.settings[section][key] = value;

        return this.save();
    }

    getSection(section) {
        return this.settings[section]
            ? { ...this.settings[section] }
            : null;
    }

    updateSection(section, values) {
        if (
            !this.settings[section] ||
            !values ||
            typeof values !== "object"
        ) {
            return false;
        }

        Object.assign(this.settings[section], values);

        return this.save();
    }

    reset() {
        this.settings = this.cloneDefaults();
        return this.save();
    }

    exportSettings() {
        return JSON.stringify(this.settings, null, 2);
    }

    importSettings(json) {
        try {
            const parsed = JSON.parse(json);

            this.settings = this.mergeDefaults(parsed);

            return this.save();
        } catch (error) {
            console.warn("Invalid settings import:", error);
            return false;
        }
    }
}
