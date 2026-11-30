
import * as THREE from "three";

export class MaterialFactory {
    constructor(renderer = null) {
        this.renderer = renderer;
        this.textureLoader = new THREE.TextureLoader();
        this.textureCache = new Map();
        this.materialCache = new Map();

        this.anisotropy = renderer
            ? renderer.capabilities.getMaxAnisotropy()
            : 4;
    }

    loadTexture(path, options = {}) {
        if (this.textureCache.has(path)) {
            return this.textureCache.get(path);
        }

        const texture = this.textureLoader.load(path);

        texture.colorSpace = options.colorSpace || THREE.SRGBColorSpace;
        texture.anisotropy = this.anisotropy;
        texture.wrapS = options.wrapS || THREE.RepeatWrapping;
        texture.wrapT = options.wrapT || THREE.RepeatWrapping;

        if (options.repeat) {
            texture.repeat.set(
                options.repeat[0],
                options.repeat[1]
            );
        }

        this.textureCache.set(path, texture);
        return texture;
    }

    createMaterial(name, settings = {}) {
        if (this.materialCache.has(name)) {
            return this.materialCache.get(name);
        }

        const material = new THREE.MeshStandardMaterial({
            color: settings.color ?? 0xffffff,
            metalness: settings.metalness ?? 0,
            roughness: settings.roughness ?? 0.8,
            normalScale: new THREE.Vector2(
                settings.normalStrength ?? 1,
                settings.normalStrength ?? 1
            ),
            aoMapIntensity: settings.aoIntensity ?? 1,
            envMapIntensity: settings.environmentIntensity ?? 1
        });

        if (settings.map) {
            material.map = this.loadTexture(settings.map);
        }

        if (settings.normalMap) {
            material.normalMap = this.loadTexture(
                settings.normalMap,
                { colorSpace: THREE.NoColorSpace }
            );
        }

        if (settings.roughnessMap) {
            material.roughnessMap = this.loadTexture(
                settings.roughnessMap,
                { colorSpace: THREE.NoColorSpace }
            );
        }

        if (settings.metalnessMap) {
            material.metalnessMap = this.loadTexture(
                settings.metalnessMap,
                { colorSpace: THREE.NoColorSpace }
            );
        }

        if (settings.aoMap) {
            material.aoMap = this.loadTexture(
                settings.aoMap,
                { colorSpace: THREE.NoColorSpace }
            );
        }

        if (settings.transparent) {
            material.transparent = true;
            material.opacity = settings.opacity ?? 0.5;
        }

        if (settings.side === "double") {
            material.side = THREE.DoubleSide;
        }

        material.name = name;
        this.materialCache.set(name, material);

        return material;
    }

    createMilitaryMetal(name = "military-metal") {
        return this.createMaterial(name, {
            color: 0x555b52,
            metalness: 0.85,
            roughness: 0.32
        });
    }

    createWeaponMetal(name = "weapon-metal") {
        return this.createMaterial(name, {
            color: 0x303030,
            metalness: 0.95,
            roughness: 0.24
        });
    }

    createWeaponGrip(name = "weapon-grip") {
        return this.createMaterial(name, {
            color: 0x202020,
            metalness: 0.05,
            roughness: 0.88
        });
    }

    createConcrete(name = "concrete") {
        return this.createMaterial(name, {
            color: 0x777777,
            metalness: 0,
            roughness: 0.96
        });
    }

    createGlass(name = "glass") {
        return this.createMaterial(name, {
            color: 0xaacddd,
            metalness: 0,
            roughness: 0.08,
            transparent: true,
            opacity: 0.28
        });
    }

    createRubber(name = "rubber") {
        return this.createMaterial(name, {
            color: 0x171717,
            metalness: 0,
            roughness: 0.98
        });
    }

    createFabric(name = "military-fabric") {
        return this.createMaterial(name, {
            color: 0x59634b,
            metalness: 0,
            roughness: 1
        });
    }

    createSkin(name = "character-skin") {
        return this.createMaterial(name, {
            color: 0xb98262,
            metalness: 0,
            roughness: 0.72
        });
    }

    createMaterialFromTextures(name, maps = {}) {
        return this.createMaterial(name, {
            map: maps.albedo,
            normalMap: maps.normal,
            roughnessMap: maps.roughness,
            metalnessMap: maps.metalness,
            aoMap: maps.ao,
            metalness: maps.metalnessValue ?? 0,
            roughness: maps.roughnessValue ?? 0.8
        });
    }

    setRenderer(renderer) {
        this.renderer = renderer;

        if (renderer) {
            this.anisotropy =
                renderer.capabilities.getMaxAnisotropy();
        }
    }

    dispose() {
        for (const texture of this.textureCache.values()) {
            texture.dispose();
        }

        for (const material of this.materialCache.values()) {
            material.dispose();
        }

        this.textureCache.clear();
        this.materialCache.clear();
    }
}

export const materials = new MaterialFactory();
