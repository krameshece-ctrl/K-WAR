
import * as THREE from "three";

export class DestructionSystem {
    constructor(scene, options = {}) {
        this.scene = scene;
        this.maxObjects = options.maxObjects ?? 200;
        this.objects = new Map();
        this.nextId = 1;
        this.debris = [];
    }

    register(object, options = {}) {
        if (!object || !object.isObject3D) {
            throw new Error("A valid THREE.Object3D is required.");
        }

        const id = this.nextId++;

        this.objects.set(id, {
            id,
            object,
            health: options.health ?? 100,
            maxHealth: options.health ?? 100,
            destroyed: false,
            debrisCount: options.debrisCount ?? 5,
            debrisScale: options.debrisScale ?? 0.25,
            debrisLifetime: options.debrisLifetime ?? 8,
            onDestroy: options.onDestroy ?? null
        });

        return id;
    }

    damage(id, amount, impactPoint = null) {
        const item = this.objects.get(id);

        if (!item || item.destroyed || amount <= 0) {
            return false;
        }

        item.health = Math.max(0, item.health - amount);

        if (item.health <= 0) {
            this.destroy(id, impactPoint);
            return true;
        }

        return false;
    }

    destroy(id, impactPoint = null) {
        const item = this.objects.get(id);

        if (!item || item.destroyed) return false;

        item.destroyed = true;

        const object = item.object;
        const position = new THREE.Vector3();

        object.getWorldPosition(position);

        this.createDebris(
            object,
            position,
            item,
            impactPoint
        );

        this.scene.remove(object);

        if (typeof item.onDestroy === "function") {
            item.onDestroy({
                id,
                position: position.clone(),
                impactPoint
            });
        }

        this.objects.delete(id);

        return true;
    }

    createDebris(object, position, item, impactPoint) {
        const bounds = new THREE.Box3().setFromObject(object);
        const size = bounds.getSize(new THREE.Vector3());

        const center = bounds.getCenter(new THREE.Vector3());

        const sourceMeshes = [];

        object.traverse((child) => {
            if (child.isMesh) {
                sourceMeshes.push(child);
            }
        });

        if (sourceMeshes.length === 0) return;

        for (let i = 0; i < item.debrisCount; i++) {
            const source = sourceMeshes[
                Math.floor(Math.random() * sourceMeshes.length)
            ];

            const geometry = new THREE.BoxGeometry(
                Math.max(0.08, size.x * item.debrisScale),
                Math.max(0.08, size.y * item.debrisScale),
                Math.max(0.08, size.z * item.debrisScale)
            );

            const material = Array.isArray(source.material)
                ? source.material[0]
                : source.material;

            const fragment = new THREE.Mesh(
                geometry,
                material
            );

            fragment.position.copy(center);

            fragment.position.x += (Math.random() - 0.5) * size.x;
            fragment.position.y += Math.random() * size.y;
            fragment.position.z += (Math.random() - 0.5) * size.z;

            fragment.rotation.set(
                Math.random() * Math.PI,
                Math.random() * Math.PI,
                Math.random() * Math.PI
            );

            fragment.castShadow = true;
            fragment.receiveShadow = true;

            this.scene.add(fragment);

            const velocity = new THREE.Vector3(
                (Math.random() - 0.5) * 5,
                2 + Math.random() * 5,
                (Math.random() - 0.5) * 5
            );

            if (impactPoint) {
                const direction = fragment.position
                    .clone()
                    .sub(impactPoint)
                    .normalize();

                velocity.addScaledVector(direction, 4);
            }

            this.debris.push({
                mesh: fragment,
                velocity,
                rotationSpeed: new THREE.Vector3(
                    Math.random() * 5,
                    Math.random() * 5,
                    Math.random() * 5
                ),
                age: 0,
                lifetime: item.debrisLifetime
            });
        }
    }

    update(deltaTime) {
        const dt = Math.min(deltaTime, 0.05);

        for (let i = this.debris.length - 1; i >= 0; i--) {
            const piece = this.debris[i];

            piece.age += dt;

            if (piece.age >= piece.lifetime) {
                this.removeDebris(i);
                continue;
            }

            piece.velocity.y -= 9.8 * dt;

            piece.mesh.position.addScaledVector(
                piece.velocity,
                dt
            );

            piece.mesh.rotation.x += piece.rotationSpeed.x * dt;
            piece.mesh.rotation.y += piece.rotationSpeed.y * dt;
            piece.mesh.rotation.z += piece.rotationSpeed.z * dt;

            if (piece.mesh.position.y < 0) {
                piece.mesh.position.y = 0;
                piece.velocity.y *= -0.25;
                piece.velocity.x *= 0.75;
                piece.velocity.z *= 0.75;
            }
        }
    }

    removeDebris(index) {
        const piece = this.debris[index];

        if (!piece) return;

        this.scene.remove(piece.mesh);
        piece.mesh.geometry.dispose();

        this.debris.splice(index, 1);
    }

    clear() {
        for (const item of this.objects.values()) {
            this.scene.remove(item.object);
        }

        this.objects.clear();

        while (this.debris.length > 0) {
            this.removeDebris(this.debris.length - 1);
        }
    }

    dispose() {
        this.clear();
    }
}
