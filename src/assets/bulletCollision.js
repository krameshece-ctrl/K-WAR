
import * as THREE from "three";

export class BulletCollisionSystem {
    constructor(scene, options = {}) {
        this.scene = scene;

        this.raycaster = new THREE.Raycaster();
        this.raycaster.near = 0;
        this.raycaster.far = options.maxDistance ?? 500;

        this.targets = new Map();
        this.nextId = 1;

        this.onImpact = options.onImpact ?? null;
    }

    register(object, options = {}) {
        if (!object?.isObject3D) {
            throw new Error("A valid THREE.Object3D is required.");
        }

        const id = this.nextId++;

        this.targets.set(id, {
            object,
            team: options.team ?? null,
            type: options.type ?? "environment",
            damageMultiplier: options.damageMultiplier ?? 1,
            onHit: options.onHit ?? null,
            enabled: true
        });

        return id;
    }

    unregister(id) {
        return this.targets.delete(id);
    }

    setEnabled(id, enabled) {
        const target = this.targets.get(id);

        if (target) {
            target.enabled = enabled;
        }
    }

    shoot(origin, direction, options = {}) {
        if (!origin || !direction) {
            return null;
        }

        const rayDirection = direction.clone().normalize();

        this.raycaster.set(origin, rayDirection);

        this.raycaster.far = options.range ?? 500;

        const objects = [];

        for (const target of this.targets.values()) {
            if (!target.enabled) continue;

            if (
                options.shooterTeam &&
                target.team === options.shooterTeam
            ) {
                continue;
            }

            if (
                options.ignore &&
                options.ignore.includes(target.object)
            ) {
                continue;
            }

            objects.push(target.object);
        }

        const hits = this.raycaster.intersectObjects(
            objects,
            true
        );

        if (hits.length === 0) {
            return null;
        }

        const hit = hits[0];

        let registeredTarget = null;

        for (const target of this.targets.values()) {
            let current = hit.object;

            while (current) {
                if (current === target.object) {
                    registeredTarget = target;
                    break;
                }

                current = current.parent;
            }

            if (registeredTarget) break;
        }

        if (!registeredTarget) {
            return null;
        }

        const normal = hit.face
            ? hit.face.normal.clone()
            : new THREE.Vector3(0, 1, 0);

        if (hit.object.matrixWorld) {
            const normalMatrix = new THREE.Matrix3()
                .getNormalMatrix(hit.object.matrixWorld);

            normal.applyMatrix3(normalMatrix).normalize();
        }

        const result = {
            point: hit.point.clone(),
            normal,
            distance: hit.distance,
            object: hit.object,
            target: registeredTarget.object,
            targetType: registeredTarget.type,
            damage: (options.damage ?? 25) *
                registeredTarget.damageMultiplier
        };

        if (typeof registeredTarget.onHit === "function") {
            registeredTarget.onHit(result);
        }

        if (typeof this.onImpact === "function") {
            this.onImpact(result);
        }

        return result;
    }

    clear() {
        this.targets.clear();
    }

    dispose() {
        this.clear();
    }
}
