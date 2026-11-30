
import * as THREE from "three";

export class DamageFeedback {
    constructor(camera, options = {}) {
        this.camera = camera;
        this.domElement = options.domElement || document.body;

        this.hitDirection = new THREE.Vector3();
        this.shakeIntensity = 0;
        this.shakeDuration = 0;
        this.shakeTime = 0;

        this.originalPosition = camera.position.clone();

        this.overlay = document.createElement("div");
        this.overlay.style.cssText = `
            position: fixed;
            inset: 0;
            pointer-events: none;
            z-index: 1000;
            opacity: 0;
            background: radial-gradient(
                circle,
                transparent 35%,
                rgba(180, 0, 0, 0.65) 100%
            );
            transition: opacity 0.12s ease;
        `;

        document.body.appendChild(this.overlay);

        this.indicator = document.createElement("div");
        this.indicator.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            width: 90px;
            height: 90px;
            margin: -45px;
            border: 5px solid transparent;
            border-top-color: rgba(255, 40, 40, 0.95);
            border-radius: 50%;
            opacity: 0;
            pointer-events: none;
            z-index: 1001;
        `;

        document.body.appendChild(this.indicator);

        this.damageNumbers = [];
    }

    showDamage(amount, sourcePosition = null) {
        this.overlay.style.opacity = "1";

        clearTimeout(this.overlayTimeout);

        this.overlayTimeout = setTimeout(() => {
            this.overlay.style.opacity = "0";
        }, 180);

        if (sourcePosition) {
            this.showHitDirection(sourcePosition);
        }

        this.showDamageNumber(amount);

        this.shake(0.08, 0.18);
    }

    showHitDirection(sourcePosition) {
        const direction = sourcePosition.clone().sub(
            this.camera.position
        );

        direction.y = 0;
        direction.normalize();

        const forward = new THREE.Vector3(0, 0, -1)
            .applyQuaternion(this.camera.quaternion);

        forward.y = 0;
        forward.normalize();

        const angle = Math.atan2(
            forward.x * direction.z - forward.z * direction.x,
            forward.dot(direction)
        );

        this.indicator.style.transform =
            `rotate(${angle * 180 / Math.PI}deg)`;

        this.indicator.style.opacity = "1";

        clearTimeout(this.indicatorTimeout);

        this.indicatorTimeout = setTimeout(() => {
            this.indicator.style.opacity = "0";
        }, 350);
    }

    showDamageNumber(amount) {
        const element = document.createElement("div");

        element.textContent = `-${Math.round(amount)}`;

        element.style.cssText = `
            position: fixed;
            left: 50%;
            top: 43%;
            color: #ff4545;
            font: bold 25px Arial, sans-serif;
            text-shadow: 0 2px 5px #000;
            pointer-events: none;
            z-index: 1002;
            transform: translate(-50%, 0);
            opacity: 1;
            transition: transform 0.65s ease, opacity 0.65s ease;
        `;

        document.body.appendChild(element);

        requestAnimationFrame(() => {
            element.style.transform =
                "translate(-50%, -55px)";
            element.style.opacity = "0";
        });

        this.damageNumbers.push(element);

        setTimeout(() => {
            element.remove();

            const index = this.damageNumbers.indexOf(element);

            if (index !== -1) {
                this.damageNumbers.splice(index, 1);
            }
        }, 700);
    }

    shake(intensity = 0.08, duration = 0.2) {
        this.shakeIntensity = Math.max(
            this.shakeIntensity,
            intensity
        );

        this.shakeDuration = duration;
        this.shakeTime = 0;
    }

    update(deltaTime) {
        if (this.shakeTime >= this.shakeDuration) {
            return;
        }

        this.shakeTime += Math.min(deltaTime, 0.05);

        const progress = Math.min(
            this.shakeTime / this.shakeDuration,
            1
        );

        const strength =
            this.shakeIntensity * (1 - progress);

        this.camera.position.x +=
            (Math.random() - 0.5) * strength;

        this.camera.position.y +=
            (Math.random() - 0.5) * strength;

        if (progress >= 1) {
            this.shakeIntensity = 0;
        }
    }

    dispose() {
        clearTimeout(this.overlayTimeout);
        clearTimeout(this.indicatorTimeout);

        this.overlay.remove();
        this.indicator.remove();

        for (const element of this.damageNumbers) {
            element.remove();
        }

        this.damageNumbers = [];
    }
}
