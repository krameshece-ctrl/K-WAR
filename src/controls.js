
export class ControlsSystem {
  constructor({
    onFire = null,
    onFireStart = null,
    onFireStop = null,
    onReload = null,
    onJump = null,
    onAim = null,
    onSprint = null,
    onLook = null,
    onMove = null,
    onInteract = null
  } = {}) {
    this.callbacks = {
      onFire,
      onFireStart,
      onFireStop,
      onReload,
      onJump,
      onAim,
      onSprint,
      onLook,
      onMove,
      onInteract
    };

    this.keys = new Set();

    this.moveInput = {
      x: 0,
      y: 0
    };

    this.mouseSensitivity = 0.002;
    this.touchSensitivity = 0.006;

    this.isFiring = false;
    this.isAiming = false;
    this.isSprinting = false;

    this.isMobile = (
      "ontouchstart" in window ||
      navigator.maxTouchPoints > 0
    );

    this.joystickPointer = null;
    this.lookPointer = null;

    this.joystickOrigin = {
      x: 0,
      y: 0
    };

    this.lookOrigin = {
      x: 0,
      y: 0
    };

    this.joystickRadius = 65;

    this.disposed = false;

    this.elements = {
      fire: this.findElement([
        "fireBtn",
        "mobileFire",
        "fireButton"
      ]),

      jump: this.findElement([
        "jumpBtn",
        "mobileJump",
        "jumpButton"
      ]),

      reload: this.findElement([
        "reloadBtn",
        "mobileReload",
        "reloadButton"
      ]),

      moveStick: this.findElement([
        "moveStick",
        "joystick",
        "movementJoystick"
      ]),

      moveStickKnob: this.findElement([
        "moveStickKnob",
        "joystickKnob"
      ]),

      mobileControls: this.findElement([
        "mobileControls"
      ]),

      game: document.getElementById("game")
    };

    this.bound = {
      keyDown: event => this.handleKeyDown(event),
      keyUp: event => this.handleKeyUp(event),
      blur: () => this.releaseAll(),
      mouseDown: event => this.handleMouseDown(event),
      mouseUp: event => this.handleMouseUp(event),
      mouseMove: event => this.handleMouseMove(event),
      contextMenu: event => event.preventDefault(),
      pointerLock: () => this.handlePointerLockChange()
    };

    this.installKeyboard();
    this.installMouse();
    this.installMobile();

    this.updateMovement();
  }

  // ------------------------------------
  // ELEMENT LOOKUP
  // ------------------------------------

  findElement(ids) {
    for (const id of ids) {
      const element = document.getElementById(id);

      if (element) return element;
    }

    return null;
  }

  // ------------------------------------
  // KEYBOARD
  // ------------------------------------

  installKeyboard() {
    window.addEventListener(
      "keydown",
      this.bound.keyDown
    );

    window.addEventListener(
      "keyup",
      this.bound.keyUp
    );

    window.addEventListener(
      "blur",
      this.bound.blur
    );
  }

  handleKeyDown(event) {
    if (this.disposed) return;

    const key = event.key.toLowerCase();

    if (
      ["w", "a", "s", "d", "arrowup", "arrowdown",
       "arrowleft", "arrowright", " "]
        .includes(key)
    ) {
      event.preventDefault();
    }

    if (this.isTyping()) return;

    const alreadyPressed = this.keys.has(key);

    this.keys.add(key);

    if (alreadyPressed) return;

    switch (key) {
      case "r":
        this.callbacks.onReload?.();
        break;

      case " ":
        this.callbacks.onJump?.();
        break;

      case "shift":
        this.isSprinting = true;
        this.callbacks.onSprint?.(true);
        break;

      case "e":
        this.callbacks.onInteract?.();
        break;
    }

    this.updateMovement();
  }

  handleKeyUp(event) {
    const key = event.key.toLowerCase();

    this.keys.delete(key);

    if (key === "shift") {
      this.isSprinting = false;
      this.callbacks.onSprint?.(false);
    }

    this.updateMovement();
  }

  isTyping() {
    const element = document.activeElement;

    if (!element) return false;

    return (
      element.tagName === "INPUT" ||
      element.tagName === "TEXTAREA" ||
      element.isContentEditable
    );
  }

  // ------------------------------------
  // MOVEMENT INPUT
  // ------------------------------------

  updateMovement() {
    let x = 0;
    let y = 0;

    if (
      this.keys.has("a") ||
      this.keys.has("arrowleft")
    ) {
      x -= 1;
    }

    if (
      this.keys.has("d") ||
      this.keys.has("arrowright")
    ) {
      x += 1;
    }

    if (
      this.keys.has("w") ||
      this.keys.has("arrowup")
    ) {
      y += 1;
    }

    if (
      this.keys.has("s") ||
      this.keys.has("arrowdown")
    ) {
      y -= 1;
    }

    x += this.touchMoveX || 0;
    y += this.touchMoveY || 0;

    const length = Math.hypot(x, y);

    if (length > 1) {
      x /= length;
      y /= length;
    }

    this.moveInput.x = x;
    this.moveInput.y = y;

    this.callbacks.onMove?.({
      x,
      y
    });
  }

