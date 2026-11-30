
export class ProgressionSystem {
    constructor(options = {}) {
        this.storageKey = "krithik_tps_progression";

        this.maxLevel = options.maxLevel ?? 100;

        this.data = {
            xp: 0,
            level: 1,
            totalKills: 0,
            totalWins: 0,
            totalMatches: 0,
            totalDeaths: 0,
            ...this.load()
        };

        this.onLevelUp = options.onLevelUp ?? null;
        this.onXPChanged = options.onXPChanged ?? null;

        this.data.level = Math.min(
            this.maxLevel,
            Math.max(1, this.data.level)
        );
    }

    xpRequired(level = this.data.level) {
        return Math.floor(100 + level * 75 + level * level * 12);
    }

    getProgress() {
        const required = this.xpRequired();

        return {
            level: this.data.level,
            xp: this.data.xp,
            required,
            percentage: Math.min(
                100,
                (this.data.xp / required) * 100
            )
        };
    }

    addXP(amount, reason = "Match reward") {
        if (!Number.isFinite(amount) || amount <= 0) {
            return false;
        }

        const oldLevel = this.data.level;

        this.data.xp += Math.floor(amount);

        while (
            this.data.level < this.maxLevel &&
            this.data.xp >= this.xpRequired()
        ) {
            this.data.xp -= this.xpRequired();
            this.data.level++;
        }

        if (this.data.level >= this.maxLevel) {
            this.data.xp = Math.min(
                this.data.xp,
                this.xpRequired() - 1
            );
        }

        this.save();

        if (typeof this.onXPChanged === "function") {
            this.onXPChanged(this.getProgress(), reason);
        }

        if (this.data.level > oldLevel) {
            if (typeof this.onLevelUp === "function") {
                this.onLevelUp({
                    oldLevel,
                    newLevel: this.data.level
                });
            }
        }

        return true;
    }

    recordKill() {
        this.data.totalKills++;
        this.addXP(25, "Elimination");
        this.save();
    }

    recordDeath() {
        this.data.totalDeaths++;
        this.save();
    }

    recordMatch(won) {
        this.data.totalMatches++;

        if (won) {
            this.data.totalWins++;
            this.addXP(200, "Victory reward");
        } else {
            this.addXP(50, "Match participation");
        }

        this.save();
    }

    getStatistics() {
        return {
            ...this.data,
            winRate: this.data.totalMatches > 0
                ? (
                    this.data.totalWins /
                    this.data.totalMatches
                ) * 100
                : 0,

            killDeathRatio: this.data.totalDeaths > 0
                ? this.data.totalKills /
                    this.data.totalDeaths
                : this.data.totalKills
        };
    }

    load() {
        try {
            const saved = localStorage.getItem(this.storageKey);

            return saved ? JSON.parse(saved) : {};
        } catch (error) {
            console.warn("Could not load progression data:", error);
            return {};
        }
    }

    save() {
        try {
            localStorage.setItem(
                this.storageKey,
                JSON.stringify(this.data)
            );
        } catch (error) {
            console.warn("Could not save progression data:", error);
        }
    }

    reset() {
        this.data = {
            xp: 0,
            level: 1,
            totalKills: 0,
            totalWins: 0,
            totalMatches: 0,
            totalDeaths: 0
        };

        this.save();
    }
}
