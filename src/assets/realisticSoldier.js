
import * as THREE from "three";

const COLORS = {
    skin: 0xb98265,
    skinDark: 0x704a3b,
    helmet: 0x354735,
    helmetDark: 0x202c24,
    uniform: 0x45533b,
    uniformLight: 0x68734b,
    uniformDark: 0x303b2d,
    vest: 0x353c32,
    pouch: 0x555746,
    boots: 0x252622,
    metal: 0x252a28,
    lens: 0x182b31,
    blue: 0x147bff,
    red: 0xc82b35
};

function material(color, roughness = 0.85, metalness = 0) {
    return new THREE.MeshStandardMaterial({
        color,
        roughness,
        metalness
    });
}

function box(parent, name, position, scale, mat) {
    const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(...scale),
        mat
    );

    mesh.name = name;
    mesh.position.set(...position);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);

    return mesh;
}

function sphere(parent, name, position, scale, mat) {
    const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(1, 24, 16),
        mat
    );

    mesh.name = name;
    mesh.position.set(...position);
    mesh.scale.set(...scale);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);

    return mesh;
}

function capsule(parent, name, position, radius, length, mat) {
    const mesh = new THREE.Mesh(
        new THREE.CapsuleGeometry(radius, length, 8, 16),
        mat
    );

    mesh.name = name;
    mesh.position.set(...position);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);

    return mesh;
}

export class RealisticSoldier {
    constructor(options = {}) {
        this.team = options.team || "blue";
        this.name = options.name || "Soldier";
        this.isPlayer = Boolean(options.isPlayer);

        this.group = new THREE.Group();
        this.group.name = this.name;

        this.bones = {};
        this.materials = {};
        this.movement = "idle";
        this.time = Math.random() * 10;

        this.createMaterials();
        this.createBody();
        this.createHead();
        this.createUniform();
        this.createEquipment();
        this.createTeamMark();

        this.group.userData = {
            isCharacter: true,
            isPlayer: this.isPlayer,
            team: this.team,
            health: this.isPlayer ? 150 : 100,
            maxHealth: this.isPlayer ? 150 : 100,
            isAlive: true,
            name: this.name
        };
    }

    createMaterials() {
        this.materials.skin = material(COLORS.skin);
        this.materials.uniform = material(COLORS.uniform);
        this.materials.uniformLight = material(COLORS.uniformLight);
        this.materials.uniformDark = material(COLORS.uniformDark);
        this.materials.vest = material(COLORS.vest);
        this.materials.pouch = material(COLORS.pouch);
        this.materials.boots = material(COLORS.boots);
        this.materials.helmet = material(COLORS.helmet);
        this.materials.metal = material(COLORS.metal, 0.38, 0.75);
        this.materials.glass = new THREE.MeshPhysicalMaterial({
            color: COLORS.lens,
            roughness: 0.15,
            metalness: 0.35,
            clearcoat: 1
        });
    }

    createBody() {
        const body = new THREE.Group();
        this.group.add(body);

        this.bones.body = body;

        capsule(
            body,
            "Torso",
            [0, 1.34, 0],
            0.29,
            0.65,
            this.materials.uniform
        );

        sphere(
            body,
            "ShoulderArmor",
            [0, 1.66, 0],
            [0.39, 0.22, 0.24],
            this.materials.uniform
        );

        const hip = box(
            body,
            "Pelvis",
            [0, 0.91, 0],
            [0.47, 0.25, 0.3],
            this.materials.uniformDark
        );

        hip.rotation.x = 0.04;

        this.createLeg("LeftLeg", -0.14);
        this.createLeg("RightLeg", 0.14);

        this.createArm("LeftArm", -1);
        this.createArm("RightArm", 1);
    }

