
import * as THREE from "three";

import { GAME_CONFIG } from "./config.js";
import { world } from "./world.js";
import { assets } from "./assets.js";
import { characters } from "./characters.js";

import { PlayerController } from "./player.js";
import { ThirdPersonCamera } from "./camera.js";
import { WeaponSystem } from "./weapons.js";
import { CombatBotAI } from "./bots.js";
import { MapSystem } from "./maps.js";
import { RadarSystem } from "./radar.js";
import { AudioSystem } from "./audio.js";
import { EffectsSystem } from "./effects.js";
import { HUDSystem } from "./hud.js";
import { ShopSystem } from "./shop.js";
import { ControlsSystem } from "./controls.js";
import { GameManager } from "./game.js";
import { LobbySystem } from "./lobby.js";

class KRITHIKTPSGame {
  constructor() {
    this.scene = null;
    this.camera = null;
    this.renderer = null;

    this.player = null;
    this.lobbyBots = [];

    this.systems = {};
    this.clock = new THREE.Clock();

    this.running = false;
    this.initialized = false;
    this.animationFrame = null;

    this.lastFrameTime = 0;
    this.frameInterval = 1 / 120;

    this.container = document.getElementById("game");

    this.handleResize = this.handleResize.bind(this);
    this.animate = this.animate.bind(this);
    this.handleVisibility = this.handleVisibility.bind(this);
  }

  async initialize() {
    if (this.initialized) return;

    if (!this.container) {
      throw new Error('The HTML element "#game" was not found.');
    }

    this.showLoading("Preparing KRITHIK TPS WAR...");

    try {
      this.createWorld();
      this.createCamera();
      this.createRenderer();

      this.createCoreSystems();

      await this.loadAssets();

      await this.createLobby();

      this.createPlayerSystems();
      this.connectGameSystems();
      this.createControls();

      this.addEventListeners();

      this.initialized = true;
      this.running = true;

      this.hideLoading();
      this.clock.start();

      this.animate();

      console.log("KRITHIK TPS WAR initialized successfully.");
    } catch (error) {
      console.error("Game initialization failed:", error);
      this.showError(
        "The game could not start. Check that all required files and 3D assets are available."
      );
      throw error;
    }
  }

  createWorld() {
    this.scene = world.createScene();
  }

  createCamera() {
    this.camera = new THREE.PerspectiveCamera(
      GAME_CONFIG.camera.fieldOfView,
      window.innerWidth / window.innerHeight,
      GAME_CONFIG.camera.near,
      GAME_CONFIG.camera.far
    );

    this.camera.position.set(0, 3, 7);
  }

