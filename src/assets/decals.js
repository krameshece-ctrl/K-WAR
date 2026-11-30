
import * as THREE from "three";

export class DecalSystem {
    constructor(scene, options = {}) {
        this.scene = scene;

        this.maxDecals = options.maxDecals ?? 300;
        this.decals = [];

        this.materials = {
            bullet: new THREE.MeshStandardMaterial({
                color: 0x171717,
                roughness: 1,
                metalness: 0,
                polygonOffset: true,
                polygonOffsetFactor: -4,
                depthWrite: false
            }),

            scorch: new THREE.MeshStandardMaterial({
                color: 0x29221b,
                roughness: 1,
                transparent: true,
                opacity: 0.8,
                polygonOffset: true,
                polygonOffsetFactor: -4,
                depthWrite: false
            }),

            blood: new THREE.MeshStandardMaterial({
                color: 0x500909,
                roughness: 0.9,
                transparent: true,
                opacity: 0.85,
                polygonOffset: true,
                polygonOffsetFactor: -4,
                depthWrite: false
            })
        };

        this.geometries = {
            bullet: new THREE.CircleGeometry(0.045, 12),
            scorch: new THREE.CircleGeometry(0.28, 20),
            blood: new THREE.CircleGeometry(0.16, 16)
        };
    }

    addDecal(position, normal, type = "bullet", options = {}) {
        if (!this.materials[type] || !this.geometries[type]) {
            return null;
        }

        const direction = normal.clone().normalize();

        const mesh = new THREE.Mesh(
            this.geometries[type],
            this.materials[type]
        );

        mesh.position.copy(position).addScaledVector(
            direction,
            0.012
        );

        mesh.quaternion.setFromUnitVectors(
            new THREE.Vector3(0, 0, 1),
            direction
        );

        mesh.rotateZ(Math.random() * Math.PI * 2);

        const scale = options.scale ?? 1;

        mesh.scale.set(
            scale,
            scale * (0.8 + Math.random() * 0.4),
            1
        );

        mesh.renderOrder = 2;

        this.scene.add(mesh);

        this.decals.push({
            mesh,
            createdAt: performance.now(),
            lifetime: options.lifetime ?? Infinity
        });

        this.enforceLimit();

        return mesh;
    }

    addBulletHole(position, normal, options = {}) {
        return this.addDecal(
            position,
            normal,
            "bullet",
            options
        );
    }

    addScorchMark(position, normal, options = {}) {
        return this.addDecal(
            position,
            normal,
            "scorch",
            options
        );
    }

    addBloodMark(position, normal, options = {}) {
        return this.addDecal(
            position,
            normal,
            "blood",
            options
        );
    }

    enforceLimit() {
        while (this.decals.length > this.maxDecals) {
            this.removeDecal(0);
        }
    }

    removeDecal(index) {
        const decal = this.decals[index];

        if (!decal) return;

        this.scene.remove(decal.mesh);
        this.decals.splice(index, 1);
    }

    update() {
        const now = performance.now();

        for (let i = this.decals.length - 1; i >= 0; i--) {
            const decal = this.decals[i];

            if (
                Number.isFinite(decal.lifetime) &&
                now - decal.createdAt > decal.lifetime
            ) {
                this.removeDecal(i);
            }
        }
    }

    clear() {
        while (this.decals.length > 0) {
            this.removeDecal(this.decals.length - 1);
        }
    }

    dispose() {
        this.clear();

        Object.values(this.geometries).forEach(
            geometry => geometry.dispose()
        );

        Object.values(this.materials).forEach(
            material => material.dispose()
        );
    }
}
