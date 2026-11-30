
/* ==================================================
   KRITHIK'S TPS WAR GAME
   FILE 5: src/characters.js
   PHOTOREALISTIC CHARACTER SYSTEM
   ================================================== */

import * as THREE from "three";

import { SkeletonUtils } from
  "three/addons/utils/SkeletonUtils.js";

import { GAME_CONFIG, TEAM_COLORS } from "./config.js";
import { assets } from "./assets.js";

// ==================================================
// CHARACTER MODEL CONFIGURATION
// ==================================================

const CHARACTER_MODELS = {

  // All three paths must point to real male soldier
  // models with compatible skeletons and animations.

  player: "./assets/models/soldier.glb",

  blue: "./assets/models/soldier.glb",

  red: "./assets/models/soldier.glb"

};

const CHARACTER_HEIGHT = 1.8;

// ==================================================
// CHARACTER MANAGER
// ==================================================

class CharacterManager {

  constructor() {

    this.player = null;

    this.lobbyCharacters = [];
    this.combatCharacters = [];

    this.modelLoaded = false;

    this.animations = new Map();

  }

  // ==================================================
  // LOAD REALISTIC SOLDIER MODEL
  // ==================================================

  async loadCharacterModel() {

    if (this.modelLoaded) return true;

    const modelURL = CHARACTER_MODELS.player;

    try {

      const asset = await assets.loadModel(
        "photorealistic-soldier",
        modelURL
      );

      if (!asset || !asset.scene) {
        throw new Error("Soldier model is empty.");
      }

      this.modelLoaded = true;

      this.animations.set(
        "soldier",
        asset.animations || []
      );

      console.log(
        "Photorealistic soldier model loaded successfully."
      );

      console.log(
        "Available animations:",
        (asset.animations || []).map(a => a.name)
      );

      return true;

    } catch (error) {

      console.error(
        "Unable to load soldier model.",
        error
      );

      throw new Error(
        "Soldier model unavailable. Check the GLB path and asset hosting."
      );

    }

  }

  // ==================================================
  // PREPARE MODEL
  // ==================================================

  prepareModel(model) {

    model.traverse(object => {

      if (!object.isMesh) return;

      object.castShadow = true;
      object.receiveShadow = true;

      object.frustumCulled = true;

      if (object.material) {

        const materials = Array.isArray(object.material)
          ? object.material
          : [object.material];

        for (const material of materials) {

          material.needsUpdate = true;

          if (material.map) {
            material.map.colorSpace = THREE.SRGBColorSpace;
          }

        }

      }

    });

    // Normalize model height while preserving proportions.

    const initialBox = new THREE.Box3().setFromObject(model);

    const initialSize = new THREE.Vector3();

    initialBox.getSize(initialSize);

    if (initialSize.y > 0) {

      const scale = CHARACTER_HEIGHT / initialSize.y;

      model.scale.multiplyScalar(scale);

    }

    // Put the feet at ground level.

    const normalizedBox = new THREE.Box3().setFromObject(model);

    model.position.y -= normalizedBox.min.y;

    return model;

  }

  // ==================================================
  // FIND ANIMATION
  // ==================================================

  findAnimation(animations, keywords) {

    if (!animations || animations.length === 0) {
      return null;
    }

    return animations.find(clip => {

      const name = clip.name.toLowerCase();

      return keywords.some(keyword =>
        name.includes(keyword)
      );

    }) || null;

  }

  // ==================================================
  // CREATE ANIMATED CHARACTER
  // ==================================================