  createRenderer() {
    this.renderer = world.createRenderer(this.container);

    if (!this.renderer) {
      throw new Error("The Three.js renderer could not be created.");
    }

    this.renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, 2)
    );

    this.renderer.setSize(
      window.innerWidth,
      window.innerHeight
    );

    this.renderer.domElement.style.display = "block";
    this.renderer.domElement.style.width = "100%";
    this.renderer.domElement.style.height = "100%";

    if (!this.renderer.domElement.parentElement) {
      this.container.appendChild(this.renderer.domElement);
    }
  }

  createCoreSystems() {
    this.systems.hud = new HUDSystem();

    this.systems.maps = new MapSystem({
      scene: this.scene,
      worldSystem: world
    });

    this.systems.audio = new AudioSystem({
      camera: this.camera
    });

    this.systems.effects = new EffectsSystem({
      scene: this.scene,
      camera: this.camera
    });
  }

  async loadAssets() {
    this.showLoading("Loading character models...");

    if (typeof characters.loadCharacterModel === "function") {
      await characters.loadCharacterModel();
    }

    this.showLoading("Loading audio...");

    if (this.systems.audio?.loadAllSounds) {
      try {
        await this.systems.audio.loadAllSounds();
      } catch (error) {
        console.warn("Some audio files could not be loaded:", error);
      }
    }
  }

  async createLobby() {
    this.showLoading("Creating the lobby...");

    this.systems.lobby = new LobbySystem({
      scene: this.scene,
      characters,
      hud: this.systems.hud,
      world,
      shop: null,
      gameManager: null
    });

    const lobbyData = await this.systems.lobby.initialize();

    this.player = lobbyData.player;
    this.lobbyBots = lobbyData.bots || [];

    if (!this.player) {
      throw new Error("The player character was not created.");
    }

    this.camera.position.set(0, 3, 7);
  }

  createPlayerSystems() {
    const collisionTest = (position, actor) => {
      return this.systems.maps.collisionTest(
        position,
        actor
      );
    };

    this.systems.playerController = new PlayerController({
      player: this.player,
      camera: this.camera,
      domElement: this.renderer.domElement,
      characterManager: characters,
      collisionTest
    });

    this.systems.cameraController = new ThirdPersonCamera({
      camera: this.camera,
      player: this.player,
      domElement: this.renderer.domElement,
      collisionTest: (origin, desiredPosition) =>
        this.systems.maps.cameraCollisionTest(
          origin,
          desiredPosition
        )
    });

    if (this.systems.audio?.setCamera) {
      this.systems.audio.setCamera(this.camera);
    }
  }

  connectGameSystems() {
    this.systems.weapons = new WeaponSystem({
      player: this.player,
      camera: this.camera,
      scene: this.scene,

      onWeaponChanged: (weapon) => {
        this.systems.hud.setWeaponName?.(
          weapon?.name || "No weapon"
        );
      },

      onAmmoChanged: (ammo, reserve) => {
        this.systems.hud.setAmmo?.(ammo, reserve);
      },

      onShot: (weapon, position) => {
        this.systems.effects.createMuzzleFlash?.(
          position,
          this.player
        );

        this.systems.audio.playGunshot?.(weapon?.category);
      },

      onPurchase: () => {
        this.systems.hud.updateCash?.(
          this.systems.weapons.cash
        );
      }
    });

    this.systems.bots = new CombatBotAI({
      characters,
      scene: this.scene,
      weaponSystem: this.systems.weapons,
      player: this.player,

      collisionTest: (...args) =>
        this.systems.maps.collisionTest(...args),

      coverPoints: this.systems.maps.coverPoints
    });

    this.systems.radar = new RadarSystem({
      player: this.player,
      bots: [],
      mapSystem: this.systems.maps,
      radarCanvas: document.getElementById("radar"),
      mapCanvas: document.getElementById("map")
    });

    this.systems.shop = new ShopSystem({
      weaponSystem: this.systems.weapons,
      hud: this.systems.hud,

      onPurchase: () => {
        this.systems.hud.updateCash?.(
          this.systems.weapons.cash
        );
      },

      onEquip: (weapon) => {
        this.systems.hud.setWeaponName?.(
          weapon?.name || "No weapon"
        );
      }
    });

    this.systems.game = new GameManager({
      hud: this.systems.hud,
      world,
      maps: this.systems.maps,
      characters,
      weapons: this.systems.weapons,
      bots: this.systems.bots,
      shop: this.systems.shop,
      radar: this.systems.radar,
      audio: this.systems.audio,
      effects: this.systems.effects,
      playerController: this.systems.playerController,
      cameraController: this.systems.cameraController
    });

    this.systems.lobby.gameManager = this.systems.game;
    this.systems.lobby.shop = this.systems.shop;
  }

  createControls() {
    this.systems.controls = new ControlsSystem({
      onFire: () => {
        if (!this.systems.game.isBattle()) return;

        this.systems.weapons.fire(
          this.scene.children
        );
      },

      onReload: () => {
        this.systems.weapons.reload();
      },

      onJump: () => {
        this.systems.playerController.jump();
      },

      onAim: (aiming) => {
        this.systems.cameraController.setAiming(aiming);
      },

      onSprint: (sprinting) => {
        this.systems.playerController.setSprinting?.(
          sprinting
        );
      },

      onInteract: () => {
        if (this.systems.game.isLobby()) {
          this.systems.lobby.openShop();
        }
      }
    });
  }

  addEventListeners() {
    window.addEventListener("resize", this.handleResize);

    document.addEventListener(
      "visibilitychange",
      this.handleVisibility
    );
  }

  handleResize() {
    if (!this.camera || !this.renderer) return;

    this.camera.aspect =
      window.innerWidth / window.innerHeight;

    this.camera.updateProjectionMatrix();

    this.renderer.setSize(
      window.innerWidth,
      window.innerHeight
    );

    this.renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, 2)
    );
  }

  handleVisibility() {
    if (document.hidden) {
      this.clock.stop();
    } else if (this.running) {
      this.clock.start();
    }
  }

  animate() {
    if (!this.running) return;

    this.animationFrame = requestAnimationFrame(
      this.animate
    );

    const deltaTime = Math.min(
      this.clock.getDelta(),
      0.05
    );

    if (!Number.isFinite(deltaTime) || deltaTime <= 0) {
      return;
    }

    this.update(deltaTime);

    this.renderer.render(
      this.scene,
      this.camera
    );
  }

  update(deltaTime) {
    if (!this.initialized) return;

    const battleActive =
      this.systems.game?.isBattle?.() || false;

    if (battleActive) {
      this.systems.playerController?.update(deltaTime);
      this.systems.bots?.update?.(deltaTime);
      this.systems.weapons?.update?.(deltaTime);
      this.systems.effects?.update?.(deltaTime);
      this.systems.radar?.update?.();
      this.systems.audio?.updateMovement?.(
        this.player,
        deltaTime
      );
    } else {
      this.systems.lobby?.update?.(deltaTime);
      this.systems.playerController?.update(deltaTime);
    }

    this.systems.cameraController?.update(deltaTime);
    this.systems.characters?.update?.(deltaTime);
    characters.update?.(deltaTime);

    this.systems.game?.update?.(deltaTime);
  }

  showLoading(message) {
    let overlay = document.getElementById(
      "gameLoadingOverlay"
    );

    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "gameLoadingOverlay";

      Object.assign(overlay.style, {
        position: "fixed",
        inset: "0",
        zIndex: "10000",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "column",
        background: "#080d16",
        color: "#ffffff",
        fontFamily: "Arial, sans-serif",
        textAlign: "center",
        padding: "24px"
      });

      const title = document.createElement("h1");
      title.textContent = "KRITHIK TPS WAR";
      title.style.letterSpacing = "4px";

      const status = document.createElement("p");
      status.id = "gameLoadingStatus";

      overlay.append(title, status);
      document.body.appendChild(overlay);
    }

    const status = document.getElementById(
      "gameLoadingStatus"
    );

    if (status) status.textContent = message;
  }

  hideLoading() {
    const overlay = document.getElementById(
      "gameLoadingOverlay"
    );

    if (overlay) overlay.remove();
  }

  showError(message) {
    this.showLoading("GAME ERROR");

    const status = document.getElementById(
      "gameLoadingStatus"
    );

    if (status) {
      status.textContent = message;
      status.style.color = "#ff7777";
    }
  }

  dispose() {
    this.running = false;

    if (this.animationFrame !== null) {
      cancelAnimationFrame(this.animationFrame);
    }

    window.removeEventListener(
      "resize",
      this.handleResize
    );

    document.removeEventListener(
      "visibilitychange",
      this.handleVisibility
    );

    Object.values(this.systems).forEach((system) => {
      try {
        system?.dispose?.();
      } catch (error) {
        console.warn("System cleanup failed:", error);
      }
    });

    this.renderer?.dispose();

    this.initialized = false;
  }
}

const game = new KRITHIKTPSGame();

window.KRITHIK_TPS_WAR = game;

game.initialize().catch((error) => {
  console.error("KRITHIK TPS WAR startup error:", error);
});

export default game;
