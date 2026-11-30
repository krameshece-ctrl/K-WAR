
import * as THREE from "three";
import { GAME_CONFIG } from "./config.js";

export class PlayerController {
  constructor({
    player,
    camera,
    domElement,
    characterManager = null,
    collisionTest = null
  }) {
    this.player = player;
    this.camera = camera;
    this.domElement = domElement;
    this.characterManager = characterManager;
    this.collisionTest = collisionTest;

    this.root =
      player.group ||
      player.model ||
      player.object ||
      player;

    this.velocity = new THREE.Vector3();
    this.direction = new THREE.Vector3();
    this.cameraForward = new THREE.Vector3();
    this.cameraRight = new THREE.Vector3();

    this.moveInput = new THREE.Vector2();

    this.isMoving = false;
    this.isSprinting = false;
    this.isJumping = false;
    this.isGrounded = true;

    this.gravity = 22;
    this.jumpForce = GAME_CONFIG.player.jumpForce;
    this.walkSpeed = GAME_CONFIG.player.walkSpeed;
    this.sprintSpeed = GAME_CONFIG.player.sprintSpeed;

    this.groundY = this.root.position.y;
    this.rotationSmoothness = 12;
    this.movementSmoothness = 12;

    this.keys = {};
    this.joystickPointer = null;

    this.cameraDirection = new THREE.Vector3();
    this.targetRotation = new THREE.Quaternion();

    this.setupKeyboard();
    this.setupMobileControls();
  }

  // ------------------------------------
  // KEYBOARD INPUT
  // ------------------------------------

  setupKeyboard() {
    this.onKeyDown = (event) => {
      this.keys[event.code] = true;

      if (
        event.code === "Space" &&
        !event.repeat
      ) {
        event.preventDefault();
        this.jump();
      }
    };

    this.onKeyUp = (event) => {
      this.keys[event.code] = false;
    };

    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("blur", () => {
      this.keys = {};
      this.moveInput.set(0, 0);
    });
  }

  // ------------------------------------
  // MOBILE JOYSTICK
  // ------------------------------------

  setupMobileControls() {
    this.stick = document.getElementById("moveStick");
    this.jumpButton = document.getElementById("jumpBtn");

    if (this.stick) {
      this.stick.addEventListener(
        "pointerdown",
        (event) => {
          this.joystickPointer = event.pointerId;
          this.stick.setPointerCapture(event.pointerId);
          this.updateJoystick(event);
        }
      );

      this.stick.addEventListener(
        "pointermove",
        (event) => {
          if (event.pointerId === this.joystickPointer) {
            this.updateJoystick(event);
          }
        }
      );

      const releaseJoystick = (event) => {
        if (event.pointerId !== this.joystickPointer) return;

        this.joystickPointer = null;
        this.moveInput.set(0, 0);
        this.stick.style.setProperty("--stick-x", "0px");
        this.stick.style.setProperty("--stick-y", "0px");
      };

      this.stick.addEventListener("pointerup", releaseJoystick);
      this.stick.addEventListener("pointercancel", releaseJoystick);
    }

    if (this.jumpButton) {
      this.jumpButton.addEventListener(
        "pointerdown",
        (event) => {
          event.preventDefault();
          this.jump();
        }
      );
    }
  }

  updateJoystick(event) {
    const rect = this.stick.getBoundingClientRect();

    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const maxDistance = rect.width * 0.35;

    let x = event.clientX - centerX;
    let y = event.clientY - centerY;

    const distance = Math.sqrt(x * x + y * y);

    if (distance > maxDistance) {
      x = (x / distance) * maxDistance;
      y = (y / distance) * maxDistance;
    }

    this.moveInput.set(
      x / maxDistance,
      -y / maxDistance
    );

    this.stick.style.setProperty("--stick-x", `${x}px`);
    this.stick.style.setProperty("--stick-y", `${y}px`);
  }

  // ------------------------------------
  // EXTERNAL MOVEMENT INPUT
  // ------------------------------------

  setMovementInput(x, y) {
    this.moveInput.set(
      THREE.MathUtils.clamp(x, -1, 1),
      THREE.MathUtils.clamp(y, -1, 1)
    );
  }

  setSprinting(value) {
    this.isSprinting = Boolean(value);
  }

  setCamera(camera) {
    this.camera = camera;
  }

  setCollisionTest(callback) {
    this.collisionTest = callback;
  }

  // ------------------------------------
  // JUMPING
  // ------------------------------------

  jump() {
    if (!this.isGrounded || this.isJumping) return;

    this.velocity.y = this.jumpForce;
    this.isGrounded = false;
    this.isJumping = true;

    this.playAnimation("jump");
  }

