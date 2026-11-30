
import * as THREE from "three";
import { GAME_CONFIG } from "./config.js";

export class ThirdPersonCamera {
  constructor({
    camera,
    player,
    domElement,
    collisionTest = null
  }) {
    this.camera = camera;
    this.player = player;
    this.domElement = domElement;

    this.collisionTest = collisionTest;

    const settings = GAME_CONFIG.camera;

    this.distance = settings.followDistance;
    this.height = settings.followHeight;

    this.targetDistance = this.distance;
    this.targetHeight = this.height;

    this.minDistance = 2.5;
    this.maxDistance = 9;

    this.minPitch = -0.35;
    this.maxPitch = 0.85;

    this.yaw = 0;
    this.pitch = 0.15;

    this.sensitivity = 0.003;
    this.mobileSensitivity = 0.006;

    this.followSmoothness = 10;
    this.rotationSmoothness = 12;

    this.isAiming = false;
    this.isDragging = false;

    this.currentPosition = new THREE.Vector3();
    this.targetPosition = new THREE.Vector3();
    this.lookTarget = new THREE.Vector3();

    this.direction = new THREE.Vector3();
    this.offset = new THREE.Vector3();

    this.raycaster = new THREE.Raycaster();

    this.cameraCollisionDistance = this.distance;

    this.setupControls();
    this.initializePosition();
  }

  // ------------------------------------
  // PLAYER POSITION
  // ------------------------------------

  getPlayerPosition() {
    return (
      this.player.group ||
      this.player.model ||
      this.player.object ||
      this.player
    ).position;
  }

  initializePosition() {
    const position = this.getPlayerPosition();

    this.yaw = 0;
    this.pitch = 0.15;

    this.currentPosition.set(
      position.x,
      position.y + this.height,
      position.z + this.distance
    );

    this.camera.position.copy(this.currentPosition);

    this.lookTarget.set(
      position.x,
      position.y + 1.5,
      position.z
    );

    this.camera.lookAt(this.lookTarget);
  }

  // ------------------------------------
  // MOUSE CONTROLS
  // ------------------------------------

  setupControls() {
    this.onMouseMove = (event) => {
      if (!this.isDragging) return;

      this.rotate(
        event.movementX,
        event.movementY,
        this.sensitivity
      );
    };

    this.onMouseDown = (event) => {
      if (event.button !== 2) return;

      this.isDragging = true;

      if (
        this.domElement &&
        this.domElement.requestPointerLock
      ) {
        this.domElement.requestPointerLock();
      }
    };

    this.onMouseUp = () => {
      this.isDragging = false;
    };

    this.onContextMenu = (event) => {
      event.preventDefault();
    };

    this.onPointerLockChange = () => {
      this.isDragging =
        document.pointerLockElement === this.domElement;
    };

    window.addEventListener("mousemove", this.onMouseMove);
    window.addEventListener("mouseup", this.onMouseUp);

    document.addEventListener(
      "pointerlockchange",
      this.onPointerLockChange
    );

    if (this.domElement) {
      this.domElement.addEventListener(
        "mousedown",
        this.onMouseDown
      );

      this.domElement.addEventListener(
        "contextmenu",
        this.onContextMenu
      );
    }

    this.setupMobileCamera();
    this.setupZoom();
  }

  // ------------------------------------
  // MOBILE CAMERA ROTATION
  // ------------------------------------

  setupMobileCamera() {
    this.touchPointer = null;
    this.lastTouchX = 0;
    this.lastTouchY = 0;

    this.onTouchStart = (event) => {
      if (event.pointerType !== "touch") return;

      // Reserve the left side of the screen for movement.
      if (event.clientX < window.innerWidth * 0.4) return;

      this.touchPointer = event.pointerId;
      this.lastTouchX = event.clientX;
      this.lastTouchY = event.clientY;
    };

    this.onTouchMove = (event) => {
      if (event.pointerId !== this.touchPointer) return;

      const deltaX = event.clientX - this.lastTouchX;
      const deltaY = event.clientY - this.lastTouchY;

      this.rotate(
        deltaX,
        deltaY,
        this.mobileSensitivity
      );

      this.lastTouchX = event.clientX;
      this.lastTouchY = event.clientY;
    };

    this.onTouchEnd = (event) => {
      if (event.pointerId === this.touchPointer) {
        this.touchPointer = null;
      }
    };

    if (this.domElement) {
      this.domElement.addEventListener(
        "pointerdown",
        this.onTouchStart
      );

      this.domElement.addEventListener(
        "pointermove",
        this.onTouchMove
      );

      this.domElement.addEventListener(
        "pointerup",
        this.onTouchEnd
      );

      this.domElement.addEventListener(
        "pointercancel",
        this.onTouchEnd
      );
    }
  }

  // ------------------------------------
  // CAMERA ROTATION
  // ------------------------------------