    createLeg(name, side) {
        const hip = new THREE.Group();
        hip.position.set(side * 0.14, 0.88, 0);
        this.group.add(hip);

        capsule(
            hip,
            name + "_Thigh",
            [0, -0.23, 0],
            0.13,
            0.36,
            this.materials.uniform
        );

        const knee = new THREE.Group();
        knee.position.set(0, -0.43, 0);
        hip.add(knee);

        sphere(
            knee,
            name + "_KneePad",
            [0, 0, 0.015],
            [0.14, 0.12, 0.12],
            this.materials.vest
        );

        capsule(
            knee,
            name + "_Calf",
            [0, -0.19, 0],
            0.105,
            0.29,
            this.materials.uniformDark
        );

        box(
            knee,
            name + "_Boot",
            [0, -0.41, 0.07],
            [0.19, 0.15, 0.34],
            this.materials.boots
        );

        this.bones[name] = hip;
        this.bones[name + "Knee"] = knee;
    }

    createArm(name, side) {
        const shoulder = new THREE.Group();
        shoulder.position.set(side * 0.34, 1.57, 0);
        this.group.add(shoulder);

        capsule(
            shoulder,
            name + "_UpperArm",
            [0, -0.2, 0],
            0.115,
            0.28,
            this.materials.uniform
        );

        sphere(
            shoulder,
            name + "_ShoulderPad",
            [0, 0.02, 0],
            [0.17, 0.15, 0.16],
            this.materials.uniformDark
        );

        const elbow = new THREE.Group();
        elbow.position.set(0, -0.39, 0);
        shoulder.add(elbow);

        capsule(
            elbow,
            name + "_Forearm",
            [0, -0.17, 0],
            0.09,
            0.27,
            this.materials.uniformLight
        );

        sphere(
            elbow,
            name + "_Glove",
            [0, -0.37, 0.015],
            [0.095, 0.11, 0.105],
            this.materials.boots
        );

        this.bones[name] = shoulder;
        this.bones[name + "Elbow"] = elbow;
    }

    createHead() {
        const head = new THREE.Group();
        head.position.set(0, 1.93, 0);
        this.group.add(head);

        sphere(
            head,
            "Face",
            [0, 0, 0],
            [0.145, 0.19, 0.14],
            this.materials.skin
        );

        sphere(
            head,
            "Jaw",
            [0, -0.09, 0.015],
            [0.12, 0.09, 0.125],
            this.materials.skin
        );

        sphere(
            head,
            "Helmet",
            [0, 0.14, -0.005],
            [0.19, 0.15, 0.18],
            this.materials.helmet
        );

        sphere(
            head,
            "HelmetRim",
            [0, 0.075, 0],
            [0.195, 0.035, 0.185],
            this.materials.helmetDark
        );

        box(
            head,
            "HelmetFrontMount",
            [0, 0.16, 0.17],
            [0.09, 0.06, 0.025],
            this.materials.metal
        );

        for (const side of [-1, 1]) {
            sphere(
                head,
                "Eye",
                [side * 0.058, 0.025, 0.126],
                [0.022, 0.018, 0.012],
                this.materials.metal
            );

            sphere(
                head,
                "GoggleLens",
                [side * 0.064, 0.05, 0.132],
                [0.047, 0.034, 0.025],
                this.materials.glass
            );
        }

        box(
            head,
            "Nose",
            [0, -0.015, 0.14],
            [0.035, 0.07, 0.04],
            this.materials.skin
        );

        this.bones.head = head;
    }

    createUniform() {
        const vest = new THREE.Group();
        vest.position.set(0, 1.34, 0.235);
        this.group.add(vest);

        box(
            vest,
            "BulletVest",
            [0, 0, 0],
            [0.48, 0.48, 0.12],
            this.materials.vest
        );

        for (let i = 0; i < 3; i++) {
            box(
                vest,
                "MagazinePouch",
                [-0.15 + i * 0.15, -0.04, 0.08],
                [0.105, 0.16, 0.075],
                this.materials.pouch
            );
        }

        box(
            vest,
            "Radio",
            [-0.25, 0.16, 0.07],
            [0.08, 0.17, 0.06],
            this.materials.metal
        );

        box(
            vest,
            "UtilityBelt",
            [0, -0.27, -0.005],
            [0.52, 0.07, 0.28],
            this.materials.uniformDark
        );

        this.createBackpack();

        this.bones.vest = vest;
    }