  createCharacter(options = {}) {

    if (!this.modelLoaded) {

      throw new Error(
        "Load the soldier model before creating characters."
      );

    }

    const {

      name = "Soldier",
      team = "blue",
      isPlayer = false

    } = options;

    const asset = assets.models.get(
      "photorealistic-soldier"
    );

    if (!asset || !asset.scene) {
      throw new Error("Soldier model is not available.");
    }

    // SkeletonUtils.clone is important for independently
    // animated skinned characters.

    const model = SkeletonUtils.clone(asset.scene);

    this.prepareModel(model);

    const character = new THREE.Group();

    character.name = name;

    character.add(model);

    const mixer = new THREE.AnimationMixer(model);

    const animations = asset.animations || [];

    const actions = {};

    const animationDefinitions = {

      idle: ["idle", "standing"],
      sit: ["sit", "sitting"],
      stand: ["stand", "standing"],
      walk: ["walk", "walking"],
      run: ["run", "running", "sprint"],
      shoot: ["shoot", "fire", "aim"],
      reload: ["reload", "reloading"],
      death: ["death", "die", "dead"],
      jump: ["jump", "jumping"]

    };

    for (const [state, keywords] of
      Object.entries(animationDefinitions)) {

      const clip = this.findAnimation(
        animations,
        keywords
      );

      if (clip) {

        actions[state] = mixer.clipAction(clip);

      }

    }

    // Character data

    character.userData = {

      name,
      team,
      isPlayer,

      health: GAME_CONFIG.player.maxHealth,
      maxHealth: GAME_CONFIG.player.maxHealth,

      alive: true,

      state: "idle",

      isSeated: false,
      isMoving: false,

      isCombatBot: false,

      model,
      mixer,
      actions,

      currentAction: null,

      velocity: new THREE.Vector3(),

      targetPosition: new THREE.Vector3(),

      teamColor: team === "red"
        ? TEAM_COLORS.RED
        : TEAM_COLORS.BLUE

    };

    return character;

  }

  // ==================================================
  // PLAY CHARACTER ANIMATION
  // ==================================================

  playAnimation(character, animationName, fadeTime = 0.2) {

    if (!character) return;

    const data = character.userData;

    if (!data.actions) return;

    const nextAction = data.actions[animationName];

    if (!nextAction) {

      console.warn(
        `Animation "${animationName}" not found for ${data.name}`
      );

      return;

    }

    if (data.currentAction === nextAction) return;

    const previousAction = data.currentAction;

    nextAction.reset();

    nextAction.enabled = true;

    nextAction.setEffectiveWeight(1);

    nextAction.setEffectiveTimeScale(1);

    nextAction.setLoop(
      animationName === "death" ||
      animationName === "sit" ||
      animationName === "reload"
        ? THREE.LoopOnce
        : THREE.LoopRepeat,
      animationName === "death" ||
      animationName === "sit" ||
      animationName === "reload"
        ? 1
        : Infinity
    );

    nextAction.clampWhenFinished = true;

    nextAction.fadeIn(fadeTime);

    if (previousAction) {
      previousAction.fadeOut(fadeTime);
    }

    nextAction.play();

    data.currentAction = nextAction;

    data.state = animationName;

  }

  // ==================================================
  // CREATE PLAYER
  // ==================================================

  createPlayer() {

    const player = this.createCharacter({

      name: "KRITHIK",
      team: "blue",
      isPlayer: true

    });

    player.userData.health = 150;
    player.userData.maxHealth = 150;

    player.userData.isSeated = true;

    this.player = player;

    this.playAnimation(player, "sit");

    return player;

  }

  // ==================================================
  // CREATE LOBBY
  // ==================================================

  async createLobbyCharacters(scene) {

    await this.loadCharacterModel();

    this.lobbyCharacters = [];

    const totalBots = GAME_CONFIG.lobby.maleBots;

    const columns = 10;

    const spacingX = 2.3;
    const spacingZ = 2.8;

    for (let i = 0; i < totalBots; i++) {

      const character = this.createCharacter({

        name: `Lobby Soldier ${i + 1}`,
        team: "blue"

      });

      const row = Math.floor(i / columns);
      const column = i % columns;

      character.position.set(

        (column - (columns - 1) / 2) * spacingX,

        0,

        row * spacingZ

      );

      character.userData.isSeated = true;

      scene.add(character);

      this.lobbyCharacters.push(character);

      this.playAnimation(character, "sit");

    }

    // Create the actual player separately.

    const player = this.createPlayer();

    player.position.set(0, 0, 8);

    scene.add(player);

    return {

      bots: this.lobbyCharacters,
      player

    };

  }

