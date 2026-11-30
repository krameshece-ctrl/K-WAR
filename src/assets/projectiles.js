
import * as THREE from "three";

export class ProjectileSystem {
    constructor(scene, options = {}) {
        this.scene = scene;
        this.projectiles = [];

        this.maxProjectiles = options.maxProjectiles ?? 300;

        this.tracerMaterial = new THREE.MeshBasicMaterial({
            color: 0xffd58a,
            transparent: true,
            opacity: 0.9
        });

        this.sphereGeometry = new THREE.SphereGeometry(
            0.025,
            6,
            6
        );

        this.tracerGeometry = new THREE.CylinderGeometry(
            0.008,
            0.008,
            1,
            5
        );
    }

    spawn(origin, direction, options = {}) {
        if (this.projectiles.length >= this.maxProjectiles) {
            this.remove(this.projectiles[0]);
        }

        const velocity = direction.clone().normalize().multiplyScalar(
            options.speed ?? 180
        );

        const mesh = new THREE.Mesh(
            this.sphereGeometry,
            this.tracerMaterial
        );

        mesh.position.copy(origin);

        this.scene.add(mesh);

        const projectile = {
            mesh,
            velocity,
            life: options.life ?? 1.5,
            age: 0,
            damage: options.damage ?? 20,
            team: options.team ?? "blue",
            onImpact: options.onImpact ?? null,
            previousPosition: origin.clone()
        };

        this.projectiles.push(projectile);

        return projectile;
    }

    spawnTracer(start, end) {
        const direction = end.clone().sub(start);
        const distance = direction.length();

        if (distance <= 0) return null;

        const mesh = new THREE.Mesh(
            this.tracerGeometry,
            this.tracerMaterial
        );

        mesh.position.copy(start).add(end).multiplyScalar(0.5);
        mesh.scale.y = distance;

        mesh.quaternion.setFromUnitVectors(
            new THREE.Vector3(0, 1, 0),
            direction.normalize()
        );

        this.scene.add(mesh);

        const tracer = {
            mesh,
            life: 0.07,
            age: 0,
            isTracer: true
        };

        this.projectiles.push(tracer);

        return tracer;
    }

    update(deltaTime, collisionTest = null) {
        const dt = Math.min(deltaTime, 0.05);

        for (let i = this.projectiles.length - 1; i >= 0; i--) {
            const projectile = this.projectiles[i];

            projectile.age += dt;

            if (projectile.isTracer) {
                if (projectile.age >= projectile.life) {
                    this.remove(projectile);
                }

                continue;
            }

            projectile.previousPosition.copy(
                projectile.mesh.position
            );

            projectile.mesh.position.addScaledVector(
                projectile.velocity,
                dt
            );

            if (collisionTest) {
                const hit = collisionTest(
                    projectile.previousPosition,
                    projectile.mesh.position,
                    projectile
                );

                if (hit) {
                    if (projectile.onImpact) {
                        projectile.onImpact(hit, projectile);
                    }

                    this.remove(projectile);
                    continue;
                }
            }

            if (projectile.age >= projectile.life) {
                this.remove(projectile);
            }
        }
    }

    remove(projectile) {
        const index = this.projectiles.indexOf(projectile);

        if (index === -1) return;

        this.scene.remove(projectile.mesh);
        this.projectiles.splice(index, 1);
    }

    clear() {
        for (const projectile of [...this.projectiles]) {
            this.remove(projectile);
        }
    }

    dispose() {
        this.clear();

        this.sphereGeometry.dispose();
        this.tracerGeometry.dispose();
        this.tracerMaterial.dispose();
    }
}