    createBackpack() {
        const pack = new THREE.Group();
        pack.position.set(0, 1.4, -0.22);
        this.group.add(pack);

        box(
            pack,
            "BackpackMain",
            [0, 0, 0],
            [0.35, 0.48, 0.2],
            this.materials.uniformDark
        );

        for (const side of [-1, 1]) {
            box(
                pack,
                "BackpackPocket",
                [side * 0.19, -0.05, 0],
                [0.09, 0.22, 0.16],
                this.materials.pouch
            );
        }

        box(
            pack,
            "BackpackTop",
            [0, 0.25, 0],
            [0.25, 0.09, 0.16],
            this.materials.uniform
        );
    }

    createEquipment() {
        const radio = new THREE.Group();
        radio.position.set(-0.37, 1.48, 0);
        this.group.add(radio);

        box(
            radio,
            "ShoulderRadio",
            [0, 0, 0],
            [0.1, 0.16, 0.09],
            this.materials.metal
        );

        box(
            radio,
            "RadioAntenna",
            [0, 0.13, 0],
            [0.018, 0.15, 0.018],
            this.materials.metal
        );
    }

    createTeamMark() {
        const color = this.team === "red"
            ? COLORS.red
            : COLORS.blue;

        const mark = new THREE.Mesh(
            new THREE.BoxGeometry(0.16, 0.09, 0.025),
            new THREE.MeshStandardMaterial({
                color,
                roughness: 0.7,
                emissive: color,
                emissiveIntensity: 0.12
            })
        );

        mark.position.set(0, 1.58, 0.32);
        mark.castShadow = true;

        this.group.add(mark);
    }

    setMovement(state) {
        this.movement = state;
    }

    update(deltaTime) {
        this.time += deltaTime;

        const t = this.time;

        const left = this.bones.LeftLeg;
        const right = this.bones.RightLeg;
        const leftArm = this.bones.LeftArm;
        const rightArm = this.bones.RightArm;

        if (!left || !right || !leftArm || !rightArm) {
            return;
        }

        if (this.movement === "walk") {
            const swing = Math.sin(t * 7) * 0.45;

            left.rotation.x = swing;
            right.rotation.x = -swing;

            leftArm.rotation.x = -swing * 0.65;
            rightArm.rotation.x = swing * 0.65;

        } else if (this.movement === "run") {
            const swing = Math.sin(t * 11) * 0.85;

            left.rotation.x = swing;
            right.rotation.x = -swing;

            leftArm.rotation.x = -swing * 0.8;
            rightArm.rotation.x = swing * 0.8;

        } else {
            left.rotation.x = 0;
            right.rotation.x = 0;

            leftArm.rotation.x = 0;
            rightArm.rotation.x = 0;
        }

        if (this.bones.head) {
            this.bones.head.rotation.y =
                Math.sin(t * 0.45) * 0.025;
        }

        if (this.bones.body) {
            this.bones.body.rotation.z =
                Math.sin(t * 1.5) * 0.008;
        }
    }

    setPosition(x, y, z) {
        this.group.position.set(x, y, z);
    }

    setRotation(y) {
        this.group.rotation.y = y;
    }

    setVisible(visible) {
        this.group.visible = visible;
    }

    addToScene(scene) {
        scene.add(this.group);
        return this.group;
    }

    dispose() {
        this.group.traverse(object => {
            if (!object.isMesh) return;

            object.geometry?.dispose();

            if (Array.isArray(object.material)) {
                object.material.forEach(m => m.dispose());
            } else {
                object.material?.dispose();
            }
        });

        this.group.removeFromParent();
    }
}

export function createRealisticSoldier(options = {}) {
    return new RealisticSoldier(options);
}

export default RealisticSoldier;
