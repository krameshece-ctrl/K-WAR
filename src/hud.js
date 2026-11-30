
import { GAME_CONFIG } from "./config.js";

export class HUDSystem {
  constructor() {
    this.elements = {
      timer: document.getElementById("timer"),
      score: document.getElementById("score"),
      health: document.getElementById("hp"),
      cash: document.getElementById("cash"),
      weaponName: document.getElementById("weaponName"),

      lobbyStatus: document.getElementById("lobbyStatus"),

      result: document.getElementById("result"),
      resultTitle: document.getElementById("resultTitle"),
      resultText: document.getElementById("resultText"),

      toast: document.getElementById("toast"),

      radar: document.getElementById("radar"),
      map: document.getElementById("map"),

      warHud: document.getElementById("warHud"),
      lobby: document.getElementById("lobby")
    };

    this.battleDuration = GAME_CONFIG.battle.duration;
    this.remainingTime = this.battleDuration;

    this.playerHealth = GAME_CONFIG.player.maxHealth;
    this.playerCash = GAME_CONFIG.player.startingCash;

    this.blueScore = 0;
    this.redScore = 0;

    this.currentWeapon = "Unarmed";
    this.currentAmmo = 0;
    this.maximumAmmo = 0;

    this.isReloading = false;
    this.battleActive = false;

    this.toastTimeout = null;

    this.lastDisplayedSecond = -1;

    this.updateAll();
  }

  // ----------------------------------
  // UTILITY
  // ----------------------------------

  getElement(id) {
    return document.getElementById(id);
  }

  setText(element, value) {
    if (element) {
      element.textContent = String(value);
    }
  }

  formatTime(seconds) {
    const safeSeconds = Math.max(
      0,
      Math.ceil(seconds)
    );

    const minutes = Math.floor(
      safeSeconds / 60
    );

    const remaining = safeSeconds % 60;

    return (
      String(minutes).padStart(2, "0") +
      ":" +
      String(remaining).padStart(2, "0")
    );
  }

  // ----------------------------------
  // BATTLE START
  // ----------------------------------

  startBattle() {
    this.battleActive = true;

    this.remainingTime = this.battleDuration;

    this.blueScore = 0;
    this.redScore = 0;

    this.playerHealth = GAME_CONFIG.player.maxHealth;

    this.isReloading = false;

    this.showWarHUD();

    this.updateAll();
  }

  // ----------------------------------
  // BATTLE TIMER
  // ----------------------------------

  updateTimer(deltaTime) {
    if (!this.battleActive) return false;

    this.remainingTime = Math.max(
      0,
      this.remainingTime - deltaTime
    );

    const currentSecond = Math.ceil(
      this.remainingTime
    );

    if (currentSecond !== this.lastDisplayedSecond) {
      this.lastDisplayedSecond = currentSecond;

      this.setText(
        this.elements.timer,
        this.formatTime(this.remainingTime)
      );

      this.updateTimerStyle();
    }

    if (this.remainingTime <= 0) {
      this.battleActive = false;
      return true;
    }

    return false;
  }

  updateTimerStyle() {
    const timer = this.elements.timer;

    if (!timer) return;

    timer.classList.toggle(
      "timer-danger",
      this.remainingTime <= 30
    );

    timer.classList.toggle(
      "timer-warning",
      this.remainingTime <= 60 &&
      this.remainingTime > 30
    );
  }

  // ----------------------------------
  // TEAM SCORE
  // ----------------------------------

  setScore(blue, red) {
    this.blueScore = Math.max(0, blue);
    this.redScore = Math.max(0, red);

    this.updateScore();
  }

  addKill(team) {
    if (team === "blue") {
      this.blueScore++;
    } else if (team === "red") {
      this.redScore++;
    }

    this.updateScore();
  }

  updateScore() {
    this.setText(
      this.elements.score,
      `${this.blueScore} - ${this.redScore}`
    );
  }

  // ----------------------------------
  // HEALTH
  // ----------------------------------

  setHealth(value) {
    this.playerHealth = Math.max(
      0,
      Math.min(
        GAME_CONFIG.player.maxHealth,
        value
      )
    );

    this.updateHealth();
  }

  damagePlayer(amount) {
    this.setHealth(
      this.playerHealth - amount
    );

    return this.playerHealth <= 0;
  }

  healPlayer(amount) {
    this.setHealth(
      this.playerHealth + amount
    );
  }

  updateHealth() {
    const health = this.elements.health;

    if (!health) return;

    const percentage =
      this.playerHealth /
      GAME_CONFIG.player.maxHealth * 100;

    health.textContent =
      `${Math.ceil(this.playerHealth)} HP`;

    health.style.setProperty(
      "--health-percent",
      `${percentage}%`
    );

    health.classList.toggle(
      "health-critical",
      percentage <= 25
    );

    health.classList.toggle(
      "health-warning",
      percentage <= 50 && percentage > 25
    );
  }

