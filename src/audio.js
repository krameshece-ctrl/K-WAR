
import * as THREE from "three";
import { GAME_CONFIG } from "./config.js";

const AUDIO_ASSETS = {
  gunshot: "./assets/audio/gunshot.mp3",
  rifle: "./assets/audio/rifle.mp3",
  sniper: "./assets/audio/sniper.mp3",
  shotgun: "./assets/audio/shotgun.mp3",
  reload: "./assets/audio/reload.mp3",
  footsteps: "./assets/audio/footsteps.mp3",
  jump: "./assets/audio/jump.mp3",
  landing: "./assets/audio/landing.mp3",
  explosion: "./assets/audio/explosion.mp3",
  bulletImpact: "./assets/audio/bullet-impact.mp3",
  emptyMagazine: "./assets/audio/empty-magazine.mp3",
  backgroundMusic: "./assets/audio/battle-music.mp3",
  victory: "./assets/audio/victory.mp3",
  defeat: "./assets/audio/defeat.mp3"
};

export class AudioSystem {
  constructor({
    camera = null,
    scene = null
  } = {}) {
    this.camera = camera;
    this.scene = scene;

    this.enabled = GAME_CONFIG.audio.enabled;

    this.masterVolume =
      GAME_CONFIG.audio.masterVolume;

    this.musicVolume =
      GAME_CONFIG.audio.musicVolume;

    this.effectsVolume =
      GAME_CONFIG.audio.effectsVolume;

    this.listener = null;

    this.audioLoader = new THREE.AudioLoader();

    this.buffers = new Map();
    this.sounds = new Map();
    this.positionalSounds = new Set();

    this.loadingPromises = new Map();

    this.music = null;
    this.footsteps = null;

    this.footstepTimer = 0;
    this.footstepInterval = 0.42;

    this.initialized = false;
    this.unlocked = false;
  }

  // ------------------------------------
  // INITIALIZE AUDIO
  // ------------------------------------

  initialize(camera = this.camera) {
    if (this.initialized || !camera) return;

    this.camera = camera;

    this.listener = new THREE.AudioListener();

    this.camera.add(this.listener);

    this.music = new THREE.Audio(this.listener);
    this.footsteps = new THREE.Audio(this.listener);

    this.initialized = true;
  }

  // ------------------------------------
  // UNLOCK AUDIO
  // ------------------------------------

  async unlock() {
    if (!this.listener) {
      this.initialize();
    }

    if (!this.listener) return false;

    const context = this.listener.context;

    if (context.state === "suspended") {
      await context.resume();
    }

    this.unlocked = context.state === "running";

    return this.unlocked;
  }

  // ------------------------------------
  // LOAD AUDIO FILE
  // ------------------------------------

  loadSound(name, url) {
    if (this.buffers.has(name)) {
      return Promise.resolve(
        this.buffers.get(name)
      );
    }

    if (this.loadingPromises.has(name)) {
      return this.loadingPromises.get(name);
    }

    const promise = new Promise((resolve, reject) => {
      this.audioLoader.load(
        url,
        (buffer) => {
          this.buffers.set(name, buffer);
          this.loadingPromises.delete(name);
          resolve(buffer);
        },
        undefined,
        (error) => {
          this.loadingPromises.delete(name);
          console.warn(
            `Could not load audio: ${name}`,
            error
          );
          reject(error);
        }
      );
    });

    this.loadingPromises.set(name, promise);

    return promise;
  }

  // ------------------------------------
  // LOAD ALL SOUNDS
  // ------------------------------------

  async loadAllSounds() {
    const entries = Object.entries(AUDIO_ASSETS);

    const results = await Promise.allSettled(
      entries.map(([name, url]) =>
        this.loadSound(name, url)
      )
    );

    const failed = results.filter(
      result => result.status === "rejected"
    ).length;

    return {
      loaded: results.length - failed,
      failed,
      total: results.length
    };
  }

  // ------------------------------------
  // CREATE SOUND OBJECT
  // ------------------------------------

  createSound(name, positional = false) {
    if (!this.listener) {
      throw new Error(
        "Initialize AudioSystem before creating sounds."
      );
    }

    const buffer = this.buffers.get(name);

    if (!buffer) {
      return null;
    }

    const sound = positional
      ? new THREE.PositionalAudio(this.listener)
      : new THREE.Audio(this.listener);

    sound.setBuffer(buffer);

    if (positional) {
      sound.setRefDistance(8);
      sound.setRolloffFactor(1.5);
      sound.setDistanceModel("inverse");
      this.positionalSounds.add(sound);
    }

    this.sounds.set(name, sound);

    return sound;
  }

  // ------------------------------------
  // PLAY SOUND EFFECT
  // ------------------------------------

  play(name, options = {}) {
    if (!this.enabled || !this.initialized) {
      return null;
    }

    const {
      volume = 1,
      rate = 1,
      loop = false,
      positionalObject = null,
      refDistance = 8
    } = options;

    let sound;

    if (positionalObject) {
      sound = this.createSound(name, true);

      if (!sound) return null;

      positionalObject.add(sound);
      sound.setRefDistance(refDistance);
    } else {
      const buffer = this.buffers.get(name);

      if (!buffer) return null;

      sound = new THREE.Audio(this.listener);
      sound.setBuffer(buffer);
    }

    const categoryVolume =
      name === "backgroundMusic"
        ? this.musicVolume
        : this.effectsVolume;

    sound.setVolume(
      Math.max(
        0,
        Math.min(
          1,
          volume * categoryVolume * this.masterVolume
        )
      )
    );

    sound.setPlaybackRate(rate);
    sound.setLoop(loop);

    if (sound.isPlaying) {
      sound.stop();
    }

    sound.play();

    return sound;
  }