  // ------------------------------------
  // READ INPUT
  // ------------------------------------

  readInput() {
    let x = this.moveInput.x;
    let y = this.moveInput.y;

    if (this.keys.KeyA || this.keys.ArrowLeft) x -= 1;
    if (this.keys.KeyD || this.keys.ArrowRight) x += 1;
    if (this.keys.KeyW || this.keys.ArrowUp) y += 1;
    if (this.keys.KeyS || this.keys.ArrowDown) y -= 1;

    const input = new THREE.Vector2(x, y);

    if (input.length() > 1) {
      input.normalize();
    }

    this.moveInput.copy(input);

    this.isSprinting =
      Boolean(this.keys.ShiftLeft || this.keys.ShiftRight);

    return input;
  }

  // ------------------------------------
  // CAMERA-RELATIVE MOVEMENT
  // ------------------------------------

  calculateDirection(input) {
    if (!this.camera) {
      return new THREE.Vector3(input.x, 0, -input.y);
    }

    this.camera.getWorldDirection(this.cameraForward);

    this.cameraForward.y = 0;
    this.cameraForward.normalize();

    this.cameraRight.crossVectors(
      this.cameraForward,
      new THREE.Vector3(0, 1, 0)
    ).normalize();

    const direction = new THREE.Vector3();

    direction.addScaledVector(this.cameraForward, input.y);
    direction.addScaledVector(this.cameraRight, input.x);

    if (direction.lengthSq() > 0) {
      direction.normalize();
    }

    return direction;
  }

  // ------------------------------------
  // COLLISION CHECK
  // ------------------------------------

  canMoveTo(position) {
    if (!this.collisionTest) return true;

    return this.collisionTest(
      position,
      this.player
    ) !== false;
  }

  moveWithCollision(displacement) {
    const current = this.root.position;
    const next = current.clone();

    // Check forward/backward movement.
    next.x += displacement.x;

    if (this.canMoveTo(next)) {
      current.x = next.x;
    }

    // Check sideways movement.
    next.copy(current);
    next.z += displacement.z;

    if (this.canMoveTo(next)) {
      current.z = next.z;
    }
  }

  // ------------------------------------
  // CHARACTER ANIMATION
  // ------------------------------------

  playAnimation(name) {
    if (!this.characterManager || !this.player) return;

    this.characterManager.setMovementState(
      this.player,
      name
    );
  }

  // ------------------------------------
  // MAIN UPDATE
  // ------------------------------------

  update(deltaTime) {
    if (!this.player || !this.root) return;

    const dt = Math.min(deltaTime, 0.05);

    const input = this.readInput();
    const direction = this.calculateDirection(input);

    this.isMoving = input.lengthSq() > 0.01;

    const speed = this.isSprinting
      ? this.sprintSpeed
      : this.walkSpeed;

    const targetVelocityX = direction.x * speed;
    const targetVelocityZ = direction.z * speed;

    const smoothing = 1 - Math.exp(
      -this.movementSmoothness * dt
    );

    this.velocity.x = THREE.MathUtils.lerp(
      this.velocity.x,
      targetVelocityX,
      smoothing
    );

    this.velocity.z = THREE.MathUtils.lerp(
      this.velocity.z,
      targetVelocityZ,
      smoothing
    );

    // Apply gravity.
    if (!this.isGrounded) {
      this.velocity.y -= this.gravity * dt;
    }

    // Apply horizontal movement.
    const displacement = new THREE.Vector3(
      this.velocity.x * dt,
      0,
      this.velocity.z * dt
    );

    this.moveWithCollision(displacement);

    // Apply vertical movement.
    this.root.position.y += this.velocity.y * dt;

    if (this.root.position.y <= this.groundY) {
      this.root.position.y = this.groundY;
      this.velocity.y = 0;
      this.isGrounded = true;
      this.isJumping = false;
    }

    // Rotate character towards movement direction.
    if (this.isMoving) {
      const angle = Math.atan2(
        direction.x,
        direction.z
      );

      this.targetRotation.setFromAxisAngle(
        new THREE.Vector3(0, 1, 0),
        angle
      );

      this.root.quaternion.slerp(
        this.targetRotation,
        1 - Math.exp(this.rotationSmoothness * -dt)
      );
    }

    // Update animation state.
    if (this.isJumping) {
      this.playAnimation("jump");
    } else if (this.isMoving && this.isSprinting) {
      this.playAnimation("run");
    } else if (this.isMoving) {
      this.playAnimation("walk");
    } else {
      this.playAnimation("idle");
    }
  }

  // ------------------------------------
  // CLEANUP
  // ------------------------------------

  dispose() {
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);

    this.keys = {};
    this.moveInput.set(0, 0);
  }
}

export default PlayerController;
