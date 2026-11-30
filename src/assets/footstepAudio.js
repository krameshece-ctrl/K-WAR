
export class FootstepAudio {
    constructor(audioSystem) {
        this.audio = audioSystem;

        this.footstepTimer = 0;
        this.lastFoot = "left";

        this.surface = "concrete";

        this.intervals = {
            walking: 0.48,
            sprinting: 0.29
        };

        this.surfaceSounds = {
            concrete: "footsteps",
            metal: "metalFootsteps",
            grass: "grassFootsteps",
            dirt: "dirtFootsteps",
            wood: "woodFootsteps"
        };
    }

    setSurface(surface) {
        if (this.surfaceSounds[surface]) {
            this.surface = surface;
        }
    }

    update(deltaTime, movement = {}) {
        const dt = Math.min(deltaTime, 0.05);

        const moving = Boolean(movement.moving);
        const sprinting = Boolean(movement.sprinting);
        const grounded = movement.grounded !== false;

        if (!moving || !grounded) {
            this.footstepTimer = 0;
            return;
        }

        this.footstepTimer += dt;

        const interval = sprinting
            ? this.intervals.sprinting
            : this.intervals.walking;

        if (this.footstepTimer >= interval) {
            this.footstepTimer = 0;
            this.playFootstep();
        }
    }

    playFootstep() {
        const soundName = this.surfaceSounds[this.surface];

        if (!soundName || !this.audio) return;

        if (typeof this.audio.play === "function") {
            this.audio.play(soundName);
        } else if (typeof this.audio.playSound === "function") {
            this.audio.playSound(soundName);
        }

        this.lastFoot = this.lastFoot === "left"
            ? "right"
            : "left";
    }

    playJump() {
        this.playNamedSound("jump");
    }

    playLanding() {
        this.playNamedSound("landing");
    }

    playNamedSound(name) {
        if (!this.audio) return;

        if (typeof this.audio.play === "function") {
            this.audio.play(name);
        } else if (typeof this.audio.playSound === "function") {
            this.audio.playSound(name);
        }
    }

    reset() {
        this.footstepTimer = 0;
        this.lastFoot = "left";
    }

    dispose() {
        this.reset();
        this.audio = null;
    }
}
