
import * as THREE from "three";

const EFFECT_CONFIG = {
  maxParticles: 1800,
  maxTracers: 100,
  maxExplosions: 20,

  muzzleFlashDuration: 0.075,
  tracerDuration: 0.16,
  sparkDuration: 0.45,
  smokeDuration: 2.8,
  explosionDuration: 1.5
};

export class EffectsSystem {
  constructor(scene) {
    this.scene = scene;

    this.clock = new THREE.Clock();

    this.particles = [];
    this.tracers = [];
    this.explosions = [];
    this.muzzleFlashes = [];

    this.sharedMaterials = {
      tracer: new THREE.MeshBasicMaterial({
        color: 0xffe7a3,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending
      }),

      spark: new THREE.MeshBasicMaterial({
        color: 0xffbd55,
        transparent: true,
        blending: THREE.AdditiveBlending
      }),

      smoke: new THREE.MeshStandardMaterial({
        color: 0x777777,
        transparent: true,
        opacity: 0.35,
        roughness: 1,
        depthWrite: false
      })
    };

    this.geometry = {
      sphere: new THREE.SphereGeometry(1, 8, 8),
      smallSphere: new THREE.SphereGeometry(0.045, 6, 6),
      tracer: new THREE.CylinderGeometry(
        0.012,
        0.012,
        1,
        5
      )
    };
  }

  // ----------------------------------
  // UTILITY
  // ----------------------------------

  random(min, max) {
    return min + Math.random() * (max - min);
  }

  randomDirection() {
    return new THREE.Vector3(
      this.random(-1, 1),
      this.random(-1, 1),
      this.random(-1, 1)
    ).normalize();
  }

  addEffect(object) {
    this.scene.add(object);
    return object;
  }

  // ----------------------------------
  // MUZZLE FLASH
  // ----------------------------------