  getMovementInput() {
    return {
      x: this.moveInput.x,
      y: this.moveInput.y
    };
  }

  // ------------------------------------
  // MOUSE
  // ------------------------------------

  installMouse() {
    window.addEventListener(
      "mousedown",
      this.bound.mouseDown
    );

    window.addEventListener(
      "mouseup",
      this.bound.mouseUp
    );

    document.addEventListener(
      "mousemove",
      this.bound.mouseMove
    );

    window.addEventListener(
      "contextmenu",
      this.bound.contextMenu
    );

    document.addEventListener(
      "pointerlockchange",
      this.bound.pointerLock
    );
  }

  handleMouseDown(event) {
    if (this.disposed || this.isTyping()) return;

    if (event.button === 0) {
      this.startFiring();
    }

    if (event.button === 2) {
      this.setAiming(true);
    }
  }

  handleMouseUp(event) {
    if (event.button === 0) {
      this.stopFiring();
    }

    if (event.button === 2) {
      this.setAiming(false);
    }
  }

  handleMouseMove(event) {
    if (this.disposed) return;

    if (document.pointerLockElement) {
      this.callbacks.onLook?.(
        event.movementX * this.mouseSensitivity,
        event.movementY * this.mouseSensitivity
      );
    }
  }

  handlePointerLockChange() {
    // Camera movement is handled by mouse movement
    // only while pointer lock is active.
  }

  requestPointerLock(element = this.elements.game) {
    if (
      element &&
      element.requestPointerLock
    ) {
      element.requestPointerLock();
    }
  }

