
import * as THREE from "three";

export class CharacterAnimationController {
    constructor(model, animations = [], options = {}) {
        this.model = model;
        this.mixer = new THREE.AnimationMixer(model);

        this.blendDuration = options.blendDuration ?? 0.2;

        this.actions = new Map();
        this.currentAction = null;
        this.currentState = "idle";

        this.animationNames = {
            idle: ["idle", "standing_idle"],
            walk: ["walk", "walking"],
            run: ["run", "running"],
            sprint: ["sprint", "sprinting"],
            jump: ["jump", "jump_start"],
            fall: ["fall", "falling"],
            land: ["land", "landing"],
            reload: ["reload", "reloading"],
            shoot: ["shoot", "shooting", "fire"],
            hit: ["hit", "damage"],
            death: ["death", "dying"],
            sit: ["sit", "sitting"],
            stand: ["stand", "standing"]
        };

        for (const clip of animations) {
            const action = this.mixer.clipAction(clip);
            this.actions.set(
                clip.name.toLowerCase(),
                action
            );
        }

        this.play("idle");
    }

    findAction(state) {
        const possibleNames =
            this.animationNames[state] || [state];

        for (const name of possibleNames) {
            const action = this.actions.get(
                name.toLowerCase()
            );

            if (action) {
                return action;
            }
        }

        return null;
    }

    play(state, options = {}) {
        const nextAction = this.findAction(state);

        if (!nextAction) {
            return false;
        }

        if (this.currentAction === nextAction) {
            return true;
        }

        const previousAction = this.currentAction;

        nextAction.reset();
        nextAction.enabled = true;
        nextAction.setEffectiveWeight(1);
        nextAction.setEffectiveTimeScale(
            options.timeScale ?? 1
        );

        if (options.once) {
            nextAction.setLoop(
                THREE.LoopOnce,
                1
            );

            nextAction.clampWhenFinished = true;
        } else {
            nextAction.setLoop(
                THREE.LoopRepeat,
                Infinity
            );

            nextAction.clampWhenFinished = false;
        }

        nextAction.play();

        if (previousAction) {
            previousAction.crossFadeTo(
                nextAction,
                options.blendDuration ?? this.blendDuration,
                false
            );
        }

        this.currentAction = nextAction;
        this.currentState = state;

        return true;
    }

    setMovement(speed, grounded = true) {
        if (!grounded) {
            this.play("fall");
            return;
        }

        if (speed <= 0.1) {
            this.play("idle");
        } else if (speed < 3) {
            this.play("walk", {
                timeScale: Math.max(0.5, speed / 2)
            });
        } else if (speed < 6) {
            this.play("run", {
                timeScale: Math.max(0.7, speed / 4)
            });
        } else {
            this.play("sprint", {
                timeScale: Math.max(0.8, speed / 6)
            });
        }
    }

    playAction(state, duration = 1) {
        const action = this.findAction(state);

        if (!action) {
            return false;
        }

        this.play(state, {
            once: true,
            blendDuration: 0.12
        });

        action.setDuration(duration);

        return true;
    }

    update(deltaTime) {
        this.mixer.update(
            Math.min(deltaTime, 0.05)
        );
    }

    stopAll() {
        this.mixer.stopAllAction();
        this.currentAction = null;
    }

    dispose() {
        this.stopAll();
        this.mixer.uncacheRoot(this.model);

        this.actions.clear();
        this.model = null;
    }
}