  createMuzzleFlash(position, direction) {
    const group = new THREE.Group();

    group.position.copy(position);

    const forward = direction.clone().normalize();

    group.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 0, 1),
      forward
    );

    const flashMaterial = new THREE.MeshBasicMaterial({
      color: 0xffd36b,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });

    const flashGeometry = new THREE.ConeGeometry(
      0.13,
      0.48,
      8
    );

    flashGeometry.translate(0, 0.24, 0);

    const flash = new THREE.Mesh(
      flashGeometry,
      flashMaterial
    );

    group.add(flash);

    const light = new THREE.PointLight(
      0xffa23a,
      5,
      4,
      2
    );

    group.add(light);

    this.addEffect(group);

    this.muzzleFlashes.push({
      group,
      material: flashMaterial,
      light,
      age: 0,
      duration: EFFECT_CONFIG.muzzleFlashDuration
    });

    return group;
  }

  // ----------------------------------
  // BULLET TRACER
  // ----------------------------------

  createTracer(start, end, color = 0xffe6a6) {
    if (this.tracers.length >= EFFECT_CONFIG.maxTracers) {
      this.removeTracer(this.tracers[0]);
    }

    const startPosition = start.clone();
    const endPosition = end.clone();

    const direction = endPosition
      .clone()
      .sub(startPosition);

    const length = direction.length();

    if (length <= 0.001) return null;

    const material = this.sharedMaterials.tracer.clone();
    material.color.set(color);

    const mesh = new THREE.Mesh(
      this.geometry.tracer,
      material
    );

    mesh.position
      .copy(startPosition)
      .add(endPosition)
      .multiplyScalar(0.5);

    mesh.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      direction.normalize()
    );

    mesh.scale.set(1, length, 1);

    this.addEffect(mesh);

    const tracer = {
      mesh,
      material,
      age: 0,
      duration: EFFECT_CONFIG.tracerDuration
    };

    this.tracers.push(tracer);

    return tracer;
  }

  removeTracer(tracer) {
    if (!tracer) return;

    this.scene.remove(tracer.mesh);
    tracer.mesh.geometry === this.geometry.tracer
      ? null
      : tracer.mesh.geometry.dispose();

    tracer.material.dispose();

    this.tracers = this.tracers.filter(
      item => item !== tracer
    );
  }

  // ----------------------------------
  // IMPACT SPARKS
  // ----------------------------------

  createImpact(position, normal = null, amount = 12) {
    const surfaceNormal = normal
      ? normal.clone().normalize()
      : new THREE.Vector3(0, 1, 0);

    for (let i = 0; i < amount; i++) {
      const material = this.sharedMaterials.spark.clone();

      const mesh = new THREE.Mesh(
        this.geometry.smallSphere,
        material
      );

      mesh.position.copy(position);

      const randomVector = this.randomDirection();

      const direction = randomVector
        .add(surfaceNormal)
        .normalize();

      const speed = this.random(2, 8);

      this.addEffect(mesh);

      this.particles.push({
        mesh,
        material,
        velocity: direction.multiplyScalar(speed),
        gravity: 12,
        age: 0,
        duration: EFFECT_CONFIG.sparkDuration,
        type: "spark"
      });
    }
  }

  // ----------------------------------
  // SMOKE
  // ----------------------------------

  createSmoke(position, amount = 12) {
    for (let i = 0; i < amount; i++) {
      const material = this.sharedMaterials.smoke.clone();

      const mesh = new THREE.Mesh(
        this.geometry.sphere,
        material
      );

      mesh.position.set(
        position.x + this.random(-0.35, 0.35),
        position.y + this.random(-0.15, 0.25),
        position.z + this.random(-0.35, 0.35)
      );

      const size = this.random(0.12, 0.28);

      mesh.scale.setScalar(size);

      this.addEffect(mesh);

      this.particles.push({
        mesh,
        material,
        velocity: new THREE.Vector3(
          this.random(-0.3, 0.3),
          this.random(0.4, 1.4),
          this.random(-0.3, 0.3)
        ),
        gravity: -0.1,
        age: 0,
        duration: EFFECT_CONFIG.smokeDuration,
        type: "smoke"
      });
    }
  }

  // ----------------------------------
  // EXPLOSION
  // ----------------------------------

  createExplosion(position, options = {}) {
    const {
      radius = 8,
      particleCount = 55,
      color = 0xff6b24
    } = options;

    if (this.explosions.length >= EFFECT_CONFIG.maxExplosions) {
      this.removeExplosion(this.explosions[0]);
    }

    const group = new THREE.Group();

    group.position.copy(position);

    const coreMaterial = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.5, 16, 16),
      coreMaterial
    );

    group.add(core);

    const light = new THREE.PointLight(
      color,
      30,
      radius * 2,
      2
    );

    group.add(light);

    const ringMaterial = new THREE.MeshBasicMaterial({
      color: 0xffc078,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending
    });

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.7, 0.08, 8, 32),
      ringMaterial
    );

    ring.rotation.x = Math.PI / 2;

    group.add(ring);

    this.addEffect(group);

    const explosion = {
      group,
      core,
      ring,
      light,
      coreMaterial,
      ringMaterial,
      age: 0,
      duration: EFFECT_CONFIG.explosionDuration,
      radius
    };

    this.explosions.push(explosion);

    for (let i = 0; i < particleCount; i++) {
      const direction = this.randomDirection();

      const material = new THREE.MeshBasicMaterial({
        color: Math.random() > 0.5
          ? 0xffa12b
          : 0xffe2a0,
        transparent: true,
        blending: THREE.AdditiveBlending
      });

      const mesh = new THREE.Mesh(
        this.geometry.smallSphere,
        material
      );

      mesh.position.copy(position);

      const speed = this.random(3, 15);

      this.addEffect(mesh);

      this.particles.push({
        mesh,
        material,
        velocity: direction.multiplyScalar(speed),
        gravity: 5,
        age: 0,
        duration: this.random(0.5, 1.4),
        type: "explosion"
      });
    }

    this.createSmoke(
      position.clone().add(
        new THREE.Vector3(0, 0.5, 0)
      ),
      20
    );

    return explosion;
  }

  removeExplosion(explosion) {
    if (!explosion) return;

    this.scene.remove(explosion.group);

    explosion.core.geometry.dispose();
    explosion.ring.geometry.dispose();

    explosion.coreMaterial.dispose();
    explosion.ringMaterial.dispose();

    this.explosions = this.explosions.filter(
      item => item !== explosion
    );
  }

  // ----------------------------------
  // DUST
  // ----------------------------------

  createDust(position, amount = 8) {
    for (let i = 0; i < amount; i++) {
      const material = new THREE.MeshBasicMaterial({
        color: 0xb9a58a,
        transparent: true,
        opacity: 0.35,
        depthWrite: false
      });

      const mesh = new THREE.Mesh(
        this.geometry.sphere,
        material
      );

      mesh.position.copy(position);

      mesh.scale.setScalar(
        this.random(0.04, 0.12)
      );

      this.addEffect(mesh);

      this.particles.push({
        mesh,
        material,
        velocity: new THREE.Vector3(
          this.random(-1, 1),
          this.random(0.2, 1.5),
          this.random(-1, 1)
        ),
        gravity: 0.3,
        age: 0,
        duration: this.random(0.5, 1.2),
        type: "dust"
      });
    }
  }

  // ----------------------------------
  // PARTICLE UPDATE
  // ----------------------------------

  updateParticles(deltaTime) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const particle = this.particles[i];

      particle.age += deltaTime;

      if (particle.age >= particle.duration) {
        this.removeParticle(particle, i);
        continue;
      }

      particle.velocity.y -=
        particle.gravity * deltaTime;

      particle.mesh.position.addScaledVector(
        particle.velocity,
        deltaTime
      );

      const progress =
        particle.age / particle.duration;

      if (particle.type === "smoke") {
        const scale = 0.15 + progress * 1.5;

        particle.mesh.scale.setScalar(scale);

        particle.material.opacity =
          0.35 * (1 - progress);
      } else {
        particle.material.opacity =
          1 - progress;

        particle.mesh.scale.multiplyScalar(
          1 - deltaTime * 0.8
        );
      }
    }
  }

  removeParticle(particle, index) {
    this.scene.remove(particle.mesh);

    particle.material.dispose();

    this.particles.splice(index, 1);
  }

  // ----------------------------------
  // MUZZLE FLASH UPDATE
  // ----------------------------------

  updateMuzzleFlashes(deltaTime) {
    for (
      let i = this.muzzleFlashes.length - 1;
      i >= 0;
      i--
    ) {
      const flash = this.muzzleFlashes[i];

      flash.age += deltaTime;

      const progress =
        flash.age / flash.duration;

      flash.material.opacity = 1 - progress;

      flash.light.intensity =
        5 * (1 - progress);

      if (progress >= 1) {
        this.scene.remove(flash.group);

        flash.material.dispose();

        this.muzzleFlashes.splice(i, 1);
      }
    }
  }

  // ----------------------------------
  // TRACER UPDATE
  // ----------------------------------

  updateTracers(deltaTime) {
    for (
      let i = this.tracers.length - 1;
      i >= 0;
      i--
    ) {
      const tracer = this.tracers[i];

      tracer.age += deltaTime;

      const progress =
        tracer.age / tracer.duration;

      tracer.material.opacity =
        0.95 * (1 - progress);

      if (progress >= 1) {
        this.removeTracer(tracer);
      }
    }
  }

  // ----------------------------------
  // EXPLOSION UPDATE
  // ----------------------------------

  updateExplosions(deltaTime) {
    for (
      let i = this.explosions.length - 1;
      i >= 0;
      i--
    ) {
      const explosion = this.explosions[i];

      explosion.age += deltaTime;

      const progress =
        explosion.age / explosion.duration;

      const scale =
        0.5 + progress * explosion.radius;

      explosion.core.scale.setScalar(scale);

      explosion.ring.scale.setScalar(
        0.5 + progress * 2
      );

      explosion.light.intensity =
        30 * Math.max(0, 1 - progress);

      explosion.coreMaterial.opacity =
        0.95 * (1 - progress);

      explosion.ringMaterial.opacity =
        0.8 * (1 - progress);

      if (progress >= 1) {
        this.removeExplosion(explosion);
      }
    }
  }

  // ----------------------------------
  // MAIN UPDATE
  // ----------------------------------

  update(deltaTime = this.clock.getDelta()) {
    if (!Number.isFinite(deltaTime)) return;

    deltaTime = Math.min(deltaTime, 0.05);

    this.updateParticles(deltaTime);
    this.updateMuzzleFlashes(deltaTime);
    this.updateTracers(deltaTime);
    this.updateExplosions(deltaTime);
  }

  // ----------------------------------
  // CLEANUP
  // ----------------------------------

  clear() {
    for (const particle of [...this.particles]) {
      this.scene.remove(particle.mesh);
      particle.material.dispose();
    }

    for (const tracer of [...this.tracers]) {
      this.removeTracer(tracer);
    }

    for (const flash of this.muzzleFlashes) {
      this.scene.remove(flash.group);
      flash.material.dispose();
    }

    for (const explosion of [...this.explosions]) {
      this.removeExplosion(explosion);
    }

    this.particles.length = 0;
    this.tracers.length = 0;
    this.muzzleFlashes.length = 0;
    this.explosions.length = 0;
  }

  dispose() {
    this.clear();

    this.geometry.sphere.dispose();
    this.geometry.smallSphere.dispose();
    this.geometry.tracer.dispose();

    this.sharedMaterials.tracer.dispose();
    this.sharedMaterials.spark.dispose();
    this.sharedMaterials.smoke.dispose();
  }
}

export default EffectsSystem;
