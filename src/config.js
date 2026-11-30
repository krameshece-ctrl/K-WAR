
/* ==========================================
   KRITHIK'S TPS WAR GAME
   FILE 3: src/config.js
   CENTRAL GAME CONFIGURATION
   ========================================== */

export const GAME_CONFIG = {

  // General information
  gameName: "KRITHIK TPS WAR",
  creator: "KRITHIK",

  // Player configuration
  player: {
    health: 150,
    maxHealth: 150,
    startingCash: 0,
    team: "blue",
    walkSpeed: 4.5,
    sprintSpeed: 7.5,
    jumpForce: 7,
    rotationSpeed: 0.12
  },

  // Lobby configuration
  lobby: {
    maleBots: 39,
    playerPosition: "last",
    playerStartsSeated: true
  },

  // Battle configuration
  battle: {
    duration: 300,
    blueBots: 19,
    redBots: 20,
    playerTeam: "blue",
    totalBlue: 20,
    totalRed: 20,
    friendlyFire: false,
    rewardForWinning: 1000
  },

  // Weapons
  weapons: {
    totalCatalogWeapons: 1000,
    defaultAmmo: 30,
    reloadTime: 2.2,
    defaultDamage: 20
  },

  // Shields
  shields: {
    defaultProtection: 0,
    maxProtection: 0.85
  },

  // Maps
  maps: {
    total: 10,
    randomSelection: true
  },

  // Camera
  camera: {
    perspective: "third-person",
    fieldOfView: 75,
    near: 0.1,
    far: 1500,
    followHeight: 2.5,
    followDistance: 5.5,
    smoothness: 8
  },

  // Radar
  radar: {
    enabled: true,
    showPlayer: true,
    showFriendlyBots: true,
    showEnemyBots: true,
    blueColor: "#168cff",
    redColor: "#ff3434"
  },

  // Graphics
  graphics: {
    shadows: true,
    antialias: true,
    physicallyCorrectLighting: true,
    toneMapping: true,
    particles: true,
    highQualityTextures: true,
    ambientOcclusion: true
  },

  // Audio
  audio: {
    enabled: true,
    masterVolume: 0.8,
    musicVolume: 0.35,
    effectsVolume: 0.9,
    positionalAudio: true
  },

  // AI
  bots: {
    intelligentAI: true,
    navigation: true,
    teamwork: true,
    targetDetection: true,
    coverSeeking: true,
    friendlyFire: false
  },

  // Controls
  controls: {
    desktop: true,
    mobile: true,
    keyboard: true,
    mouse: true,
    touch: true
  }

};

// Utility constants
export const TEAM_COLORS = {
  BLUE: 0x168cff,
  RED: 0xff3434
};

export const GAME_STATES = {
  LOBBY: "lobby",
  SHOP: "shop",
  BATTLE: "battle",
  RESULTS: "results"
};

export const WEAPON_CATEGORIES = [
  "Assault Rifles",
  "Submachine Guns",
  "Sniper Rifles",
  "Shotguns",
  "Light Machine Guns",
  "Pistols",
  "Marksman Rifles"
];

export const MAP_NAMES = [
  "Desert Outpost",
  "Abandoned City",
  "Military Base",
  "Mountain Fortress",
  "Industrial Zone",
  "Forest Combat Zone",
  "Coastal Stronghold",
  "Snowfield Base",
  "Urban Warzone",
  "Underground Complex"
];
