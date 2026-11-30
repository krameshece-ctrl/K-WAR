
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { SkeletonUtils } from "three/addons/utils/SkeletonUtils.js";

const SOLDIER_MODEL_PATH = "./src/assets/soldiers.glb";

export class SoldierAsset {
  constructor() {
    this.loader = new GLTFLoader();
    this.originalModel = null;
    this.animations = [];
    this.loaded = false;
    this.loadingPromise = null;
  }

  async load() {
    if (this.loaded) return this.originalModel;
    if (this.loadingPromise) return this.loadingPromise;

    this.loadingPromise = new Promise((resolve, reject) => {
      this.loader.load(
        SOLDIER_MODEL_PATH,
        (gltf) => {
          this.originalModel = gltf.scene;
          this.animations = gltf.animations || [];

          this.prepareModel(this.originalModel);
          this.loaded = true;

          resolve(this.originalModel);
        },
        undefined,
        (error) => {
          console.error("Soldier model loading failed:", error);
          reject(error);
        }
      );
    });

    try {
      return await this.loadingPromise;
    } catch (error) {
      this.loadingPromise = null;
      throw error;
    }
  }

  prepareModel(model) {
    model.traverse((object) => {
      if (!object.isMesh) return;

      object.castShadow = true;
      object.receiveShadow = true;

      const materials = Array.isArray(object.material)
        ? object.material
        : [object.material];

      for (const material of materials) {
        if (!material) continue;

        if (material.map) {
          material.map.colorSpace = THREE.SRGBColorSpace;
          material.map.anisotropy = 8;
        }

        material.needsUpdate = true;
      }
    });
  }

  createInstance() {
    if (!this.loaded) {
      throw new Error("Load the soldier model first.");
    }

    const model = SkeletonUtils.clone(this.originalModel);
    const mixer = new THREE.AnimationMixer(model);
    const actions = {};

    for (const clip of this.animations) {
      actions[clip.name.toLowerCase()] = mixer.clipAction(clip);
    }

    return {
      model,
      mixer,
      actions,
      animations: this.animations,
      currentAction: null
    };
  }

  playAnimation(instance, animationName, options = {}) {
    const action = instance?.actions?.[animationName.toLowerCase()];

    if (!action) return false;

    const previous = instance.currentAction;

    if (previous === action && action.isRunning()) return true;

    action.reset();
    action.enabled = true;

    action.setLoop(
      options.loop === false ? THREE.LoopOnce : THREE.LoopRepeat,
      options.loop === false ? 1 : Infinity
    );

    action.clampWhenFinished = options.loop === false;
    action.fadeIn(options.fadeDuration ?? 0.2);

    if (previous && previous !== action) {
      previous.fadeOut(options.fadeDuration ?? 0.2);
    }

    action.play();
    instance.currentAction = action;

    return true;
  }

  update(instance, deltaTime) {
    instance?.mixer?.update(deltaTime);
  }

  dispose() {
    if (!this.originalModel) return;

    this.originalModel.traverse((object) => {
      if (object.isMesh) object.geometry?.dispose();
    });

    this.originalModel = null;
    this.animations = [];
    this.loaded = false;
    this.loadingPromise = null;
  }
}

export const soldierAsset = new SoldierAsset();

export default soldierAsset;
