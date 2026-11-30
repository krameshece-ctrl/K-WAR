
export class CombatStats {
    constructor() {
        this.reset();
    }

    reset() {
        this.stats = {
            kills: 0,
            deaths: 0,
            assists: 0,
            headshots: 0,
            shotsFired: 0,
            shotsHit: 0,
            damageDealt: 0,
            damageReceived: 0,
            longestKillStreak: 0,
            currentKillStreak: 0,
            wins: 0,
            losses: 0
        };

        this.teamStats = {
            blue: {
                kills: 0,
                deaths: 0
            },
            red: {
                kills: 0,
                deaths: 0
            }
        };

        this.roundHistory = [];
    }

    recordShot() {
        this.stats.shotsFired++;
    }

    recordHit(damage, headshot = false) {
        this.stats.shotsHit++;
        this.stats.damageDealt += Math.max(0, damage);

        if (headshot) {
            this.stats.headshots++;
        }
    }

    recordDamageReceived(amount) {
        this.stats.damageReceived += Math.max(0, amount);
    }

    recordKill(team = "blue") {
        this.stats.kills++;
        this.stats.currentKillStreak++;

        this.stats.longestKillStreak = Math.max(
            this.stats.longestKillStreak,
            this.stats.currentKillStreak
        );

        if (this.teamStats[team]) {
            this.teamStats[team].kills++;
        }
    }

    recordDeath(team = "red") {
        this.stats.deaths++;
        this.stats.currentKillStreak = 0;

        if (this.teamStats[team]) {
            this.teamStats[team].deaths++;
        }
    }

    recordAssist() {
        this.stats.assists++;
    }

    recordRoundResult(won) {
        if (won) {
            this.stats.wins++;
        } else {
            this.stats.losses++;
        }

        this.roundHistory.push({
            won,
            kills: this.stats.kills,
            deaths: this.stats.deaths,
            assists: this.stats.assists,
            timestamp: Date.now()
        });
    }

    getAccuracy() {
        if (this.stats.shotsFired === 0) {
            return 0;
        }

        return (
            this.stats.shotsHit /
            this.stats.shotsFired
        ) * 100;
    }

    getKillDeathRatio() {
        if (this.stats.deaths === 0) {
            return this.stats.kills;
        }

        return this.stats.kills / this.stats.deaths;
    }

    getSummary() {
        return {
            ...this.stats,
            accuracy: Number(this.getAccuracy().toFixed(1)),
            killDeathRatio: Number(
                this.getKillDeathRatio().toFixed(2)
            ),
            totalRounds:
                this.stats.wins + this.stats.losses
        };
    }

    getRoundHistory() {
        return [...this.roundHistory];
    }
}

export const combatStats = new CombatStats();
