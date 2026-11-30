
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
        this.clock = new THREE.Clock();

        this.player = null;
        this.initialized = false;
        this.running = false;
        this.disposed = false;

        this.systems = {};
        this.animationFrame = null;

        this.container = document.getElementById("game");

        this.handleResize = this.handleResize.bind(this);
        this.animate = this.animate.bind(this);
        this.handleVisibility = this.handleVisibility.bind(this);
    }

    async initialize() {
        if (this.initialized) return;

        try {
            this.showLoading("Preparing KRITHIK TPS WAR...");

            this.createRenderer();
            this.createScene();
            this.createCamera();

            this.createCoreSystems();

            await this.loadCharacterAssets();

            this.createLobby();
            this.createPlayerSystems();
            this.createCombatSystems();
            this.createGameManager();

            this.connectSystems();
            this.bindEvents();

            this.initialized = true;
            this.running = true;

            this.hideLoading();
            this.animate();

            console.log("KRITHIK TPS WAR initialized.");

        } catch (error) {
            console.error("Game initialization failed:", error);
            this.showError(error);
        }
    }

    createRenderer() {
        if (!this.container) {
            throw new Error(
                'The #game container is missing from index.html.'
            );
        }

        this.renderer = new THREE.WebGLRenderer({
            antialias: true,
            alpha: false,
            powerPreference: "high-performance"
        });

        this.renderer.setPixelRatio(
            Math.min(window.devicePixelRatio || 1, 2)
        );

        this.renderer.setSize(
            window.innerWidth,
            window.innerHeight
        );

        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        this.renderer.outputColorSpace = THREE.SRGBColorSpace;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.15;

        this.container.replaceChildren(this.renderer.domElement);
    }

    createScene() {
        this.scene =
            typeof world.createScene === "function"
                ? world.createScene()
                : new THREE.Scene();

        if (!this.scene || !this.scene.isScene) {
            this.scene = new THREE.Scene();
        }

        this.scene.background = new THREE.Color(0x91a5b5);
    }

    createCamera() {
        this.camera = new THREE.PerspectiveCamera(
            65,
            window.innerWidth / window.innerHeight,
            0.1,
            1500
        );

        this.camera.position.set(0, 3, 7);
    }

    createCoreSystems() {
        this.systems.hud = new HUDSystem();

        this.systems.maps = new MapSystem({
            scene: this.scene,
            world: world
        });

        this.systems.audio = new AudioSystem({
            camera: this.camera,
            listener: null
        });

        this.systems.effects = new EffectsSystem({
            scene: this.scene,
            camera: this.camera
        });

        this.systems.radar = new RadarSystem({
            player: null,
            bots: [],
            mapSystem: this.systems.maps
        });
    }

    async loadCharacterAssets() {
        if (
            characters &&
            typeof characters.loadCharacterModel === "function"
        ) {
            await characters.loadCharacterModel();
        }

        if (
            assets &&
            typeof assets.loadModel === "function"
        ) {
            console.log("Character asset system available.");
        }
    }

    createLobby() {
        this.systems.lobby = new LobbySystem({
            scene: this.scene,
            characters: characters,
            gameManager: null,
            hud: this.systems.hud,
            shop: null,
            world: world
        });

        if (
            typeof this.systems.lobby.initialize === "function"
        ) {
            this.systems.lobby.initialize();
        }
    }

    createPlayerSystems() {
        this.player =
            characters.player ||
            characters.playerCharacter ||
            null;

        if (!this.player) {
            console.warn(
                "Player character has not been created yet."
            );
            return;
        }

        this.systems.camera = new ThirdPersonCamera({
            camera: this.camera,
            player: this.player,
            domElement: this.renderer.domElement,
            collisionTest: (position) =>
                this.systems.maps.cameraCollisionTest(position)
        });

        this.systems.playerController = new PlayerController({
            player: this.player,
            camera: this.camera,
            domElement: this.renderer.domElement,
            characterManager: characters,
            collisionTest: (position, actor) =>
                this.systems.maps.collisionTest(position, actor)
        });
    }

    createCombatSystems() {
        this.systems.weapons = new WeaponSystem({
            player: this.player,
            camera: this.camera,
            scene: this.scene,

            onWeaponChanged: (weapon) => {
                this.systems.hud?.setWeapon?.(weapon);
            },

            onAmmoChanged: (ammo) => {
                this.systems.hud?.setAmmo?.(ammo);
            },

            onShot: (shot) => {
                this.systems.effects?.createMuzzleFlash?.(shot);
                this.systems.audio?.play?.("gunshot");
            },

            onPurchase: () => {
                this.systems.hud?.showToast?.(
                    "Weapon purchased!"
                );
            }
        });

        this.systems.bots = new CombatBotAI({
            scene: this.scene,
            characters: characters,
            weaponSystem: this.systems.weapons,
            mapSystem: this.systems.maps,
            effects: this.systems.effects,
            audio: this.systems.audio
        });

        this.systems.shop = new ShopSystem({
            weaponSystem: this.systems.weapons,
            hud: this.systems.hud,

            onPurchase: (weapon) => {
                this.systems.hud?.showToast?.(
                    "Purchase successful!"
                );
            },

            onEquip: (weapon) => {
                this.systems.hud?.setWeapon?.(weapon);
            }
        });

        this.systems.controls = new ControlsSystem({
            domElement: this.renderer.domElement,

            onFire: () => {
                this.systems.weapons?.fire?.();
            },

            onFireStart: () => {
                this.systems.weapons?.startFiring?.();
            },

            onFireStop: () => {
                this.systems.weapons?.stopFiring?.();
            },

            onReload: () => {
                this.systems.weapons?.reload?.();
            },

            onJump: () => {
                this.systems.playerController?.jump?.();
            },

            onAim: (aiming) => {
                this.systems.camera?.setAiming?.(aiming);
            },

            onSprint: (sprinting) => {
                this.systems.playerController?.setSprinting?.(
                    sprinting
                );
            },

            onMove: (movement) => {
                this.systems.playerController?.setMovement?.(
                    movement
                );
            },

            onLook: (movement) => {
                this.systems.camera?.look?.(movement);
            },

            onInteract: () => {
                this.systems.lobby?.interact?.();
            }
        });
    }

    createGameManager() {
        this.systems.game = new GameManager({
            hud: this.systems.hud,
            world: world,
            maps: this.systems.maps,
            characters: characters,
            weapons: this.systems.weapons,
            bots: this.systems.bots,
            shop: this.systems.shop,
            radar: this.systems.radar,
            audio: this.systems.audio,
            effects: this.systems.effects,
            playerController: this.systems.playerController,
            cameraController: this.systems.camera
        });

        if (this.systems.lobby) {
            this.systems.lobby.gameManager =
                this.systems.game;

            this.systems.lobby.shop =
                this.systems.shop;
        }
    }

    connectSystems() {
        if (this.systems.radar) {
            this.systems.radar.player = this.player;
            this.systems.radar.bots =
                this.systems.bots?.combatBots || [];
        }

        if (this.systems.audio?.loadAllSounds) {
            this.systems.audio.loadAllSounds().catch(
                (error) => {
                    console.warn(
                        "Some audio files could not be loaded:",
                        error
                    );
                }
            );
        }
    }

    bindEvents() {
        window.addEventListener(
            "resize",
            this.handleResize
        );

        document.addEventListener(
            "visibilitychange",
            this.handleVisibility
        );

        window.addEventListener("error", (event) => {
            console.error(
                "Game runtime error:",
                event.error || event.message
            );
        });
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

    update(deltaTime) {
        if (!this.initialized) return;

        const dt = Math.min(deltaTime, 0.05);

        this.systems.playerController?.update?.(dt);
        this.systems.camera?.update?.(dt);

        this.systems.weapons?.update?.(dt);
        this.systems.bots?.update?.(dt);

        this.systems.radar?.update?.(dt);
        this.systems.effects?.update?.(dt);
        this.systems.audio?.update?.(dt);

        characters?.update?.(dt);
        world?.update?.(dt);

        this.systems.game?.update?.(dt);
    }

    animate() {
        if (!this.running || this.disposed) return;

        this.animationFrame =
            requestAnimationFrame(this.animate);

        const deltaTime = this.clock.getDelta();

        this.update(deltaTime);

        if (this.renderer && this.scene && this.camera) {
            this.renderer.render(
                this.scene,
                this.camera
            );
        }
    }

    showLoading(message) {
        let element = document.getElementById(
            "gameLoading"
        );

        if (!element) {
            element = document.createElement("div");
            element.id = "gameLoading";

            Object.assign(element.style, {
                position: "fixed",
                inset: "0",
                zIndex: "10000",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexDirection: "column",
                background: "#080d14",
                color: "#ffffff",
                fontFamily: "Arial, sans-serif",
                fontSize: "20px",
                textAlign: "center"
            });

            document.body.appendChild(element);
        }

        element.textContent = message;
    }

    hideLoading() {
        const element = document.getElementById(
            "gameLoading"
        );

        if (element) {
            element.remove();
        }
    }

    showError(error) {
        this.showLoading(
            "GAME INITIALIZATION FAILED: " +
            (error?.message || "Unknown error")
        );

        console.error(error);
    }

    dispose() {
        if (this.disposed) return;

        this.disposed = true;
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

        for (const system of Object.values(this.systems)) {
            try {
                system?.dispose?.();
            } catch (error) {
                console.warn(
                    "System cleanup warning:",
                    error
                );
            }
        }

        this.renderer?.dispose();
        this.renderer?.domElement?.remove();

        this.initialized = false;
    }
}

const game = new KRITHIKTPSGame();

window.addEventListener("DOMContentLoaded", () => {
    game.initialize();
});

window.KRITHIK_TPS_WAR = game;

export default game;
