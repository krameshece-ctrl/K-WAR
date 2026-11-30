
import * as THREE from "three";

export class ImpactEffects {
    constructor(scene) {
        this.scene = scene;
        this.effects = [];

        this.materials = {
            concrete: new THREE.MeshBasicMaterial({
                color: 0xb8b8b8,
                transparent: true,
                opacity: 0.9
            }),

            metal: new THREE.MeshBasicMaterial({
                color: 0xffd58a,
                transparent: true,
                opacity: 0.95
            }),

            wood: new THREE.MeshBasicMaterial({
                color: 0x9b6841,
                transparent: true,
                opacity: 0.9
            }),

            dirt: new THREE.MeshBasicMaterial({
                color: 0x92734d,
                transparent: true,
                opacity: 0.8
            }),

            glass: new THREE.MeshBasicMaterial({
                color: 0xaadfff,
                transparent: true,
                opacity: 0.85
            })
        };

        this.geometry = new THREE.SphereGeometry(
            0.035,
            6,
            6
        );
    }

    createImpact(position, normal, surface = "concrete") {
        const material =
            this.materials[surface] ||
            this.materials.concrete;

        const particleCount = surface === "metal" ? 12 : 7;

        const group = new THREE.Group();
        group.position.copy(position);

        const normalDirection = normal
            ? normal.clone().normalize()
            : new THREE.Vector3(0, 1, 0);

        for (let i = 0; i < particleCount; i++) {
            const particle = new THREE.Mesh(
                this.geometry,
                material
            );

            particle.position.set(0, 0, 0);

            const randomDirection = new THREE.Vector3(
                Math.random() - 0.5,
                Math.random(),
                Math.random() - 0.5
            ).normalize();

            if (normal) {
                randomDirection.addScaledVector(
                    normalDirection,
                    0.8
                ).normalize();
            }

            particle.userData.velocity =
                randomDirection.multiplyScalar(
                    2 + Math.random() * 5
                );

            particle.userData.life =
                0.25 + Math.random() * 0.35;

            particle.userData.age = 0;

            group.add(particle);
        }

        this.scene.add(group);

        const effect = {
            group,
            particles: group.children
        };

        this.effects.push(effect);

        return effect;
    }

    update(deltaTime) {
        const dt = Math.min(deltaTime, 0.05);

        for (let i = this.effects.length - 1; i >= 0; i--) {
            const effect = this.effects[i];

            let alive = false;

            for (const particle of effect.particles) {
                const data = particle.userData;

                if (data.age >= data.life) {
                    particle.visible = false;
                    continue;
                }

                alive = true;

                data.age += dt;

                data.velocity.y -= 9.8 * dt;

                particle.position.addScaledVector(
                    data.velocity,
                    dt
                );

                const progress = data.age / data.life;

                particle.scale.setScalar(
                    Math.max(0, 1 - progress)
                );

                particle.material.opacity =
                    Math.max(0, 1 - progress);
            }

            if (!alive) {
                this.scene.remove(effect.group);
                this.effects.splice(i, 1);
            }
        }
    }

    clear() {
        for (const effect of this.effects) {
            this.scene.remove(effect.group);
        }

        this.effects.length = 0;
    }

    dispose() {
        this.clear();

        this.geometry.dispose();

        for (const material of Object.values(this.materials)) {
            material.dispose();
        }
    }
}
