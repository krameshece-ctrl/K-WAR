
import * as THREE from "three";

export class ExplosionSystem {
    constructor(scene, options = {}) {
        this.scene = scene;
        this.explosions = [];
        this.maxExplosions = options.maxExplosions ?? 20;

        this.gravity = 9.8;

        this.sharedGeometry = new THREE.SphereGeometry(1, 16, 12);

        this.material = new THREE.MeshBasicMaterial({
            color: 0xff7b24,
            transparent: true,
            opacity: 0.9,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });
    }

    create(position, options = {}) {
        const radius = options.radius ?? 8;
        const duration = options.duration ?? 1.2;
        const damage = options.damage ?? 100;

        const light = new THREE.PointLight(
            0xff7722,
            options.lightIntensity ?? 15,
            radius * 5,
            2
        );

        light.position.copy(position);
        this.scene.add(light);

        const mesh = new THREE.Mesh(
            this.sharedGeometry,
            this.material.clone()
        );

        mesh.position.copy(position);
        mesh.scale.setScalar(0.2);

        this.scene.add(mesh);

        const explosion = {
            position: position.clone(),
            radius,
            duration,
            age: 0,
            damage,
            light,
            mesh,
            hitTargets: new Set(),
            onDamage: options.onDamage ?? null
        };

        this.explosions.push(explosion);

        this.applyDamage(explosion, options.targets ?? []);

        while (this.explosions.length > this.maxExplosions) {
            this.removeExplosion(0);
        }

        return explosion;
    }

    applyDamage(explosion, targets) {
        for (const target of targets) {
            if (!target || explosion.hitTargets.has(target)) {
                continue;
            }

            const targetPosition = new THREE.Vector3();

            if (target.getWorldPosition) {
                target.getWorldPosition(targetPosition);
            } else if (target.position) {
                targetPosition.copy(target.position);
            } else {
                continue;
            }

            const distance = targetPosition.distanceTo(
                explosion.position
            );

            if (distance > explosion.radius) {
                continue;
            }

            const falloff = 1 - distance / explosion.radius;
            const appliedDamage = explosion.damage * falloff;

            explosion.hitTargets.add(target);

            if (typeof explosion.onDamage === "function") {
                explosion.onDamage(target, appliedDamage);
            } else if (typeof target.takeDamage === "function") {
                target.takeDamage(appliedDamage);
            }
        }
    }

    update(deltaTime) {
        const dt = Math.min(deltaTime, 0.05);

        for (let i = this.explosions.length - 1; i >= 0; i--) {
            const explosion = this.explosions[i];

            explosion.age += dt;

            const progress = Math.min(
                explosion.age / explosion.duration,
                1
            );

            const expansion = 0.2 + progress * explosion.radius;

            explosion.mesh.scale.setScalar(expansion);

            explosion.mesh.material.opacity =
                0.9 * (1 - progress);

            explosion.light.intensity =
                15 * (1 - progress);

            if (progress >= 1) {
                this.removeExplosion(i);
            }
        }
    }

    removeExplosion(index) {
        const explosion = this.explosions[index];

        if (!explosion) return;

        this.scene.remove(explosion.mesh);
        this.scene.remove(explosion.light);

        explosion.mesh.material.dispose();

        this.explosions.splice(index, 1);
    }

    clear() {
        while (this.explosions.length > 0) {
            this.removeExplosion(this.explosions.length - 1);
        }
    }

    dispose() {
        this.clear();

        this.sharedGeometry.dispose();
        this.material.dispose();
    }
}
