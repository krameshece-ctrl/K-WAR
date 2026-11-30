
import {
  GAME_CONFIG,
  GAME_STATES
} from "./config.js";

export class GameManager {
  constructor({
    hud = null,
    world = null,
    maps = null,
    characters = null,
    weapons = null,
    bots = null,
    shop = null,
    radar = null,
    audio = null,
    effects = null,
    playerController = null,
    cameraController = null,

    onStateChange = null,
    onBattleStart = null,
    onBattleEnd = null,
    onLobbyReturn = null
  } = {}) {
    this.systems = {
      hud,
      world,
      maps,
      characters,
      weapons,
      bots,
      shop,
      radar,
      audio,
      effects,
      playerController,
      cameraController
    };

    this.callbacks = {
      onStateChange,
      onBattleStart,
      onBattleEnd,
      onLobbyReturn
    };

    this.state = GAME_STATES.LOBBY;

    this.battleDuration =
      GAME_CONFIG.battle.duration;

    this.remainingTime =
      this.battleDuration;

    this.blueScore = 0;
    this.redScore = 0;

    this.battleNumber = 0;

    this.battleActive = false;
    this.transitioning = false;

    this.playerWon = false;
    this.lastReward = 0;

    this.lastBattleResult = null;

    this.updateCallbacks = new Set();

    this.disposed = false;
  }

  // ----------------------------------
  // GETTERS
  // ----------------------------------

  getState() {
    return this.state;
  }

  isLobby() {
    return this.state === GAME_STATES.LOBBY;
  }

  isShop() {
    return this.state === GAME_STATES.SHOP;
  }

  isBattle() {
    return this.state === GAME_STATES.BATTLE;
  }

  isResults() {
    return this.state === GAME_STATES.RESULTS;
  }

  getRemainingTime() {
    return this.remainingTime;
  }

  getScores() {
    return {
      blue: this.blueScore,
      red: this.redScore
    };
  }

  // ----------------------------------
  // STATE MANAGEMENT
  // ----------------------------------

  setState(newState) {
    if (this.disposed) return false;

    const validStates = Object.values(GAME_STATES);

    if (!validStates.includes(newState)) {
      console.error(
        "Invalid game state:",
        newState
      );

      return false;
    }

    if (this.state === newState) {
      return true;
    }

    const previousState = this.state;

    this.state = newState;

    this.callbacks.onStateChange?.({
      previousState,
      currentState: newState
    });

    return true;
  }

  // ----------------------------------
  // OPEN SHOP
  // ----------------------------------

  openShop() {
    if (!this.isLobby()) {
      return false;
    }

    const shop = this.systems.shop;

    if (!shop) {
      console.warn("Shop system is not connected.");
      return false;
    }

    this.setState(GAME_STATES.SHOP);

    shop.open();

    return true;
  }

  closeShop() {
    if (!this.isShop()) {
      return false;
    }

    this.systems.shop?.close();

    this.setState(GAME_STATES.LOBBY);

    return true;
  }

  // ----------------------------------
  // START BATTLE
  // ----------------------------------

  async startBattle() {
    if (
      this.disposed ||
      this.transitioning ||
      !this.isLobby()
    ) {
      return false;
    }

    this.transitioning = true;

    try {
      this.systems.shop?.close();

      this.remainingTime = this.battleDuration;

      this.blueScore = 0;
      this.redScore = 0;

      this.playerWon = false;
      this.lastReward = 0;

      this.battleNumber++;

      this.systems.effects?.clear?.();

      this.systems.weapons?.resetCombatState?.();

      this.systems.hud?.hideResults?.();

      if (this.systems.maps?.createMap) {
        await this.systems.maps.createMap();
      }

      if (this.disposed) return false;

      this.systems.characters?.createCombatCharacters?.();

      if (this.systems.bots?.reset) {
        this.systems.bots.reset();
      }

      this.systems.bots?.start?.();

      this.battleActive = true;

      this.setState(GAME_STATES.BATTLE);

      this.systems.hud?.startBattle?.();

      this.systems.radar?.update?.();

      this.systems.audio?.startMusic?.();

      this.callbacks.onBattleStart?.({
        battleNumber: this.battleNumber,
        duration: this.battleDuration
      });

      return true;
    } catch (error) {
      console.error(
        "Could not start battle:",
        error
      );

      this.battleActive = false;

      this.setState(GAME_STATES.LOBBY);

      this.systems.hud?.showLobbyHUD?.();

      return false;
    } finally {
      this.transitioning = false;
    }
  }

  // ----------------------------------
  // SCORE MANAGEMENT
  // ----------------------------------

  setScores(blue, red) {
    this.blueScore = Math.max(
      0,
      Math.floor(Number(blue) || 0)
    );

    this.redScore = Math.max(
      0,
      Math.floor(Number(red) || 0)
    );

    this.systems.hud?.setScore?.(
      this.blueScore,
      this.redScore
    );
  }

