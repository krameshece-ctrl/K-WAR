
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

export class EnvironmentLoader {
    constructor(scene) {
        this.scene = scene;
        this.loader = new GLTFLoader();

        this.models = new Map();
        this.instances = new Map();
    }

    async loadModel(name, url) {
        if (this.models.has(name)) {
            return this.models.get(name);
        }

        try {
            const gltf = await this.loader.loadAsync(url);

            const model = gltf.scene;

            model.traverse((object) => {
                if (!object.isMesh) return;

                object.castShadow = true;
                object.receiveShadow = true;

                if (object.material) {
                    const materials = Array.isArray(object.material)
                        ? object.material
                        : [object.material];

                    materials.forEach((material) => {
                        material.needsUpdate = true;

                        if ("roughness" in material) {
                            material.roughness = Math.max(
                                0.1,
                                material.roughness
                            );
                        }
                    });
                }
            });

            this.models.set(name, {
                scene: model,
                animations: gltf.animations
            });

            return this.models.get(name);
        } catch (error) {
            console.error(
                `Failed to load environment model: ${name}`,
                error
            );

            return null;
        }
    }

    createInstance(name, options = {}) {
        const asset = this.models.get(name);

        if (!asset) {
            console.warn(`Model "${name}" has not been loaded.`);
            return null;
        }

        const instance = asset.scene.clone(true);

        instance.position.set(
            options.x ?? 0,
            options.y ?? 0,
            options.z ?? 0
        );

        instance.rotation.set(
            options.rotationX ?? 0,
            options.rotationY ?? 0,
            options.rotationZ ?? 0
        );

        const scale = options.scale ?? 1;

        instance.scale.set(
            scale,
            scale,
            scale
        );

        this.scene.add(instance);

        if (!this.instances.has(name)) {
            this.instances.set(name, new Set());
        }

        this.instances.get(name).add(instance);

        return instance;
    }

    removeInstance(name, instance) {
        const group = this.instances.get(name);

        if (!group || !group.has(instance)) {
            return;
        }

        this.scene.remove(instance);
        group.delete(instance);
    }

    removeAllInstances(name) {
        const group = this.instances.get(name);

        if (!group) return;

        for (const instance of group) {
            this.scene.remove(instance);
        }

        group.clear();
    }

    getModel(name) {
        return this.models.get(name) ?? null;
    }

    clearInstances() {
        for (const group of this.instances.values()) {
            for (const instance of group) {
                this.scene.remove(instance);
            }

            group.clear();
        }
    }

    dispose() {
        this.clearInstances();

        const geometries = new Set();
        const materials = new Set();
        const textures = new Set();

        for (const asset of this.models.values()) {
            asset.scene.traverse((object) => {
                if (!object.isMesh) return;

                if (object.geometry) {
                    geometries.add(object.geometry);
                }

                const meshMaterials = Array.isArray(object.material)
                    ? object.material
                    : [object.material];

                meshMaterials.forEach((material) => {
                    if (!material) return;

                    materials.add(material);

                    for (const value of Object.values(material)) {
                        if (value && value.isTexture) {
                            textures.add(value);
                        }
                    }
                });
            });
        }

        geometries.forEach((geometry) => geometry.dispose());
        materials.forEach((material) => material.dispose());
        textures.forEach((texture) => texture.dispose());

        this.models.clear();
        this.instances.clear();
    }
}
