
import * as THREE from "three";
import { GAME_CONFIG } from "./config.js";

export class LobbySystem {
  constructor({
    scene,
    characters,
    gameManager,
    hud,
    shop,
    world
  }) {
    this.scene = scene;
    this.characters = characters;
    this.gameManager = gameManager;
    this.hud = hud;
    this.shop = shop;
    this.world = world;

    this.player = null;
    this.bots = [];
    this.initialized = false;
    this.isStanding = false;

    this.elements = {
      lobby: document.getElementById("lobby"),
      standButton: document.getElementById("standBtn"),
      joinButton: document.getElementById("joinBtn"),
      status: document.getElementById("lobbyStatus")
    };

    this.boundStand = () => this.standPlayer();
    this.boundJoin = () => this.joinWar();
    this.boundShop = () => this.openShop();
  }

  async initialize() {
    if (this.initialized) return;

    if (!this.scene) {
      throw new Error("LobbySystem requires a Three.js scene.");
    }

    // Build the lobby environment.
    if (this.world?.createLobbyWorld) {
      await this.world.createLobbyWorld(this.scene);
    }

    // Load the 39 lobby bots and the player.
    const result = await this.characters.createLobbyCharacters(
      this.scene
    );

    this.bots = result.bots || [];
    this.player = result.player || null;

    if (!this.player) {
      throw new Error("The lobby player could not be created.");
    }

    this.createCreatorBoard();
    this.createShopSign();

    this.bindEvents();
    this.updateStatus("You are seated. Stand up when you're ready.");

    this.initialized = true;

    return {
      player: this.player,
      bots: this.bots
    };
  }

  createCreatorBoard() {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 256;

    const ctx = canvas.getContext("2d");

    const gradient = ctx.createLinearGradient(
      0, 0, canvas.width, canvas.height
    );

    gradient.addColorStop(0, "#101a2b");
    gradient.addColorStop(1, "#263e5d");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = "#b7d9ff";
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 52px Arial";
    ctx.fillText(
      "THIS GAME IS CREATED BY",
      canvas.width / 2,
      85
    );

    ctx.fillStyle = "#63b5ff";
    ctx.font = "bold 78px Arial";
    ctx.fillText(
      "KRITHIK",
      canvas.width / 2,
      175
    );

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;

    const material = new THREE.MeshStandardMaterial({
      map: texture,
      roughness: 0.65,
      metalness: 0.15
    });

    const board = new THREE.Mesh(
      new THREE.BoxGeometry(9, 2.3, 0.22),
      material
    );

    board.position.set(0, 3.2, -12);
    board.castShadow = true;
    board.receiveShadow = true;
    board.name = "KRITHIK_Creator_Board";

    this.scene.add(board);

    this.creatorBoard = board;
  }

  createShopSign() {
    const group = new THREE.Group();

    const signCanvas = document.createElement("canvas");
    signCanvas.width = 512;
    signCanvas.height = 160;

    const ctx = signCanvas.getContext("2d");

    ctx.fillStyle = "#111a27";
    ctx.fillRect(0, 0, 512, 160);

    ctx.strokeStyle = "#d6a94c";
    ctx.lineWidth = 8;
    ctx.strokeRect(5, 5, 502, 150);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 54px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("GUN SHOP", 256, 80);

    const texture = new THREE.CanvasTexture(signCanvas);
    texture.colorSpace = THREE.SRGBColorSpace;

    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(5, 1.6, 0.18),
      new THREE.MeshStandardMaterial({
        map: texture,
        roughness: 0.6
      })
    );

    sign.position.set(9, 3, -5);
    sign.castShadow = true;

    group.add(sign);
    this.scene.add(group);

    this.shopSign = group;
  }

  bindEvents() {
    if (this.elements.standButton) {
      this.elements.standButton.removeEventListener(
        "click",
        this.boundStand
      );

      this.elements.standButton.addEventListener(
        "click",
        this.boundStand
      );
    }

    if (this.elements.joinButton) {
      this.elements.joinButton.removeEventListener(
        "click",
        this.boundJoin
      );

      this.elements.joinButton.addEventListener(
        "click",
        this.boundJoin
      );
    }

    const shopButton = document.getElementById("shopBtn");

    if (shopButton) {
      shopButton.removeEventListener("click", this.boundShop);
      shopButton.addEventListener("click", this.boundShop);
    }
  }

  standPlayer() {
    if (!this.player || this.isStanding) return;

    this.characters.standCharacter(this.player);

    this.isStanding = true;

    if (this.elements.standButton) {
      this.elements.standButton.disabled = true;
      this.elements.standButton.textContent = "STANDING";
    }

    this.updateStatus("You're ready! Visit the gun shop or join the war.");
  }

  openShop() {
    if (this.gameManager?.openShop) {
      this.gameManager.openShop();
      return;
    }

    if (this.shop?.open) {
      this.shop.open();
    }
  }

  async joinWar() {
    if (!this.player) return;

    if (!this.isStanding) {
      this.standPlayer();
    }

    if (!this.gameManager?.startBattle) {
      console.error("GameManager.startBattle() is unavailable.");
      this.updateStatus("The battle system is not ready yet.");
      return;
    }

    this.updateStatus("Preparing the battlefield...");

    try {
      await this.gameManager.startBattle();
    } catch (error) {
      console.error("Could not start the battle:", error);
      this.updateStatus("Unable to start the war. Please try again.");
    }
  }

  updateStatus(message) {
    if (this.elements.status) {
      this.elements.status.textContent = message;
    }
  }

  update() {
    // Reserved for lobby-specific animations and interactions.
  }

  getPlayer() {
    return this.player;
  }

  getBots() {
    return this.bots;
  }

  dispose() {
    if (this.elements.standButton) {
      this.elements.standButton.removeEventListener(
        "click",
        this.boundStand
      );
    }

    if (this.elements.joinButton) {
      this.elements.joinButton.removeEventListener(
        "click",
        this.boundJoin
      );
    }

    const shopButton = document.getElementById("shopBtn");

    if (shopButton) {
      shopButton.removeEventListener("click", this.boundShop);
    }

    if (this.creatorBoard) {
      this.scene.remove(this.creatorBoard);
      this.creatorBoard.geometry.dispose();
      this.creatorBoard.material.map?.dispose();
      this.creatorBoard.material.dispose();
    }

    if (this.shopSign) {
      this.scene.remove(this.shopSign);

      this.shopSign.traverse((object) => {
        if (!object.isMesh) return;

        object.geometry.dispose();
        object.material.map?.dispose();
        object.material.dispose();
      });
    }

    this.initialized = false;
  }
}

export default LobbySystem;
