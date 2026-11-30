
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone as cloneSkeleton } from "three/addons/utils/SkeletonUtils.js";

const SOLDIER_MODEL_PATH = "./src/assets/soldiers.glb";

const TEAM_COLORS = {
    blue: 0x167dff,
    red: 0xe52d36
};

const LOBBY_BOT_COUNT = 39;
const BLUE_BOT_COUNT = 19;
const RED_BOT_COUNT = 20;

class CharacterManager {
    constructor() {
        this.loader = new GLTFLoader();

        this.scene = null;
        this.model = null;
        this.animations = [];

        this.player = null;
        this.lobbyBots = [];
        this.combatBots = [];
        this.allCharacters = [];

        this.mixers = new Map();
        this.animationActions = new Map();

        this.modelLoaded = false;
        this.modelLoading = false;
        this.modelError = null;
    }

    async loadCharacterModel() {
        if (this.modelLoaded) return this.model;
        if (this.modelLoading) {
            while (this.modelLoading) {
                await new Promise(resolve =>
                    setTimeout(resolve, 50)
                );
            }
            return this.model;
        }

        this.modelLoading = true;

        try {
            const gltf = await this.loader.loadAsync(
                SOLDIER_MODEL_PATH
            );

            this.model = gltf.scene;
            this.animations = gltf.animations || [];

            this.model.traverse(object => {
                if (!object.isMesh) return;

                object.castShadow = true;
                object.receiveShadow = true;

                if (object.material) {
                    const materials = Array.isArray(object.material)
                        ? object.material
                        : [object.material];

                    for (const material of materials) {
                        material.needsUpdate = true;
                    }
                }
            });

            this.modelLoaded = true;
            this.modelError = null;

            console.log(
                "Soldier model loaded:",
                SOLDIER_MODEL_PATH
            );

            return this.model;

        } catch (error) {
            this.modelError = error;

            console.warn(
                "Soldier model could not be loaded. " +
                "Using temporary placeholder characters.",
                error
            );

            return null;

        } finally {
            this.modelLoading = false;
        }
    }

    setScene(scene) {
        this.scene = scene;
    }

    createCharacter(options = {}) {
        const {
            name = "Soldier",
            team = "blue",
            isPlayer = false,
            seated = false,
            position = new THREE.Vector3(),
            appearance = 0
        } = options;

        const root = new THREE.Group();
        root.name = name;

        root.position.copy(position);

        root.userData = {
            name,
            team,
            isPlayer,
            isAlive: true,
            health: isPlayer ? 150 : 100,
            maxHealth: isPlayer ? 150 : 100,
            kills: 0,
            seated,
            appearance
        };

        let visual;

        if (this.model) {
            visual = cloneSkeleton(this.model);
            visual.name = name + "_Model";

            this.prepareModel(visual, appearance);
        } else {
            visual = this.createPlaceholder(seated, team);
        }

        root.add(visual);

        root.userData.visual = visual;
        root.userData.isCharacter = true;

        if (this.animations.length && this.model) {
            const mixer = new THREE.AnimationMixer(visual);

            this.mixers.set(root, mixer);

            const actions = new Map();

            for (const clip of this.animations) {
                actions.set(
                    clip.name.toLowerCase(),
                    mixer.clipAction(clip)
                );
            }

            this.animationActions.set(root, actions);

            if (seated) {
                this.playAnimation(root, [
                    "sit",
                    "sitting",
                    "idle"
                ]);
            } else {
                this.playAnimation(root, [
                    "idle",
                    "standing"
                ]);
            }
        }

        root.traverse(object => {
            if (object.isMesh) {
                object.castShadow = true;
                object.receiveShadow = true;
            }
        });

        return root;
    }

    prepareModel(model, appearance = 0) {
        model.position.set(0, 0, 0);

        model.traverse(object => {
            if (!object.isMesh || !object.material) return;

            object.castShadow = true;
            object.receiveShadow = true;

            // Keep the original material appearance.
            // Small deterministic variation helps distinguish clones.
            const materials = Array.isArray(object.material)
                ? object.material
                : [object.material];

            for (const material of materials) {
                if (material.color && appearance % 5 !== 0) {
                    material.color.multiplyScalar(
                        0.96 + (appearance % 5) * 0.02
                    );
                }
            }
        });
    }