  // ------------------------------------
  // GUNFIRE
  // ------------------------------------

  playGunshot(category = "rifle", source = null) {
    const soundName = [
      "rifle",
      "sniper",
      "shotgun"
    ].includes(category)
      ? category
      : "gunshot";

    if (source) {
      return this.play(soundName, {
        positionalObject: source,
        refDistance: 12
      });
    }

    return this.play(soundName);
  }

  // ------------------------------------
  // RELOAD
  // ------------------------------------

  playReload(source = null) {
    if (source) {
      return this.play("reload", {
        positionalObject: source,
        refDistance: 5
      });
    }

    return this.play("reload");
  }

  // ------------------------------------
  // EXPLOSION
  // ------------------------------------

  playExplosion(source = null) {
    if (source) {
      return this.play("explosion", {
        positionalObject: source,
        volume: 1.2,
        refDistance: 20
      });
    }

    return this.play("explosion", {
      volume: 1.2
    });
  }

  // ------------------------------------
  // BULLET IMPACT
  // ------------------------------------

  playBulletImpact(source = null) {
    if (source) {
      return this.play("bulletImpact", {
        positionalObject: source,
        volume: 0.65,
        refDistance: 4
      });
    }

    return this.play("bulletImpact", {
      volume: 0.65
    });
  }

  // ------------------------------------
  // MOVEMENT SOUNDS
  // ------------------------------------

  updateMovement({
    moving = false,
    sprinting = false,
    jumping = false,
    grounded = true,
    deltaTime = 0.016
  } = {}) {
    if (!this.enabled) return;

    if (jumping && grounded) {
      this.play("jump");
    }

    if (!moving || !grounded) {
      this.footstepTimer = 0;
      return;
    }

    const interval = sprinting
      ? 0.28
      : this.footstepInterval;

    this.footstepTimer -= deltaTime;

    if (this.footstepTimer <= 0) {
      this.play("footsteps", {
        rate: sprinting ? 1.2 : 1
      });

      this.footstepTimer = interval;
    }
  }

  playLanding() {
    this.play("landing");
  }

  // ------------------------------------
  // BACKGROUND MUSIC
  // ------------------------------------

  async startMusic() {
    if (!this.enabled || !this.initialized) return;

    if (!this.buffers.has("backgroundMusic")) {
      try {
        await this.loadSound(
          "backgroundMusic",
          AUDIO_ASSETS.backgroundMusic
        );
      } catch {
        return;
      }
    }

    if (this.music?.isPlaying) return;

    this.music.setBuffer(
      this.buffers.get("backgroundMusic")
    );

    this.music.setLoop(true);

    this.music.setVolume(
      this.musicVolume * this.masterVolume
    );

    this.music.play();
  }

  stopMusic() {
    if (this.music?.isPlaying) {
      this.music.stop();
    }
  }

  // ------------------------------------
  // MATCH RESULTS
  // ------------------------------------

  playVictory() {
    this.play("victory", {
      volume: 1
    });
  }

  playDefeat() {
    this.play("defeat", {
      volume: 1
    });
  }

  // ------------------------------------
  // VOLUME CONTROLS
  // ------------------------------------

  setMasterVolume(value) {
    this.masterVolume = THREE.MathUtils.clamp(
      value,
      0,
      1
    );

    this.updateMusicVolume();
  }

  setMusicVolume(value) {
    this.musicVolume = THREE.MathUtils.clamp(
      value,
      0,
      1
    );

    this.updateMusicVolume();
  }

  setEffectsVolume(value) {
    this.effectsVolume = THREE.MathUtils.clamp(
      value,
      0,
      1
    );
  }

  updateMusicVolume() {
    if (!this.music) return;

    this.music.setVolume(
      this.masterVolume * this.musicVolume
    );
  }

  setEnabled(value) {
    this.enabled = Boolean(value);

    if (!this.enabled) {
      this.stopMusic();

      for (const sound of this.sounds.values()) {
        if (sound.isPlaying) {
          sound.stop();
        }
      }
    }
  }

  // ------------------------------------
  // UPDATE CAMERA
  // ------------------------------------

  setCamera(camera) {
    this.camera = camera;

    if (this.listener && camera) {
      this.listener.parent?.remove(this.listener);
      camera.add(this.listener);
    } else if (camera) {
      this.initialize(camera);
    }
  }

  // ------------------------------------
  // CLEANUP
  // ------------------------------------

  dispose() {
    this.stopMusic();

    for (const sound of this.sounds.values()) {
      if (sound.isPlaying) {
        sound.stop();
      }

      sound.disconnect();
    }

    for (const sound of this.positionalSounds) {
      sound.disconnect();
    }

    this.sounds.clear();
    this.positionalSounds.clear();
    this.buffers.clear();
    this.loadingPromises.clear();

    if (this.listener?.parent) {
      this.listener.parent.remove(this.listener);
    }

    this.initialized = false;
    this.unlocked = false;
  }
}

export default AudioSystem;