  addKill(team) {
    if (!this.isBattle()) return false;

    if (team === "blue") {
      this.blueScore++;
    } else if (team === "red") {
      this.redScore++;
    } else {
      return false;
    }

    this.systems.hud?.setScore?.(
      this.blueScore,
      this.redScore
    );

    return true;
  }

  // ----------------------------------
  // BATTLE TIMER
  // ----------------------------------

  update(deltaTime) {
    if (
      this.disposed ||
      !this.battleActive ||
      !this.isBattle()
    ) {
      return;
    }

    if (
      !Number.isFinite(deltaTime) ||
      deltaTime <= 0
    ) {
      return;
    }

    const safeDelta = Math.min(
      deltaTime,
      0.1
    );

    this.remainingTime = Math.max(
      0,
      this.remainingTime - safeDelta
    );

    if (this.remainingTime <= 0) {
      this.endBattle();
    }
  }

  // ----------------------------------
  // END BATTLE
  // ----------------------------------

  endBattle() {
    if (
      !this.battleActive ||
      !this.isBattle()
    ) {
      return false;
    }

    this.battleActive = false;

    this.remainingTime = 0;

    this.systems.bots?.stop?.();

    this.systems.audio?.stopMusic?.();

    this.playerWon =
      this.blueScore > this.redScore;

    // A tie is not a victory.

    this.lastReward = this.playerWon
      ? GAME_CONFIG.battle.rewardForWinning
      : 0;

    if (this.lastReward > 0) {
      this.systems.weapons?.addCash?.(
        this.lastReward
      );
    }

    this.lastBattleResult = {
      battleNumber: this.battleNumber,
      blueScore: this.blueScore,
      redScore: this.redScore,
      playerWon: this.playerWon,
      tied: this.blueScore === this.redScore,
      reward: this.lastReward
    };

    this.setState(GAME_STATES.RESULTS);

    this.systems.hud?.showResults?.({
      blueScore: this.blueScore,
      redScore: this.redScore,
      playerWon: this.playerWon,
      reward: this.lastReward
    });

    if (this.playerWon) {
      this.systems.audio?.playVictory?.();
    } else {
      this.systems.audio?.playDefeat?.();
    }

    this.callbacks.onBattleEnd?.(
      this.lastBattleResult
    );

    return true;
  }

  // ----------------------------------
  // RETURN TO LOBBY
  // ----------------------------------

  async returnToLobby() {
    if (
      this.disposed ||
      this.transitioning ||
      !this.isResults()
    ) {
      return false;
    }

    this.transitioning = true;

    try {
      this.battleActive = false;

      this.systems.bots?.stop?.();

      this.systems.effects?.clear?.();

      this.systems.radar?.clear?.();

      this.systems.maps?.clear?.();

      this.systems.characters?.clearCombatCharacters?.();

      this.systems.weapons?.resetCombatState?.();

      this.systems.hud?.hideResults?.();

      this.setState(GAME_STATES.LOBBY);

      this.systems.hud?.showLobbyHUD?.();

      this.systems.audio?.stopMusic?.();

      this.callbacks.onLobbyReturn?.();

      return true;
    } catch (error) {
      console.error(
        "Could not return to lobby:",
        error
      );

      return false;
    } finally {
      this.transitioning = false;
    }
  }

  // ----------------------------------
  // MANUAL REWARD
  // ----------------------------------

  awardPlayer(amount) {
    if (
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      return false;
    }

    this.systems.weapons?.addCash?.(amount);

    return true;
  }

  // ----------------------------------
  // REGISTER UPDATE CALLBACKS
  // ----------------------------------

  onUpdate(callback) {
    if (typeof callback !== "function") {
      return () => {};
    }

    this.updateCallbacks.add(callback);

    return () => {
      this.updateCallbacks.delete(callback);
    };
  }

  updateSystems(deltaTime) {
    if (this.disposed) return;

    for (const callback of this.updateCallbacks) {
      callback(deltaTime, this.state);
    }

    if (this.isBattle()) {
      this.update(deltaTime);
    }
  }

  // ----------------------------------
  // RESET GAME
  // ----------------------------------

  reset() {
    if (this.disposed) return;

    this.battleActive = false;

    this.remainingTime = this.battleDuration;

    this.blueScore = 0;
    this.redScore = 0;

    this.playerWon = false;
    this.lastReward = 0;

    this.lastBattleResult = null;

    this.systems.bots?.stop?.();

    this.systems.effects?.clear?.();

    this.systems.hud?.hideResults?.();

    this.setState(GAME_STATES.LOBBY);
  }

  // ----------------------------------
  // CLEANUP
  // ----------------------------------

  dispose() {
    if (this.disposed) return;

    this.battleActive = false;

    this.systems.bots?.stop?.();

    this.systems.audio?.stopMusic?.();

    this.updateCallbacks.clear();

    this.disposed = true;
  }
}

export default GameManager;
