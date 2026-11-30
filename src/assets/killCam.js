
import * as THREE from "three";

export class KillCam {
    constructor(options = {}) {
        this.recordInterval = options.recordInterval ?? 0.05;
        this.maxDuration = options.maxDuration ?? 8;

        this.maxFrames = Math.ceil(
            this.maxDuration / this.recordInterval
        );

        this.frames = [];

        this.recordTimer = 0;
        this.playbackIndex = 0;
        this.playbackTimer = 0;

        this.playing = false;
        this.playbackSpeed = options.playbackSpeed ?? 1;

        this.position = new THREE.Vector3();
        this.cameraPosition = new THREE.Vector3();
        this.rotation = new THREE.Quaternion();
    }

    record(player, camera) {
        if (!player || !camera || this.playing) return;

        this.recordTimer += this.recordInterval;

        const frame = {
            time: performance.now(),

            playerPosition: player.position.clone(),

            playerRotation: player.quaternion.clone(),

            cameraPosition: camera.position.clone(),

            cameraRotation: camera.quaternion.clone(),

            cameraFov: camera.fov
        };

        this.frames.push(frame);

        while (this.frames.length > this.maxFrames) {
            this.frames.shift();
        }
    }

    updateRecording(deltaTime, player, camera) {
        if (this.playing) return;

        this.recordTimer += deltaTime;

        if (this.recordTimer < this.recordInterval) {
            return;
        }

        this.recordTimer = 0;

        this.record(player, camera);
    }

    startPlayback(camera, options = {}) {
        if (!camera || this.frames.length < 2) {
            return false;
        }

        this.playing = true;
        this.playbackIndex = 0;
        this.playbackTimer = 0;

        this.playbackSpeed = options.speed ??
            this.playbackSpeed;

        this.playbackCamera = camera;

        this.playbackCamera.fov =
            this.frames[0].cameraFov;

        this.playbackCamera.updateProjectionMatrix();

        return true;
    }

    updatePlayback(deltaTime) {
        if (!this.playing || !this.playbackCamera) {
            return false;
        }

        this.playbackTimer +=
            deltaTime * this.playbackSpeed;

        const frames = this.frames;

        const index = Math.floor(
            this.playbackTimer / this.recordInterval
        );

        if (index >= frames.length - 1) {
            this.stopPlayback();
            return false;
        }

        this.playbackIndex = index;

        const alpha = (
            this.playbackTimer % this.recordInterval
        ) / this.recordInterval;

        const current = frames[index];
        const next = frames[index + 1];

        this.playbackCamera.position.lerpVectors(
            current.cameraPosition,
            next.cameraPosition,
            alpha
        );

        this.playbackCamera.quaternion.slerpQuaternions(
            current.cameraRotation,
            next.cameraRotation,
            alpha
        );

        this.playbackCamera.fov = THREE.MathUtils.lerp(
            current.cameraFov,
            next.cameraFov,
            alpha
        );

        this.playbackCamera.updateProjectionMatrix();

        return true;
    }

    stopPlayback() {
        this.playing = false;
        this.playbackCamera = null;
        this.playbackIndex = 0;
        this.playbackTimer = 0;
    }

    clear() {
        this.stopPlayback();
        this.frames.length = 0;
        this.recordTimer = 0;
    }

    dispose() {
        this.clear();
    }
}