  exitPointerLock() {
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }
  }

  // ------------------------------------
  // FIRE
  // ------------------------------------

  startFiring() {
    if (this.isFiring) return;

    this.isFiring = true;

    this.callbacks.onFireStart?.();

    this.callbacks.onFire?.();
  }

  stopFiring() {
    if (!this.isFiring) return;

    this.isFiring = false;

    this.callbacks.onFireStop?.();
  }

  // ------------------------------------
  // AIM
  // ------------------------------------

  setAiming(value) {
    this.isAiming = Boolean(value);

    this.callbacks.onAim?.(
      this.isAiming
    );
  }

  // ------------------------------------
  // RELOAD AND JUMP
  // ------------------------------------

  reload() {
    this.callbacks.onReload?.();
  }

  jump() {
    this.callbacks.onJump?.();
  }

  // ------------------------------------
  // MOBILE BUTTONS
  // ------------------------------------

  installMobile() {
    this.touchMoveX = 0;
    this.touchMoveY = 0;

    this.bindHoldButton(
      this.elements.fire,
      () => this.startFiring(),
      () => this.stopFiring()
    );

    this.bindTapButton(
      this.elements.jump,
      () => this.jump()
    );

    this.bindTapButton(
      this.elements.reload,
      () => this.reload()
    );

    this.installJoystick();
    this.installTouchLook();
  }

  bindHoldButton(element, onStart, onEnd) {
    if (!element) return;

    const start = event => {
      event.preventDefault();
      onStart();
    };

    const end = event => {
      event.preventDefault();
      onEnd();
    };

    element.addEventListener(
      "pointerdown",
      start
    );

    element.addEventListener(
      "pointerup",
      end
    );

    element.addEventListener(
      "pointercancel",
      end
    );

    element.addEventListener(
      "lostpointercapture",
      end
    );

    this.registerCleanup(() => {
      element.removeEventListener("pointerdown", start);
      element.removeEventListener("pointerup", end);
      element.removeEventListener("pointercancel", end);
      element.removeEventListener("lostpointercapture", end);
    });
  }

  bindTapButton(element, callback) {
    if (!element) return;

    const handler = event => {
      event.preventDefault();
      callback();
    };

    element.addEventListener(
      "pointerdown",
      handler
    );

    this.registerCleanup(() => {
      element.removeEventListener(
        "pointerdown",
        handler
      );
    });
  }

  // ------------------------------------
  // MOBILE JOYSTICK
  // ------------------------------------

  installJoystick() {
    const stick = this.elements.moveStick;

    if (!stick) return;

    const onStart = event => {
      if (this.joystickPointer !== null) return;

      event.preventDefault();

      this.joystickPointer = event.pointerId;

      const rect = stick.getBoundingClientRect();

      this.joystickOrigin.x =
        rect.left + rect.width / 2;

      this.joystickOrigin.y =
        rect.top + rect.height / 2;

      stick.setPointerCapture?.(event.pointerId);

      this.updateJoystick(event);
    };

    const onMove = event => {
      if (event.pointerId !== this.joystickPointer) {
        return;
      }

      event.preventDefault();

      this.updateJoystick(event);
    };

    const onEnd = event => {
      if (event.pointerId !== this.joystickPointer) {
        return;
      }

      this.joystickPointer = null;

      this.touchMoveX = 0;
      this.touchMoveY = 0;

      this.updateJoystickKnob(0, 0);
      this.updateMovement();
    };

    stick.addEventListener("pointerdown", onStart);
    stick.addEventListener("pointermove", onMove);
    stick.addEventListener("pointerup", onEnd);
    stick.addEventListener("pointercancel", onEnd);

    this.registerCleanup(() => {
      stick.removeEventListener("pointerdown", onStart);
      stick.removeEventListener("pointermove", onMove);
      stick.removeEventListener("pointerup", onEnd);
      stick.removeEventListener("pointercancel", onEnd);
    });
  }

  updateJoystick(event) {
    let dx =
      event.clientX - this.joystickOrigin.x;

    let dy =
      event.clientY - this.joystickOrigin.y;

    const distance = Math.hypot(dx, dy);

    if (distance > this.joystickRadius) {
      dx = dx / distance * this.joystickRadius;
      dy = dy / distance * this.joystickRadius;
    }

    this.touchMoveX =
      dx / this.joystickRadius;

    this.touchMoveY =
      -dy / this.joystickRadius;

    this.updateJoystickKnob(dx, dy);
    this.updateMovement();
  }

  updateJoystickKnob(x, y) {
    const knob = this.elements.moveStickKnob;

    if (!knob) return;

    knob.style.transform =
      `translate(${x}px, ${y}px)`;
  }

  // ------------------------------------
  // MOBILE CAMERA LOOK
  // ------------------------------------

  installTouchLook() {
    const game = this.elements.game;

    if (!game) return;

    const onStart = event => {
      if (!event.isPrimary && event.pointerType === "mouse") {
        return;
      }

      const rect = game.getBoundingClientRect();

      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;

      // Right-hand side is reserved for camera movement.
      if (x < rect.width * 0.48) return;

      if (
        event.target.closest(
          "button, input, select, #shopPanel"
        )
      ) {
        return;
      }

      if (this.lookPointer !== null) return;

      this.lookPointer = event.pointerId;

      this.lookOrigin.x = event.clientX;
      this.lookOrigin.y = event.clientY;

      game.setPointerCapture?.(event.pointerId);
    };

    const onMove = event => {
      if (event.pointerId !== this.lookPointer) {
        return;
      }

      event.preventDefault();

      const dx = event.clientX - this.lookOrigin.x;
      const dy = event.clientY - this.lookOrigin.y;

      this.callbacks.onLook?.(
        dx * this.touchSensitivity,
        dy * this.touchSensitivity
      );

      this.lookOrigin.x = event.clientX;
      this.lookOrigin.y = event.clientY;
    };

    const onEnd = event => {
      if (event.pointerId === this.lookPointer) {
        this.lookPointer = null;
      }
    };

    game.addEventListener(
      "pointerdown",
      onStart
    );

    game.addEventListener(
      "pointermove",
      onMove
    );

    game.addEventListener(
      "pointerup",
      onEnd
    );

    game.addEventListener(
      "pointercancel",
      onEnd
    );

    this.registerCleanup(() => {
      game.removeEventListener("pointerdown", onStart);
      game.removeEventListener("pointermove", onMove);
      game.removeEventListener("pointerup", onEnd);
      game.removeEventListener("pointercancel", onEnd);
    });
  }

  // ------------------------------------
  // INPUT STATE
  // ------------------------------------

  getState() {
    return {
      moving: (
        Math.abs(this.moveInput.x) > 0.01 ||
        Math.abs(this.moveInput.y) > 0.01
      ),

      moveX: this.moveInput.x,
      moveY: this.moveInput.y,

      firing: this.isFiring,
      aiming: this.isAiming,
      sprinting: this.isSprinting
    };
  }

  // ------------------------------------
  // CLEANUP MANAGEMENT
  // ------------------------------------

  registerCleanup(callback) {
    if (!this.cleanups) {
      this.cleanups = [];
    }

    this.cleanups.push(callback);
  }

  releaseAll() {
    this.stopFiring();
    this.setAiming(false);

    this.keys.clear();

    this.isSprinting = false;

    this.touchMoveX = 0;
    this.touchMoveY = 0;

    this.joystickPointer = null;
    this.lookPointer = null;

    this.callbacks.onSprint?.(false);

    this.updateMovement();
  }

  // ------------------------------------
  // DISPOSE
  // ------------------------------------

  dispose() {
    if (this.disposed) return;

    this.releaseAll();

    this.disposed = true;

    window.removeEventListener(
      "keydown",
      this.bound.keyDown
    );

    window.removeEventListener(
      "keyup",
      this.bound.keyUp
    );

    window.removeEventListener(
      "blur",
      this.bound.blur
    );

    window.removeEventListener(
      "mousedown",
      this.bound.mouseDown
    );

    window.removeEventListener(
      "mouseup",
      this.bound.mouseUp
    );

    document.removeEventListener(
      "mousemove",
      this.bound.mouseMove
    );

    window.removeEventListener(
      "contextmenu",
      this.bound.contextMenu
    );

    document.removeEventListener(
      "pointerlockchange",
      this.bound.pointerLock
    );

    for (const cleanup of this.cleanups || []) {
      cleanup();
    }

    this.cleanups = [];
  }
}

export default ControlsSystem;
