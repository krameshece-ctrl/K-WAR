
import * as THREE from "three";

export class WeatherSystem {
    constructor(scene, options = {}) {
        this.scene = scene;

        this.weather = "clear";
        this.wind = new THREE.Vector3(1, 0, 0);

        this.particleCount = options.particleCount ?? 1800;

        this.particles = null;
        this.velocities = [];

        this.clock = 0;

        this.fogSettings = {
            clear: { density: 0.0015, color: 0x9aabb9 },
            fog: { density: 0.018, color: 0x89969f },
            rain: { density: 0.009, color: 0x687b8d },
            dust: { density: 0.012, color: 0xb59b77 }
        };

        this.createParticles();
        this.setWeather("clear");
    }

    createParticles() {
        const positions = new Float32Array(
            this.particleCount * 3
        );

        const geometry = new THREE.BufferGeometry();

        for (let i = 0; i < this.particleCount; i++) {
            positions[i * 3] = (Math.random() - 0.5) * 100;
            positions[i * 3 + 1] = Math.random() * 35;
            positions[i * 3 + 2] = (Math.random() - 0.5) * 100;

            this.velocities.push(
                new THREE.Vector3(
                    (Math.random() - 0.5) * 0.8,
                    -2 - Math.random() * 5,
                    (Math.random() - 0.5) * 0.8
                )
            );
        }

        geometry.setAttribute(
            "position",
            new THREE.BufferAttribute(positions, 3)
        );

        const material = new THREE.PointsMaterial({
            color: 0xbdd4e5,
            size: 0.055,
            transparent: true,
            opacity: 0.65,
            depthWrite: false,
            sizeAttenuation: true
        });

        this.particles = new THREE.Points(
            geometry,
            material
        );

        this.particles.visible = false;
        this.scene.add(this.particles);
    }

    setWeather(type) {
        if (!this.fogSettings[type]) {
            return false;
        }

        this.weather = type;

        const settings = this.fogSettings[type];

        this.scene.fog = new THREE.FogExp2(
            settings.color,
            settings.density
        );

        if (type === "rain") {
            this.particles.visible = true;
            this.particles.material.color.set(0xa9c9e8);
            this.particles.material.size = 0.035;
            this.particles.material.opacity = 0.65;
        } else if (type === "dust") {
            this.particles.visible = true;
            this.particles.material.color.set(0xc5a477);
            this.particles.material.size = 0.09;
            this.particles.material.opacity = 0.35;
        } else {
            this.particles.visible = false;
        }

        return true;
    }

    setWind(x, z) {
        this.wind.set(x, 0, z).normalize();
    }

    update(deltaTime, cameraPosition = null) {
        const dt = Math.min(deltaTime, 0.05);

        this.clock += dt;

        if (!this.particles.visible) {
            return;
        }

        if (cameraPosition) {
            this.particles.position.set(
                cameraPosition.x,
                0,
                cameraPosition.z
            );
        }

        const positions =
            this.particles.geometry.attributes.position.array;

        for (let i = 0; i < this.particleCount; i++) {
            const index = i * 3;
            const velocity = this.velocities[i];

            if (this.weather === "rain") {
                velocity.x = this.wind.x * 2;
                velocity.z = this.wind.z * 2;
                velocity.y = -14;
            } else {
                velocity.x = this.wind.x * 0.7;
                velocity.z = this.wind.z * 0.7;
                velocity.y = -0.4;
            }

            positions[index] += velocity.x * dt;
            positions[index + 1] += velocity.y * dt;
            positions[index + 2] += velocity.z * dt;

            if (positions[index + 1] < 0) {
                positions[index + 1] = 25 + Math.random() * 10;
                positions[index] = (Math.random() - 0.5) * 100;
                positions[index + 2] = (Math.random() - 0.5) * 100;
            }
        }

        this.particles.geometry.attributes.position.needsUpdate = true;
    }

    dispose() {
        if (this.particles) {
            this.scene.remove(this.particles);

            this.particles.geometry.dispose();
            this.particles.material.dispose();

            this.particles = null;
        }

        this.velocities.length = 0;
    }
}
