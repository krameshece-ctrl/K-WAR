
import * as THREE from "three";

import { GAME_CONFIG } from "./config.js";
import { world } from "./world.js";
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
        this.systems = {};

        this.initialized = false;
        this.running = false;
        this.battleStarted = false;
        this.animationFrame = null;

        this.container = document.getElementById("game");

        this.animate = this.animate.bind(this);
        this.resize = this.resize.bind(this);
    }

    async initialize() {
        if (this.initialized) return;

        try {
            this.createRenderer();
            this.createScene();
            this.createCamera();
            this.createLighting();

            await this.loadCharacters();
            this.createLobbyCharacters();
            this.createSystems();
            this.connectSystems();
            this.bindUI();

            this.initialized = true;
            this.running = true;

            this.hideLoading();
            this.showLobby();

            this.clock.start();
            this.animate();

            console.log("KRITHIK TPS WAR initialized.");

        } catch (error) {
            console.error("Initialization error:", error);
            this.showError(error);
        }
    }

    createRenderer() {
        if (!this.container) {
            throw new Error("Missing #game container in index.html.");
        }

        this.renderer = new THREE.WebGLRenderer({
            antialias: true,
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
        this.renderer.toneMappingExposure = 1.1;

        this.container.replaceChildren(this.renderer.domElement);

        window.addEventListener("resize", this.resize);
    }

    createScene() {
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x8799a8);
        this.scene.fog = new THREE.Fog(0x8799a8, 35, 180);

        if (world && typeof world.createScene === "function") {
            const result = world.createScene();

            if (result && result.isScene) {
                this.scene = result;
            }
        }
    }

    createCamera() {
        this.camera = new THREE.PerspectiveCamera(
            65,
            window.innerWidth / window.innerHeight,
            0.1,
            1200
        );

        this.camera.position.set(0, 3, 7);
    }

    createLighting() {
        const ambient = new THREE.HemisphereLight(
            0xdceaff,
            0x34352e,
            2.0
        );

        this.scene.add(ambient);

        const sun = new THREE.DirectionalLight(
            0xffe6c2,
            3.0
        );

        sun.position.set(25, 45, 20);
        sun.castShadow = true;
        sun.shadow.mapSize.set(2048, 2048);

        sun.shadow.camera.left = -70;
        sun.shadow.camera.right = 70;
        sun.shadow.camera.top = 70;
        sun.shadow.camera.bottom = -70;

        this.scene.add(sun);

        const ground = new THREE.Mesh(
            new THREE.PlaneGeometry(300, 300),
            new THREE.MeshStandardMaterial({
                color: 0x555b4a,
                roughness: 1
            })
        );

        ground.rotation.x = -Math.PI / 2;
        ground.position.y = -0.04;
        ground.receiveShadow = true;
        ground.name = "GameGround";

        this.scene.add(ground);
    }

    async loadCharacters() {
        if (typeof characters.loadCharacterModel === "function") {
            await characters.loadCharacterModel();
        }

        characters.setScene?.(this.scene);
    }

    createLobbyCharacters() {
        const result = characters.createLobbyCharacters(this.scene);

        this.player =
            result?.player ||
            characters.player;

        if (!this.player) {
            throw new Error("Player character could not be created.");
        }

        this.player.userData.team = "blue";

        this.camera.position.set(
            this.player.position.x,
            this.player.position.y + 3,
            this.player.position.z + 7
        );
    }

    createSystems() {
        this.systems.hud = new HUDSystem();

        this.systems.maps = new MapSystem({
            scene: this.scene,
            world
        });

        this.systems.audio = new AudioSystem({
            camera: this.camera
        });

        this.systems.effects = new EffectsSystem({
            scene: this.scene,
            camera: this.camera
        });

        this.systems.camera = new ThirdPersonCamera({
            camera: this.camera,
            player: this.player,
            domElement: this.renderer.domElement,
            collisionTest: position =>
                this.systems.maps.cameraCollisionTest(position)
        });

        this.systems.player = new PlayerController({
            player: this.player,
            camera: this.camera,
            domElement: this.renderer.domElement,
            characterManager: characters,
            collisionTest: (position, actor) =>
                this.systems.maps.collisionTest(position, actor)
        });

        this.systems.weapons = new WeaponSystem({
            player: this.player,
            camera: this.camera,
            scene: this.scene,
            onWeaponChanged: weapon =>
                this.systems.hud.setWeapon?.(weapon),
            onAmmoChanged: ammo =>
                this.systems.hud.setAmmo?.(ammo),
            onShot: shot => {
                this.systems.effects.createMuzzleFlash?.(shot);
                this.systems.audio.play?.("gunshot");
            }
        });

        this.systems.bots = new CombatBotAI({
            scene: this.scene,
            characters,
            weaponSystem: this.systems.weapons,
            mapSystem: this.systems.maps,
            effects: this.systems.effects,
            audio: this.systems.audio
        });

        this.systems.radar = new RadarSystem({
            player: this.player,
            bots: this.systems.bots.combatBots || [],
            mapSystem: this.systems.maps
        });

        this.systems.shop = new ShopSystem({
            weaponSystem: this.systems.weapons,
            hud: this.systems.hud,
            onPurchase: () =>
                this.systems.hud.showToast?.("Weapon purchased!"),
            onEquip: weapon =>
                this.systems.hud.setWeapon?.(weapon)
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
            playerController: this.systems.player,
            cameraController: this.systems.camera
        });

        this.systems.controls = new ControlsSystem({
            domElement: this.renderer.domElement,
            onFire: () => this.systems.weapons.fire?.(),
            onFireStart: () => this.systems.weapons.startFiring?.(),
            onFireStop: () => this.systems.weapons.stopFiring?.(),
            onReload: () => this.systems.weapons.reload?.(),
            onJump: () => this.systems.player.jump?.(),
            onAim: value => this.systems.camera.setAiming?.(value),
            onSprint: value => this.systems.player.setSprinting?.(value),
            onMove: value => this.systems.player.setMovement?.(value),
            onLook: value => this.systems.camera.look?.(value)
        });

        this.systems.lobby = new LobbySystem({
            scene: this.scene,
            characters,
            gameManager: this.systems.game,
            hud: this.systems.hud,
            shop: this.systems.shop,
            world
        });

        this.systems.lobby.gameManager = this.systems.game;
        this.systems.lobby.shop = this.systems.shop;
    }

    connectSystems() {
        if (this.systems.audio.loadAllSounds) {
            this.systems.audio.loadAllSounds().catch(error => {
                console.warn("Audio loading warning:", error);
            });
        }
    }

    bindUI() {
        this.bind("standBtn", () => {
            characters.standPlayer?.();

            this.systems.lobby.standPlayer?.();

            const status = document.getElementById("lobbyStatus");
            if (status) status.textContent = "Ready for deployment.";
        });

        this.bind("shopBtn", () => {
            this.systems.shop.open?.();
        });

        this.bind("closeShop", () => {
            this.systems.shop.close?.();
        });

        this.bind("joinBtn", () => {
            this.startBattle();
        });

        this.bind("returnLobby", () => {
            this.returnToLobby();
        });

        this.bind("fireBtn", () => {
            this.systems.weapons.fire?.();
        });

        this.bind("reloadBtn", () => {
            this.systems.weapons.reload?.();
        });

        this.bind("jumpBtn", () => {
            this.systems.player.jump?.();
        });

        this.bind("aimBtn", () => {
            this.systems.camera.setAiming?.(true);
        });

        this.bind("buyBtn", () => {
            this.systems.shop.purchaseSelectedWeapon?.();
        });

        this.bind("moveStick", () => {});
    }

    bind(id, callback) {
        const element = document.getElementById(id);
        if (!element) return;

        element.addEventListener("click", callback);
    }

    async startBattle() {
        if (this.battleStarted) return;

        this.battleStarted = true;

        try {
            this.systems.lobby.close?.();
            this.systems.shop.close?.();

            this.systems.maps.createMap?.();

            characters.clearCombatCharacters?.();

            const combatCharacters =
                characters.createCombatCharacters(this.scene);

            this.systems.bots.combatBots = combatCharacters;

            this.systems.radar.bots = combatCharacters;

            this.player.position.set(-5, 0, 0);
            characters.standPlayer?.();

            this.systems.game.startBattle?.();

            this.showBattleHUD();

            const lobby = document.getElementById("lobby");
            lobby?.classList.add("hidden");

            const mobile = document.getElementById("mobileControls");

            if (mobile && window.innerWidth <= 900) {
                mobile.classList.remove("hidden");
            }

            this.systems.hud.showWarHUD?.();

        } catch (error) {
            console.error("Battle start error:", error);
            this.battleStarted = false;
            this.showError(error);
        }
    }

    returnToLobby() {
        this.systems.game.returnToLobby?.();

        characters.clearCombatCharacters?.();

        this.battleStarted = false;

        this.showLobby();
    }

    showLobby() {
        document.getElementById("lobby")?.classList.remove("hidden");
        document.getElementById("warHud")?.classList.add("hidden");
        document.getElementById("mobileControls")?.classList.add("hidden");
        document.getElementById("result")?.classList.add("hidden");

        this.systems.hud?.showLobbyHUD?.();
    }

    showBattleHUD() {
        document.getElementById("warHud")?.classList.remove("hidden");
    }

    update(delta) {
        if (!this.initialized) return;

        const dt = Math.min(delta, 0.05);

        characters.update?.(dt);

        this.systems.player?.update?.(dt);
        this.systems.camera?.update?.(dt);
        this.systems.weapons?.update?.(dt);
        this.systems.bots?.update?.(dt);
        this.systems.radar?.update?.(dt);
        this.systems.effects?.update?.(dt);
        this.systems.audio?.update?.(dt);
        this.systems.game?.update?.(dt);
    }

    animate() {
        if (!this.running) return;

        this.animationFrame = requestAnimationFrame(this.animate);

        const delta = this.clock.getDelta();

        this.update(delta);

        this.renderer.render(this.scene, this.camera);
    }

    resize() {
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

    hideLoading() {
        document.getElementById("gameLoading")?.remove();
    }

    showError(error) {
        const loading = document.getElementById("gameLoading");

        if (loading) {
            loading.style.display = "flex";
            loading.textContent =
                "GAME ERROR: " + (error.message || "Unknown error");
        } else {
            alert("Game error: " + (error.message || error));
        }
    }

    dispose() {
        this.running = false;

        if (this.animationFrame) {
            cancelAnimationFrame(this.animationFrame);
        }

        window.removeEventListener("resize", this.resize);

        for (const system of Object.values(this.systems)) {
            try {
                system?.dispose?.();
            } catch (error) {
                console.warn("Cleanup warning:", error);
            }
        }

        characters.dispose?.();

        this.renderer?.dispose();
        this.renderer?.domElement?.remove();
    }
}

const game = new KRITHIKTPSGame();

window.KRITHIK_TPS_WAR = game;

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
        game.initialize();
    }, { once: true });
} else {
    game.initialize();
}

export default game;