    createPlaceholder(seated = false, team = "blue") {
        const group = new THREE.Group();

        const uniformColor = team === "red"
            ? 0x722d2d
            : 0x253e59;

        const fabric = new THREE.MeshStandardMaterial({
            color: uniformColor,
            roughness: 0.85
        });

        const skin = new THREE.MeshStandardMaterial({
            color: 0xb98568,
            roughness: 0.9
        });

        const boots = new THREE.MeshStandardMaterial({
            color: 0x242424,
            roughness: 0.95
        });

        const torso = new THREE.Mesh(
            new THREE.CapsuleGeometry(0.28, 0.62, 5, 10),
            fabric
        );

        torso.position.y = 1.2;

        const head = new THREE.Mesh(
            new THREE.SphereGeometry(0.19, 16, 12),
            skin
        );

        head.position.y = 1.83;

        const leftLeg = new THREE.Mesh(
            new THREE.CapsuleGeometry(0.105, 0.62, 4, 8),
            fabric
        );

        const rightLeg = leftLeg.clone();

        leftLeg.position.set(-0.13, 0.48, 0);
        rightLeg.position.set(0.13, 0.48, 0);

        const leftArm = new THREE.Mesh(
            new THREE.CapsuleGeometry(0.085, 0.52, 4, 8),
            fabric
        );

        const rightArm = leftArm.clone();

        leftArm.position.set(-0.34, 1.22, 0);
        rightArm.position.set(0.34, 1.22, 0);

        const leftBoot = new THREE.Mesh(
            new THREE.BoxGeometry(0.17, 0.12, 0.3),
            boots
        );

        const rightBoot = leftBoot.clone();

        leftBoot.position.set(-0.13, 0.08, 0.07);
        rightBoot.position.set(0.13, 0.08, 0.07);

        group.add(
            torso,
            head,
            leftLeg,
            rightLeg,
            leftArm,
            rightArm,
            leftBoot,
            rightBoot
        );

        if (seated) {
            torso.position.y = 1.05;
            torso.rotation.x = -0.12;

            leftLeg.rotation.x = -1.2;
            rightLeg.rotation.x = -1.2;

            leftLeg.position.z = 0.23;
            rightLeg.position.z = 0.23;

            leftArm.rotation.x = -0.6;
            rightArm.rotation.x = -0.6;
        }

        group.traverse(object => {
            if (object.isMesh) {
                object.castShadow = true;
                object.receiveShadow = true;
            }
        });

        return group;
    }

    addCharacter(character, scene = this.scene) {
        if (!scene) {
            throw new Error(
                "A Three.js scene is required to add characters."
            );
        }

        scene.add(character);
        this.allCharacters.push(character);

        return character;
    }

    createPlayer(scene = this.scene) {
        if (this.player) {
            this.removeCharacter(this.player);
        }

        const player = this.createCharacter({
            name: "Player",
            team: "blue",
            isPlayer: true,
            seated: true,
            position: new THREE.Vector3(0, 0, 0),
            appearance: 1
        });

        this.player = this.addCharacter(player, scene);

        return this.player;
    }

    createLobbyCharacters(scene = this.scene) {
        this.setScene(scene);

        this.clearLobbyCharacters();

        const spacing = 2.1;
        const columns = 8;

        for (let i = 0; i < LOBBY_BOT_COUNT; i++) {
            const row = Math.floor(i / columns);
            const column = i % columns;

            const x = (column - (columns - 1) / 2) * spacing;
            const z = -row * 2.3 - 3;

            const bot = this.createCharacter({
                name: "Lobby Soldier " + (i + 1),
                team: "blue",
                seated: true,
                position: new THREE.Vector3(x, 0, z),
                appearance: i + 2
            });

            bot.userData.botId = i + 1;

            this.addCharacter(bot, scene);
            this.lobbyBots.push(bot);
        }

        // The player is created after all 39 lobby bots.
        this.createPlayer(scene);

        console.log(
            "Lobby characters created:",
            this.lobbyBots.length,
            "bots + player"
        );

        return {
            player: this.player,
            bots: this.lobbyBots,
            characters: [...this.lobbyBots, this.player]
        };
    }