  // ----------------------------------
  // CASH
  // ----------------------------------

  setCash(value) {
    this.playerCash = Math.max(0, value);

    this.updateCash();
  }

  addCash(amount) {
    this.setCash(
      this.playerCash + amount
    );
  }

  spendCash(amount) {
    if (amount > this.playerCash) {
      this.showToast("Not enough money!");
      return false;
    }

    this.setCash(
      this.playerCash - amount
    );

    return true;
  }

  updateCash() {
    this.setText(
      this.elements.cash,
      `$${this.playerCash.toLocaleString("en-US")}`
    );
  }

  // ----------------------------------
  // WEAPON DISPLAY
  // ----------------------------------

  setWeapon(name) {
    this.currentWeapon = name;

    this.setText(
      this.elements.weaponName,
      name
    );
  }

  setAmmo(current, maximum) {
    this.currentAmmo = Math.max(0, current);
    this.maximumAmmo = Math.max(0, maximum);

    this.updateAmmo();
  }

  updateAmmo() {
    const ammo = this.getElement("ammo");

    if (ammo) {
      ammo.textContent =
        `${this.currentAmmo} / ${this.maximumAmmo}`;
    }
  }

  setReloading(value) {
    this.isReloading = Boolean(value);

    const reloadStatus =
      this.getElement("reloadStatus");

    if (reloadStatus) {
      reloadStatus.textContent =
        this.isReloading ? "RELOADING..." : "";
    }
  }

  // ----------------------------------
  // HIT INDICATOR
  // ----------------------------------

  showHitMarker() {
    const marker = this.getElement("hitMarker");

    if (!marker) return;

    marker.classList.remove("hit-active");

    void marker.offsetWidth;

    marker.classList.add("hit-active");

    setTimeout(() => {
      marker.classList.remove("hit-active");
    }, 140);
  }

  // ----------------------------------
  // KILL NOTIFICATIONS
  // ----------------------------------

  showKillMessage(message) {
    const element = this.getElement("killMessage");

    if (!element) return;

    element.textContent = message;

    element.classList.add("kill-visible");

    clearTimeout(this.killTimeout);

    this.killTimeout = setTimeout(() => {
      element.classList.remove("kill-visible");
    }, 2200);
  }

  // ----------------------------------
  // TOAST NOTIFICATIONS
  // ----------------------------------

  showToast(message, duration = 2500) {
    const toast = this.elements.toast;

    if (!toast) {
      console.info(message);
      return;
    }

    toast.textContent = message;

    toast.classList.add("toast-visible");

    clearTimeout(this.toastTimeout);

    this.toastTimeout = setTimeout(() => {
      toast.classList.remove("toast-visible");
    }, duration);
  }

  // ----------------------------------
  // MATCH RESULT
  // ----------------------------------

  showResults({
    blueScore = this.blueScore,
    redScore = this.redScore,
    playerWon = false,
    reward = 0
  } = {}) {
    this.battleActive = false;

    const result = this.elements.result;

    if (result) {
      result.classList.remove("hidden");
    }

    this.setText(
      this.elements.resultTitle,
      playerWon ? "VICTORY!" : "DEFEAT"
    );

    this.setText(
      this.elements.resultText,
      `Blue Team: ${blueScore} | Red Team: ${redScore}\n` +
      `Reward earned: $${reward.toLocaleString("en-US")}`
    );

    if (result) {
      result.classList.toggle(
        "victory",
        playerWon
      );

      result.classList.toggle(
        "defeat",
        !playerWon
      );
    }
  }

  hideResults() {
    if (this.elements.result) {
      this.elements.result.classList.add("hidden");
    }
  }

  // ----------------------------------
  // LOBBY
  // ----------------------------------

  showLobbyHUD() {
    if (this.elements.lobby) {
      this.elements.lobby.classList.remove("hidden");
    }

    if (this.elements.warHud) {
      this.elements.warHud.classList.add("hidden");
    }

    this.hideResults();
  }

  showWarHUD() {
    if (this.elements.lobby) {
      this.elements.lobby.classList.add("hidden");
    }

    if (this.elements.warHud) {
      this.elements.warHud.classList.remove("hidden");
    }

    this.hideResults();
  }

  setLobbyStatus(message) {
    this.setText(
      this.elements.lobbyStatus,
      message
    );
  }

  // ----------------------------------
  // COMPLETE HUD UPDATE
  // ----------------------------------

  updateAll() {
    this.setText(
      this.elements.timer,
      this.formatTime(this.remainingTime)
    );

    this.updateScore();
    this.updateHealth();
    this.updateCash();
    this.updateAmmo();

    this.setText(
      this.elements.weaponName,
      this.currentWeapon
    );

    this.updateTimerStyle();
  }

  // ----------------------------------
  // CLEANUP
  // ----------------------------------

  dispose() {
    clearTimeout(this.toastTimeout);
    clearTimeout(this.killTimeout);
  }
}

export default HUDSystem;
