
import * as THREE from "three";

export class WeaponAnimations {
    constructor(weaponGroup) {
        this.weapon = weaponGroup;

        this.clock = new THREE.Clock();

        this.state = {
            firing: false,
            aiming: false,
            reloading: false,
            switching: false
        };

        this.recoil = 0;
        this.recoilVelocity = 0;
        this.reloadProgress = 0;
        this.switchProgress = 0;

        this.basePosition = weaponGroup.position.clone();
        this.baseRotation = weaponGroup.rotation.clone();

        this.currentTime = 0;
        this.fireKick = 0;
        this.breathingTime = 0;
    }

    fire(strength = 1) {
        this.recoilVelocity += 0.12 * strength;
        this.fireKick = Math.min(1, this.fireKick + 0.8);
        this.state.firing = true;
    }

    aim(enabled) {
        this.state.aiming = enabled;
    }

    reload(duration = 2) {
        this.state.reloading = true;
        this.reloadProgress = 0;
        this.reloadDuration = Math.max(0.1, duration);
    }

    switchWeapon() {
        this.state.switching = true;
        this.switchProgress = 0;
    }

    update(deltaTime) {
        const dt = Math.min(deltaTime, 0.05);

        this.currentTime += dt;
        this.breathingTime += dt;

        this.recoilVelocity -= this.recoil * 10 * dt;
        this.recoilVelocity *= Math.exp(-8 * dt);
        this.recoil += this.recoilVelocity * dt;

        this.recoil = THREE.MathUtils.clamp(
            this.recoil,
            0,
            0.35
        );

        this.fireKick = THREE.MathUtils.damp(
            this.fireKick,
            0,
            12,
            dt
        );

        const breathing = Math.sin(
            this.breathingTime * 1.6
        ) * 0.003;

        let targetPosition = this.basePosition.clone();
        let targetRotation = this.baseRotation.clone();

        if (this.state.aiming) {
            targetPosition.x -= 0.12;
            targetPosition.y -= 0.025;
            targetPosition.z += 0.18;
        }

        targetPosition.y -= breathing;
        targetPosition.y -= this.recoil * 0.16;
        targetPosition.z += this.recoil * 0.22;

        targetRotation.x -= this.recoil * 0.7;
        targetRotation.z += this.fireKick * 0.035;

        if (this.state.reloading) {
            this.reloadProgress += dt / this.reloadDuration;

            const progress = Math.min(
                this.reloadProgress,
                1
            );

            const reloadMotion = Math.sin(progress * Math.PI);

            targetPosition.y -= reloadMotion * 0.18;
            targetPosition.x += reloadMotion * 0.12;
            targetRotation.z += reloadMotion * 0.35;

            if (progress >= 1) {
                this.state.reloading = false;
            }
        }

        if (this.state.switching) {
            this.switchProgress += dt * 2.5;

            const progress = Math.min(
                this.switchProgress,
                1
            );

            targetPosition.y -= Math.sin(progress * Math.PI) * 0.35;
            targetPosition.x += Math.sin(progress * Math.PI) * 0.15;

            if (progress >= 1) {
                this.state.switching = false;
            }
        }

        const smoothing = 1 - Math.exp(-14 * dt);

        this.weapon.position.lerp(
            targetPosition,
            smoothing
        );

        this.weapon.rotation.x = THREE.MathUtils.lerp(
            this.weapon.rotation.x,
            targetRotation.x,
            smoothing
        );

        this.weapon.rotation.y = THREE.MathUtils.lerp(
            this.weapon.rotation.y,
            targetRotation.y,
            smoothing
        );

        this.weapon.rotation.z = THREE.MathUtils.lerp(
            this.weapon.rotation.z,
            targetRotation.z,
            smoothing
        );
    }

    reset() {
        this.state.firing = false;
        this.state.aiming = false;
        this.state.reloading = false;
        this.state.switching = false;

        this.recoil = 0;
        this.recoilVelocity = 0;
        this.fireKick = 0;
        this.reloadProgress = 0;
        this.switchProgress = 0;

        this.weapon.position.copy(this.basePosition);
        this.weapon.rotation.copy(this.baseRotation);
    }

    dispose() {
        this.reset();
        this.weapon = null;
    }
}