  rotate(deltaX, deltaY, sensitivity) {
    this.yaw -= deltaX * sensitivity;
    this.pitch -= deltaY * sensitivity;

    this.pitch = THREE.MathUtils.clamp(
      this.pitch,
      this.minPitch,
      this.maxPitch
    );
  }

  setSensitivity(value) {
    this.sensitivity = value;
  }

  // ------------------------------------
  // ZOOM
  // ------------------------------------

  setupZoom() {
    this.onWheel = (event) => {
      this.targetDistance += event.deltaY * 0.005;

      this.targetDistance = THREE.MathUtils.clamp(
        this.targetDistance,
        this.minDistance,
        this.maxDistance
      );
    };

    if (this.domElement) {
      this.domElement.addEventListener(
        "wheel",
        this.onWheel,
        { passive: true }
      );
    }
  }

  setZoom(distance) {
    this.targetDistance = THREE.MathUtils.clamp(
      distance,
      this.minDistance,
      this.maxDistance
    );
  }

  setAiming(value) {
    this.isAiming = Boolean(value);

    this.targetDistance = this.isAiming
      ? 3.2
      : GAME_CONFIG.camera.followDistance;

    this.targetHeight = this.isAiming
      ? 2.0
      : GAME_CONFIG.camera.followHeight;
  }

  // ------------------------------------
  // CAMERA COLLISION
  // ------------------------------------

  setCollisionTest(callback) {
    this.collisionTest = callback;
  }

  getSafeCameraPosition(origin, desiredPosition) {
    if (!this.collisionTest) {
      return desiredPosition;
    }

    const result = this.collisionTest(
      origin,
      desiredPosition
    );

    // Expected result:
    // A Vector3 containing the corrected camera position.
    if (result && result.isVector3) {
      return result;
    }

    // A false result means the requested position is blocked.
    if (result === false) {
      return origin.clone().lerp(
        desiredPosition,
        0.35
      );
    }

    return desiredPosition;
  }

  // ------------------------------------
  // CALCULATE CAMERA POSITION
  // ------------------------------------

  calculateCameraPosition(playerPosition) {
    const horizontalDistance =
      Math.cos(this.pitch) * this.distance;

    const verticalDistance =
      Math.sin(this.pitch) * this.distance;

    this.offset.set(
      Math.sin(this.yaw) * horizontalDistance,
      this.height + verticalDistance,
      Math.cos(this.yaw) * horizontalDistance
    );

    this.targetPosition
      .copy(playerPosition)
      .add(this.offset);

    return this.targetPosition;
  }

  // ------------------------------------
  // UPDATE
  // ------------------------------------

  update(deltaTime) {
    if (!this.player || !this.camera) return;

    const dt = Math.min(deltaTime, 0.05);

    const playerPosition = this.getPlayerPosition();

    this.distance = THREE.MathUtils.lerp(
      this.distance,
      this.targetDistance,
      1 - Math.exp(-this.followSmoothness * dt)
    );

    this.height = THREE.MathUtils.lerp(
      this.height,
      this.targetHeight,
      1 - Math.exp(-this.followSmoothness * dt)
    );

    this.lookTarget.set(
      playerPosition.x,
      playerPosition.y + (this.isAiming ? 1.55 : 1.45),
      playerPosition.z
    );

    const desiredPosition =
      this.calculateCameraPosition(playerPosition);

    const safePosition = this.getSafeCameraPosition(
      this.lookTarget,
      desiredPosition
    );

    this.currentPosition.lerp(
      safePosition,
      1 - Math.exp(-this.followSmoothness * dt)
    );

    this.camera.position.copy(this.currentPosition);

    this.camera.lookAt(this.lookTarget);
  }

  // ------------------------------------
  // CLEANUP
  // ------------------------------------

  dispose() {
    window.removeEventListener("mousemove", this.onMouseMove);
    window.removeEventListener("mouseup", this.onMouseUp);

    document.removeEventListener(
      "pointerlockchange",
      this.onPointerLockChange
    );

    if (this.domElement) {
      this.domElement.removeEventListener(
        "mousedown",
        this.onMouseDown
      );

      this.domElement.removeEventListener(
        "contextmenu",
        this.onContextMenu
      );

      this.domElement.removeEventListener(
        "pointerdown",
        this.onTouchStart
      );

      this.domElement.removeEventListener(
        "pointermove",
        this.onTouchMove
      );

      this.domElement.removeEventListener(
        "pointerup",
        this.onTouchEnd
      );

      this.domElement.removeEventListener(
        "pointercancel",
        this.onTouchEnd
      );

      this.domElement.removeEventListener(
        "wheel",
        this.onWheel
      );
    }

    if (document.pointerLockElement === this.domElement) {
      document.exitPointerLock();
    }
  }
}

export default ThirdPersonCamera;
