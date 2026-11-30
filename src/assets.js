
/* ==========================================
   KRITHIK'S TPS WAR GAME
   FILE 4: src/assets.js
   3D ASSET LOADING SYSTEM
   ========================================== */

import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";

class AssetManager {

  constructor() {
    this.gltfLoader = new GLTFLoader();

    this.dracoLoader = new DRACOLoader();
    this.dracoLoader.setDecoderPath(
      "https://www.gstatic.com/draco/versioned/decoders/1.5.7/"
    );

    this.gltfLoader.setDRACOLoader(this.dracoLoader);

    this.textureLoader = new THREE.TextureLoader();

    this.models = new Map();
    this.textures = new Map();
    this.loading = new Map();
    this.failedAssets = new Set();
  }

  // Load a GLTF or GLB model
  async loadModel(name, url) {

    if (this.models.has(name)) {
      return this.models.get(name);
    }

    if (this.loading.has(name)) {
      return this.loading.get(name);
    }

    const promise = new Promise((resolve, reject) => {

      this.gltfLoader.load(
        url,

        (gltf) => {
          const model = gltf.scene;

          model.traverse((object) => {

            if (object.isMesh) {
              object.castShadow = true;
              object.receiveShadow = true;

              if (object.material) {
                object.material.needsUpdate = true;
              }
            }

          });

          const asset = {
            scene: model,
            animations: gltf.animations || [],
            userData: gltf.userData || {}
          };

          this.models.set(name, asset);
          this.loading.delete(name);

          console.log(`3D model loaded: ${name}`);

          resolve(asset);
        },

        undefined,

        (error) => {
          this.loading.delete(name);
          this.failedAssets.add(name);

          console.error(`Failed to load model: ${name}`, error);

          reject(error);
        }
      );

    });

    this.loading.set(name, promise);

    return promise;
  }

  // Load a texture
  async loadTexture(name, url, options = {}) {

    if (this.textures.has(name)) {
      return this.textures.get(name);
    }

    return new Promise((resolve, reject) => {

      this.textureLoader.load(
        url,

        (texture) => {

          texture.colorSpace = options.colorSpace ||
            THREE.SRGBColorSpace;

          texture.wrapS = options.wrapS ||
            THREE.RepeatWrapping;

          texture.wrapT = options.wrapT ||
            THREE.RepeatWrapping;

          if (options.repeat) {
            texture.repeat.set(
              options.repeat.x || 1,
              options.repeat.y || 1
            );
          }

          texture.anisotropy = 8;
          texture.needsUpdate = true;

          this.textures.set(name, texture);

          console.log(`Texture loaded: ${name}`);

          resolve(texture);
        },

        undefined,

        (error) => {
          console.error(`Failed to load texture: ${name}`, error);
          reject(error);
        }
      );

    });
  }

  // Create a separate copy of a loaded model
  getModel(name) {

    const asset = this.models.get(name);

    if (!asset) {
      console.warn(`Model not available: ${name}`);
      return null;
    }

    const clone = asset.scene.clone(true);

    return {
      scene: clone,
      animations: asset.animations,
      userData: asset.userData
    };
  }

  // Get a loaded texture
  getTexture(name) {
    return this.textures.get(name) || null;
  }

  // Load multiple models
  async loadModelBatch(assets) {

    const results = await Promise.allSettled(
      assets.map(asset =>
        this.loadModel(asset.name, asset.url)
      )
    );

    return results;
  }

  // Load multiple textures
  async loadTextureBatch(assets) {

    const results = await Promise.allSettled(
      assets.map(asset =>
        this.loadTexture(
          asset.name,
          asset.url,
          asset.options || {}
        )
      )
    );

    return results;
  }

  // Dispose of loaded resources
  dispose() {

    for (const asset of this.models.values()) {

      asset.scene.traverse((object) => {

        if (!object.isMesh) return;

        object.geometry?.dispose();

        if (Array.isArray(object.material)) {
          object.material.forEach(material =>
            material.dispose()
          );
        } else {
          object.material?.dispose();
        }

      });

    }

    for (const texture of this.textures.values()) {
      texture.dispose();
    }

    this.models.clear();
    this.textures.clear();
    this.loading.clear();

    this.dracoLoader.dispose();
  }

}

export const assets = new AssetManager();