  // ==================================================
  // PLAYER STANDS UP
  // ==================================================

  standCharacter(character) {

    if (!character) return;

    character.userData.isSeated = false;

    this.playAnimation(character, "stand");

    // Return to idle after the stand animation.
    // The update method handles the transition.

    character.userData.state = "standing-up";

  }

  // ==================================================
  // CREATE COMBAT CHARACTERS
  // ==================================================

  async createCombatCharacters(scene) {

    await this.loadCharacterModel();

    this.combatCharacters = [];

    const blueCount = GAME_CONFIG.battle.blueBots;

    const redCount = GAME_CONFIG.battle.redBots;

    // BLUE TEAM

    for (let i = 0; i < blueCount; i++) {

      const bot = this.createCharacter({

        name: `Blue Combat Bot ${i + 1}`,
        team: "blue"

      });

      bot.userData.isCombatBot = true;

      bot.position.set(
        -15 + Math.random() * 30,
        0,
        -15 + Math.random() * 30
      );

      scene.add(bot);

      this.combatCharacters.push(bot);

      this.playAnimation(bot, "idle");

    }

    // RED TEAM

    for (let i = 0; i < redCount; i++) {

      const bot = this.createCharacter({

        name: `Red Combat Bot ${i + 1}`,
        team: "red"

      });

      bot.userData.isCombatBot = true;

      bot.position.set(
        -15 + Math.random() * 30,
        0,
        -15 + Math.random() * 30
      );

      scene.add(bot);

      this.combatCharacters.push(bot);

      this.playAnimation(bot, "idle");

    }

    return this.combatCharacters;

  }

  // ==================================================
  // CHARACTER MOVEMENT STATE
  // ==================================================

  setMovementState(character, moving, sprinting = false) {

    if (!character || !character.userData.alive) {
      return;
    }

    character.userData.isMoving = moving;

    if (!moving) {

      this.playAnimation(character, "idle");

    } else if (sprinting) {

      this.playAnimation(character, "run");

    } else {

      this.playAnimation(character, "walk");

    }

  }

  // ==================================================
  // UPDATE ANIMATIONS
  // ==================================================

  update(deltaTime) {

    const allCharacters = [

      ...this.lobbyCharacters,
      ...this.combatCharacters

    ];

    if (this.player) {
      allCharacters.push(this.player);
    }

    for (const character of allCharacters) {

      const data = character.userData;

      if (!data.mixer || !data.alive) continue;

      data.mixer.update(deltaTime);

      // Complete the standing transition.

      if (
        data.state === "standing-up" &&
        data.currentAction &&
        data.currentAction.time >=
          data.currentAction.getClip().duration
      ) {

        this.playAnimation(character, "idle");

      }

    }

  }

  // ==================================================
  // REMOVE COMBAT CHARACTERS
  // ==================================================

  clearCombatCharacters(scene) {

    for (const character of this.combatCharacters) {

      scene.remove(character);

      character.userData.mixer?.stopAllAction();

    }

    this.combatCharacters = [];

  }

  // ==================================================
  // CLEAN UP
  // ==================================================

  dispose(scene) {

    this.clearCombatCharacters(scene);

    for (const character of this.lobbyCharacters) {

      scene.remove(character);

      character.userData.mixer?.stopAllAction();

    }

    this.lobbyCharacters = [];

    if (this.player) {

      scene.remove(this.player);

      this.player.userData.mixer?.stopAllAction();

      this.player = null;

    }

  }

}

// ==================================================
// EXPORT
// ==================================================

export const characters = new CharacterManager();