    standCharacter(character = this.player) {
        if (!character) return;

        character.userData.seated = false;

        this.playAnimation(character, [
            "stand",
            "standing",
            "idle"
        ]);

        const visual = character.userData.visual;

        if (visual && !this.model) {
            visual.rotation.x = 0;
        }

        character.userData.isStanding = true;
    }

    standPlayer() {
        this.standCharacter(this.player);
    }

    createCombatCharacters(scene = this.scene) {
        this.setScene(scene);

        this.clearCombatCharacters();

        const createTeam = (team, count, startX) => {
            for (let i = 0; i < count; i++) {
                const side = i % 5;
                const row = Math.floor(i / 5);

                const x = startX + side * 3;
                const z = row * 4 + 8;

                const bot = this.createCharacter({
                    name: `${team.toUpperCase()} Soldier ${i + 1}`,
                    team,
                    seated: false,
                    position: new THREE.Vector3(x, 0, z),
                    appearance: i + (team === "red" ? 100 : 50)
                });

                bot.userData.botId =
                    `${team}-${i + 1}`;

                bot.userData.health = 100;
                bot.userData.maxHealth = 100;

                this.addCharacter(bot, scene);
                this.combatBots.push(bot);
            }
        };

        createTeam("blue", BLUE_BOT_COUNT, -18);
        createTeam("red", RED_BOT_COUNT, 4);

        console.log(
            "Combat characters created:",
            this.combatBots.length,
            "bots"
        );

        return this.combatBots;
    }

    playAnimation(character, names = []) {
        const actions = this.animationActions.get(character);

        if (!actions) return false;

        let selected = null;

        for (const name of names) {
            selected = actions.get(name.toLowerCase());

            if (selected) break;
        }

        if (!selected) return false;

        for (const action of actions.values()) {
            if (action !== selected) {
                action.fadeOut(0.2);
            }
        }

        selected.reset();
        selected.fadeIn(0.2);
        selected.play();

        return true;
    }

    update(deltaTime) {
        for (const mixer of this.mixers.values()) {
            mixer.update(deltaTime);
        }
    }

    setPlayerPosition(position) {
        if (!this.player) return;

        this.player.position.copy(position);
    }

    removeCharacter(character) {
        if (!character) return;

        if (character.parent) {
            character.parent.remove(character);
        }

        const mixer = this.mixers.get(character);

        if (mixer) {
            mixer.stopAllAction();
            this.mixers.delete(character);
        }

        this.animationActions.delete(character);

        const index = this.allCharacters.indexOf(character);

        if (index !== -1) {
            this.allCharacters.splice(index, 1);
        }
    }

    clearLobbyCharacters() {
        for (const bot of [...this.lobbyBots]) {
            this.removeCharacter(bot);
        }

        this.lobbyBots = [];

        if (this.player) {
            this.removeCharacter(this.player);
            this.player = null;
        }
    }

    clearCombatCharacters() {
        for (const bot of [...this.combatBots]) {
            this.removeCharacter(bot);
        }

        this.combatBots = [];
    }

    dispose() {
        this.clearLobbyCharacters();
        this.clearCombatCharacters();

        for (const mixer of this.mixers.values()) {
            mixer.stopAllAction();
        }

        this.mixers.clear();
        this.animationActions.clear();
        this.allCharacters = [];

        this.model = null;
        this.animations = [];
        this.modelLoaded = false;
    }
}

export const characters = new CharacterManager();

export {
    CharacterManager,
    SOLDIER_MODEL_PATH,
    TEAM_COLORS
};

export default characters;
