
export const ASSET_PATHS = {
    characters: {
        soldier: "./src/assets/soldiers.glb"
    },

    weapons: {
        models: "./src/assets/weapons/",
        textures: "./src/assets/textures/weapons/"
    },

    environments: {
        models: "./src/assets/environments/",
        textures: "./src/assets/textures/environments/"
    },

    textures: {
        characters: "./src/assets/textures/characters/",
        materials: "./src/assets/textures/materials/"
    },

    audio: {
        gunshot: "./src/assets/audio/gunshot.mp3",
        rifle: "./src/assets/audio/rifle.mp3",
        sniper: "./src/assets/audio/sniper.mp3",
        shotgun: "./src/assets/audio/shotgun.mp3",
        reload: "./src/assets/audio/reload.mp3",
        footsteps: "./src/assets/audio/footsteps.mp3",
        jump: "./src/assets/audio/jump.mp3",
        landing: "./src/assets/audio/landing.mp3",
        explosion: "./src/assets/audio/explosion.mp3",
        bulletImpact: "./src/assets/audio/bullet-impact.mp3",
        emptyMagazine: "./src/assets/audio/empty-magazine.mp3",
        battleMusic: "./src/assets/audio/battle-music.mp3",
        victory: "./src/assets/audio/victory.mp3",
        defeat: "./src/assets/audio/defeat.mp3"
    }
};

export function getAssetPath(category, name) {
    const group = ASSET_PATHS[category];

    if (!group) {
        throw new Error(`Unknown asset category: ${category}`);
    }

    const path = group[name];

    if (!path) {
        throw new Error(`Unknown asset: ${category}.${name}`);
    }

    return path;
}
