
import * as THREE from "three";

export class VehicleSystem {
    constructor(scene, options = {}) {
        this.scene = scene;
        this.vehicles = new Map();
        this.nextId = 1;

        this.gravity = options.gravity ?? 9.8;
    }

    registerVehicle(model, options = {}) {
        if (!model || !model.isObject3D) {
            throw new Error("A valid THREE.Object3D model is required.");
        }

        const id = this.nextId++;

        const vehicle = {
            id,
            model,
            type: options.type ?? "jeep",
            health: options.health ?? 1000,
            maxHealth: options.health ?? 1000,
            speed: options.speed ?? 0,
            maxSpeed: options.maxSpeed ?? 12,
            acceleration: options.acceleration ?? 5,
            turnSpeed: options.turnSpeed ?? 1.8,
            velocity: new THREE.Vector3(),
            destroyed: false,
            occupied: false,
            driver: null,
            wheels: options.wheels ?? [],
            onDestroy: options.onDestroy ?? null
        };

        this.vehicles.set(id, vehicle);

        if (!model.parent) {
            this.scene.add(model);
        }

        return id;
    }

    getVehicle(id) {
        return this.vehicles.get(id) ?? null;
    }

    enterVehicle(id, player) {
        const vehicle = this.vehicles.get(id);

        if (!vehicle || vehicle.destroyed || vehicle.occupied) {
            return false;
        }

        vehicle.occupied = true;
        vehicle.driver = player;

        return true;
    }

    exitVehicle(id) {
        const vehicle = this.vehicles.get(id);

        if (!vehicle || !vehicle.occupied) {
            return false;
        }

        vehicle.occupied = false;
        vehicle.driver = null;
        vehicle.speed = 0;
        vehicle.velocity.set(0, 0, 0);

        return true;
    }

    control(id, input, deltaTime) {
        const vehicle = this.vehicles.get(id);

        if (!vehicle || vehicle.destroyed || !vehicle.occupied) {
            return;
        }

        const dt = Math.min(deltaTime, 0.05);

        const throttle = THREE.MathUtils.clamp(
            input.throttle ?? 0,
            -1,
            1
        );

        const steering = THREE.MathUtils.clamp(
            input.steering ?? 0,
            -1,
            1
        );

        const braking = input.brake === true;

        if (braking) {
            vehicle.speed *= Math.max(0, 1 - 5 * dt);
        } else {
            vehicle.speed +=
                throttle * vehicle.acceleration * dt;
        }

        vehicle.speed = THREE.MathUtils.clamp(
            vehicle.speed,
            -vehicle.maxSpeed * 0.45,
            vehicle.maxSpeed
        );

        if (Math.abs(vehicle.speed) > 0.1) {
            const reverseFactor = Math.sign(vehicle.speed);

            vehicle.model.rotation.y -=
                steering *
                vehicle.turnSpeed *
                dt *
                reverseFactor;
        }

        const forward = new THREE.Vector3(0, 0, -1)
            .applyQuaternion(vehicle.model.quaternion);

        vehicle.velocity.copy(forward.multiplyScalar(vehicle.speed));

        vehicle.model.position.addScaledVector(
            vehicle.velocity,
            dt
        );

        this.updateWheels(vehicle, dt);
    }

    updateWheels(vehicle, deltaTime) {
        for (const wheel of vehicle.wheels) {
            if (!wheel) continue;

            wheel.rotation.x +=
                vehicle.speed * deltaTime * 1.5;
        }
    }

    damage(id, amount) {
        const vehicle = this.vehicles.get(id);

        if (!vehicle || vehicle.destroyed || amount <= 0) {
            return false;
        }

        vehicle.health = Math.max(
            0,
            vehicle.health - amount
        );

        if (vehicle.health === 0) {
            this.destroy(id);
            return true;
        }

        return false;
    }

    destroy(id) {
        const vehicle = this.vehicles.get(id);

        if (!vehicle || vehicle.destroyed) {
            return false;
        }

        vehicle.destroyed = true;
        vehicle.occupied = false;
        vehicle.driver = null;
        vehicle.speed = 0;
        vehicle.velocity.set(0, 0, 0);

        if (typeof vehicle.onDestroy === "function") {
            vehicle.onDestroy(vehicle);
        }

        return true;
    }

    update(deltaTime) {
        for (const vehicle of this.vehicles.values()) {
            if (vehicle.destroyed) continue;

            if (Math.abs(vehicle.speed) < 0.05) {
                vehicle.speed = 0;
            }
        }
    }

    removeVehicle(id) {
        const vehicle = this.vehicles.get(id);

        if (!vehicle) return;

        this.scene.remove(vehicle.model);
        this.vehicles.delete(id);
    }

    clear() {
        for (const vehicle of this.vehicles.values()) {
            this.scene.remove(vehicle.model);
        }

        this.vehicles.clear();
    }

    dispose() {
        this.clear();
    }
}
