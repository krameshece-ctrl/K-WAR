
/* =========================================================
   KRITHIK'S TPS WAR GAME
   FILE 6: src/world.js
   CINEMATIC 3D WORLD & ENVIRONMENT SYSTEM
   ========================================================= */

import * as THREE from "three";

import { GAME_CONFIG, MAP_NAMES } from "./config.js";

// =========================================================
// WORLD CONFIGURATION
// =========================================================

const WORLD_CONFIG = {

  terrainSize: 500,
  terrainSegments: 180,

  lobbyWidth: 55,
  lobbyDepth: 65,
  lobbyHeight: 18,

  shadowMapSize: 4096,

  fogNear: 70,
  fogFar: 420,

  sunlightIntensity: 3.2,
  ambientIntensity: 1.2

};

// =========================================================
// MATERIAL FACTORY
// =========================================================

function createMaterial(
  color,
  roughness = 0.8,
  metalness = 0
) {

  return new THREE.MeshStandardMaterial({

    color,
    roughness,
    metalness

  });

}

// =========================================================
// PROCEDURAL TEXTURE GENERATOR
// =========================================================

function createGroundTexture(baseColor = "#646b55") {

  const canvas = document.createElement("canvas");

  canvas.width = 1024;
  canvas.height = 1024;

  const context = canvas.getContext("2d");

  context.fillStyle = baseColor;

  context.fillRect(0, 0, 1024, 1024);

  // Procedural surface variation

  for (let i = 0; i < 35000; i++) {

    const x = Math.random() * 1024;
    const y = Math.random() * 1024;

    const shade = Math.random() > 0.5
      ? "rgba(255,255,255,0.035)"
      : "rgba(0,0,0,0.055)";

    context.fillStyle = shade;

    const size = Math.random() * 5 + 1;

    context.fillRect(x, y, size, size);

  }

  const texture = new THREE.CanvasTexture(canvas);

  texture.colorSpace = THREE.SRGBColorSpace;

  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;

  texture.repeat.set(18, 18);

  texture.anisotropy = 8;

  return texture;

}

// =========================================================
// WORLD MANAGER
// =========================================================

class World {

  constructor() {

    this.scene = null;
    this.renderer = null;
    this.camera = null;

    this.worldGroup = null;
    this.environmentGroup = null;

    this.lights = [];

    this.currentWorld = "none";

    this.textureCache = new Map();

    this.clock = new THREE.Clock();

  }

  // =======================================================
  // CREATE RENDERER
  // =======================================================

  createRenderer(container) {

    const renderer = new THREE.WebGLRenderer({

      antialias: GAME_CONFIG.graphics.antialias,
      alpha: false,
      powerPreference: "high-performance"

    });

    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio, 2)
    );

    renderer.setSize(
      window.innerWidth,
      window.innerHeight
    );

    renderer.shadowMap.enabled =
      GAME_CONFIG.graphics.shadows;

    renderer.shadowMap.type =
      THREE.PCFSoftShadowMap;

    renderer.outputColorSpace = THREE.SRGBColorSpace;

    renderer.toneMapping =
      THREE.ACESFilmicToneMapping;

    renderer.toneMappingExposure = 1.15;

    renderer.useLegacyLights = false;

    renderer.setClearColor(0x8799a8);

    container.appendChild(renderer.domElement);

    this.renderer = renderer;

    return renderer;

  }

  // =======================================================
  // CREATE SCENE
  // =======================================================

  createScene() {

    const scene = new THREE.Scene();

    scene.background = new THREE.Color(0x9aaebe);

    scene.fog = new THREE.FogExp2(
      0x9aaebe,
      0.0018
    );

    this.scene = scene;

    this.worldGroup = new THREE.Group();

    this.environmentGroup = new THREE.Group();

    scene.add(this.worldGroup);

    scene.add(this.environmentGroup);

    return scene;

  }

  // =======================================================
  // LIGHTING SYSTEM
  // =======================================================

  createLighting(scene, options = {}) {

    const {

      sunlight = WORLD_CONFIG.sunlightIntensity,
      ambient = WORLD_CONFIG.ambientIntensity,
      color = 0xffe7ca

    } = options;

    const hemisphere = new THREE.HemisphereLight(

      0xc5dcf5,
      0x4b463a,
      ambient

    );

    scene.add(hemisphere);

    this.lights.push(hemisphere);

    // Main sunlight

    const sun = new THREE.DirectionalLight(
      color,
      sunlight
    );

    sun.position.set(100, 150, 80);

    sun.castShadow = true;

    sun.shadow.mapSize.set(
      WORLD_CONFIG.shadowMapSize,
      WORLD_CONFIG.shadowMapSize
    );

    sun.shadow.camera.left = -150;
    sun.shadow.camera.right = 150;
    sun.shadow.camera.top = 150;
    sun.shadow.camera.bottom = -150;

    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 400;

    sun.shadow.bias = -0.00015;

    sun.shadow.normalBias = 0.025;

    sun.shadow.radius = 3;

    scene.add(sun);

    this.lights.push(sun);

    // Soft environmental fill

    const fill = new THREE.DirectionalLight(
      0x9dbbff,
      0.65
    );

    fill.position.set(-80, 50, -100);

    scene.add(fill);

    this.lights.push(fill);

    return {

      hemisphere,
      sun,
      fill

    };

  }

  // =======================================================
  // PROCEDURAL SKY
  // =======================================================

  createSky(scene, options = {}) {

    const {

      topColor = 0x376b9b,
      bottomColor = 0xd7d9d1

    } = options;

    const skyGeometry = new THREE.SphereGeometry(
      1000,
      48,
      32
    );

    const skyMaterial = new THREE.ShaderMaterial({

      uniforms: {

        topColor: {
          value: new THREE.Color(topColor)
        },

        bottomColor: {
          value: new THREE.Color(bottomColor)
        }

      },

      vertexShader: `
        varying vec3 vWorldPosition;

        void main() {

          vec4 worldPosition =
            modelMatrix * vec4(position, 1.0);

          vWorldPosition = worldPosition.xyz;

          gl_Position =
            projectionMatrix *
            modelViewMatrix *
            vec4(position, 1.0);

        }
      `,

      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 bottomColor;

        varying vec3 vWorldPosition;

        void main() {

          float h = normalize(vWorldPosition).y;

          float factor = smoothstep(
            -0.12,
            0.75,
            h
          );

          gl_FragColor = vec4(
            mix(bottomColor, topColor, factor),
            1.0
          );

        }
      `,

      side: THREE.BackSide,
      depthWrite: false

    });

    const sky = new THREE.Mesh(
      skyGeometry,
      skyMaterial
    );

    sky.renderOrder = -100;

    scene.add(sky);

    return sky;

  }

  // =======================================================
  // SUN DISC
  // =======================================================

  createSun(scene) {

    const sunGeometry = new THREE.SphereGeometry(
      12,
      32,
      32
    );

    const sunMaterial = new THREE.MeshBasicMaterial({

      color: 0xffedca,
      fog: false

    });

    const sun = new THREE.Mesh(
      sunGeometry,
      sunMaterial
    );

    sun.position.set(250, 220, -350);

    scene.add(sun);

    return sun;

  }

  // =======================================================
  // PROCEDURAL TERRAIN
  // =======================================================

  createTerrain(scene, options = {}) {

    const {

      size = WORLD_CONFIG.terrainSize,
      color = "#646b55",
      roughness = 1

    } = options;

    const geometry = new THREE.PlaneGeometry(

      size,
      size,

      WORLD_CONFIG.terrainSegments,
      WORLD_CONFIG.terrainSegments

    );

    const positions = geometry.attributes.position;

    // Small natural elevation variations

    for (let i = 0; i < positions.count; i++) {

      const x = positions.getX(i);
      const y = positions.getY(i);

      const distance = Math.sqrt(x * x + y * y);

      const wave1 =
        Math.sin(x * 0.018) *
        Math.cos(y * 0.015) * 2.2;

      const wave2 =
        Math.sin(x * 0.045 + y * 0.02) * 0.7;

      const hills =
        Math.max(0, distance - 100) * 0.018;

      positions.setZ(
        i,
        wave1 + wave2 + hills
      );

    }

    geometry.computeVertexNormals();

    const material = new THREE.MeshStandardMaterial({

      map: this.getGroundTexture(color),

      color: 0xffffff,

      roughness,

      metalness: 0

    });

    const terrain = new THREE.Mesh(
      geometry,
      material
    );

    terrain.rotation.x = -Math.PI / 2;

    terrain.position.y = 0;

    terrain.receiveShadow = true;

    terrain.name = "World Terrain";

    scene.add(terrain);

    return terrain;

  }

  // =======================================================
  // TEXTURE CACHE
  // =======================================================

  getGroundTexture(color) {

    if (!this.textureCache.has(color)) {

      this.textureCache.set(
        color,
        createGroundTexture(color)
      );

    }

    return this.textureCache.get(color);

  }

  // =======================================================
  // ROCK GENERATOR
  // =======================================================

  createRock(position, scale = 1, scene = this.scene) {

    const geometry = new THREE.IcosahedronGeometry(
      1,
      1
    );

    const positions = geometry.attributes.position;

    for (let i = 0; i < positions.count; i++) {

      const variation = 0.8 + Math.random() * 0.4;

      positions.setXYZ(

        i,

        positions.getX(i) * variation,
        positions.getY(i) * variation,
        positions.getZ(i) * variation

      );

    }

    geometry.computeVertexNormals();

    const material = createMaterial(
      0x65645b,
      0.98
    );

    const rock = new THREE.Mesh(
      geometry,
      material
    );

    rock.position.copy(position);

    rock.scale.set(
      scale * 1.4,
      scale,
      scale * 1.2
    );

    rock.rotation.set(
      Math.random(),
      Math.random(),
      Math.random()
    );

    rock.castShadow = true;
    rock.receiveShadow = true;

    scene.add(rock);

    return rock;

  }

  // =======================================================
  // TREE GENERATOR
  // =======================================================

  createTree(position, scene = this.scene) {

    const tree = new THREE.Group();

    const trunk = new THREE.Mesh(

      new THREE.CylinderGeometry(
        0.2,
        0.35,
        5,
        10
      ),

      createMaterial(0x55402b, 0.95)

    );

    trunk.position.y = 2.5;

    trunk.castShadow = true;

    tree.add(trunk);

    const leavesMaterial = createMaterial(
      0x334c30,
      0.95
    );

    for (let i = 0; i < 3; i++) {

      const leaves = new THREE.Mesh(

        new THREE.ConeGeometry(
          2.5 - i * 0.4,
          4,
          9
        ),

        leavesMaterial

      );

      leaves.position.y = 4 + i * 1.6;

      leaves.castShadow = true;

      tree.add(leaves);

    }

    tree.position.copy(position);

    tree.rotation.y = Math.random() * Math.PI * 2;

    scene.add(tree);

    return tree;

  }

  // =======================================================
  // BUILDING GENERATOR
  // =======================================================

  createBuilding(options = {}, scene = this.scene) {

    const {

      position = new THREE.Vector3(),
      width = 12,
      height = 7,
      depth = 12,
      color = 0x77766c,
      windows = true

    } = options;

    const building = new THREE.Group();

    const wallMaterial = createMaterial(
      color,
      0.88
    );

    const wall = new THREE.Mesh(

      new THREE.BoxGeometry(
        width,
        height,
        depth
      ),

      wallMaterial

    );

    wall.position.y = height / 2;

    wall.castShadow = true;
    wall.receiveShadow = true;

    building.add(wall);

    // Flat rooftop

    const roof = new THREE.Mesh(

      new THREE.BoxGeometry(
        width + 0.4,
        0.35,
        depth + 0.4
      ),

      createMaterial(0x383c3c, 0.9)

    );

    roof.position.y = height + 0.15;

    roof.castShadow = true;

    building.add(roof);

    // Windows

    if (windows) {

      const glassMaterial =
        new THREE.MeshStandardMaterial({

          color: 0x263e4a,

          roughness: 0.25,

          metalness: 0.5,

          emissive: 0x101c25,

          emissiveIntensity: 0.2

        });

      for (let x = -width / 2 + 2; x < width / 2; x += 3) {

        for (let y = 2; y < height - 1; y += 3) {

          const windowMesh = new THREE.Mesh(

            new THREE.BoxGeometry(
              1.1,
              1.4,
              0.12
            ),

            glassMaterial

          );

          windowMesh.position.set(
            x,
            y,
            depth / 2 + 0.07
          );

          building.add(windowMesh);

        }

      }

    }

    building.position.copy(position);

    scene.add(building);

    return building;

  }

  // =======================================================
  // LOBBY FLOOR
  // =======================================================

  createLobbyFloor(scene) {

    const floor = new THREE.Mesh(

      new THREE.PlaneGeometry(
        WORLD_CONFIG.lobbyWidth,
        WORLD_CONFIG.lobbyDepth
      ),

      new THREE.MeshStandardMaterial({

        color: 0x777b80,

        roughness: 0.35,

        metalness: 0.35

      })

    );

    floor.rotation.x = -Math.PI / 2;

    floor.position.y = 0;

    floor.receiveShadow = true;

    scene.add(floor);

    return floor;

  }

  // =======================================================
  // LOBBY WALL
  // =======================================================

  createLobbyRoom(scene) {

    const {

      lobbyWidth,
      lobbyDepth,
      lobbyHeight

    } = WORLD_CONFIG;

    const wallMaterial = createMaterial(
      0x454d59,
      0.82
    );

    // Rear wall

    const rearWall = new THREE.Mesh(

      new THREE.BoxGeometry(
        lobbyWidth,
        lobbyHeight,
        1
      ),

      wallMaterial

    );

    rearWall.position.set(
      0,
      lobbyHeight / 2,
      -lobbyDepth / 2
    );

    scene.add(rearWall);

    // Side walls

    for (const side of [-1, 1]) {

      const wall = new THREE.Mesh(

        new THREE.BoxGeometry(
          1,
          lobbyHeight,
          lobbyDepth
        ),

        wallMaterial

      );

      wall.position.set(
        side * lobbyWidth / 2,
        lobbyHeight / 2,
        0
      );

      scene.add(wall);

    }

    // Ceiling

    const ceiling = new THREE.Mesh(

      new THREE.BoxGeometry(
        lobbyWidth,
        1,
        lobbyDepth
      ),

      createMaterial(0x252c36, 0.8)

    );

    ceiling.position.y = lobbyHeight;

    scene.add(ceiling);

    // Interior pillars

    for (let x = -20; x <= 20; x += 20) {

      const pillar = new THREE.Mesh(

        new THREE.BoxGeometry(
          1.3,
          lobbyHeight,
          1.3
        ),

        createMaterial(0x606975, 0.75, 0.25)

      );

      pillar.position.set(
        x,
        lobbyHeight / 2,
        -15
      );

      pillar.castShadow = true;

      scene.add(pillar);

    }

  }

  // =======================================================
  // LOBBY LIGHTING
  // =======================================================

  createLobbyLighting(scene) {

    this.createLighting(scene, {

      sunlight: 1.5,
      ambient: 1.8,
      color: 0xffe2bd

    });

    // Warm ceiling lights

    const positions = [

      [-15, 14, -10],
      [0, 14, -10],
      [15, 14, -10],
      [-15, 14, 12],
      [0, 14, 12],
      [15, 14, 12]

    ];

    for (const position of positions) {

      const light = new THREE.PointLight(

        0xffd7a0,
        80,
        32,
        2

      );

      light.position.set(...position);

      scene.add(light);

      this.lights.push(light);

    }

  }

  // =======================================================
  // CREATE COMPLETE LOBBY
  // =======================================================

  createLobbyWorld(scene = this.scene) {

    if (!scene) {
      throw new Error("Create a scene first.");
    }

    this.clearWorld(scene);

    this.currentWorld = "lobby";

    scene.background = new THREE.Color(0x171f2b);

    scene.fog = null;

    this.createLobbyFloor(scene);

    this.createLobbyRoom(scene);

    this.createLobbyLighting(scene);

    // Shop areas

    this.createBuilding({

      position: new THREE.Vector3(17, 0, -12),

      width: 10,
      height: 7,
      depth: 9,

      color: 0x3e4856,

      windows: false

    }, scene);

    this.createBuilding({

      position: new THREE.Vector3(-17, 0, -12),

      width: 10,
      height: 7,
      depth: 9,

      color: 0x3e4856,

      windows: false

    }, scene);

    // Decorative lights

    const centerLight = new THREE.PointLight(
      0x5ba9ff,
      90,
      45
    );

    centerLight.position.set(0, 8, -20);

    scene.add(centerLight);

    this.lights.push(centerLight);

    return scene;

  }

  // =======================================================
  // MAP ENVIRONMENT CONFIGURATION
  // =======================================================

  getMapEnvironment(mapName) {

    const environments = {

      "Desert Outpost": {
        ground: "#a18a62",
        sky: 0x8caac3,
        fog: 0xc4ad87,
        building: 0x9b8665,
        trees: false,
        rocks: true
      },

      "Abandoned City": {
        ground: "#555754",
        sky: 0x9ba2a5,
        fog: 0x858b8d,
        building: 0x646568,
        trees: false,
        rocks: false
      },

      "Military Base": {
        ground: "#66705c",
        sky: 0x9cb9cf,
        fog: 0x8a9a9c,
        building: 0x646b61,
        trees: true,
        rocks: true
      },

      "Mountain Fortress": {
        ground: "#686b69",
        sky: 0x91a9c2,
        fog: 0xa0aab0,
        building: 0x666b71,
        trees: true,
        rocks: true
      },

      "Industrial Zone": {
        ground: "#515354",
        sky: 0x969da1,
        fog: 0x777f83,
        building: 0x555b60,
        trees: false,
        rocks: false
      },

      "Forest Combat Zone": {
        ground: "#354b32",
        sky: 0x9bb8a4,
        fog: 0x758a79,
        building: 0x525b48,
        trees: true,
        rocks: true
      },

      "Coastal Stronghold": {
        ground: "#a3987b",
        sky: 0x91c0db,
        fog: 0x9cb7bf,
        building: 0x8a8677,
        trees: true,
        rocks: true
      },

      "Snowfield Base": {
        ground: "#d1d5d8",
        sky: 0xaec4d8,
        fog: 0xc4d0d9,
        building: 0x707b89,
        trees: true,
        rocks: true
      },

      "Urban Warzone": {
        ground: "#5a5b5d",
        sky: 0x929da7,
        fog: 0x777f88,
        building: 0x65676c,
        trees: false,
        rocks: false
      },

      "Underground Complex": {
        ground: "#343b43",
        sky: 0x252b32,
        fog: 0x303944,
        building: 0x424950,
        trees: false,
        rocks: false
      }

    };

    return environments[mapName] ||
      environments["Military Base"];

  }

  // =======================================================
  // BATTLEFIELD STRUCTURES
  // =======================================================

  createBattleBuildings(scene, environment) {

    const buildingPositions = [

      [-35, -35],
      [35, -35],
      [-35, 35],
      [35, 35],

      [0, -55],
      [0, 55],

      [-60, 0],
      [60, 0]

    ];

    for (let i = 0; i < buildingPositions.length; i++) {

      const [x, z] = buildingPositions[i];

      this.createBuilding({

        position: new THREE.Vector3(x, 0, z),

        width: 12 + Math.random() * 8,

        height: 6 + Math.random() * 8,

        depth: 12 + Math.random() * 8,

        color: environment.building,

        windows: true

      }, scene);

    }

  }

  // =======================================================
  // BATTLEFIELD VEGETATION
  // =======================================================

  createVegetation(scene, environment) {

    if (!environment.trees) return;

    for (let i = 0; i < 65; i++) {

      const x = (Math.random() - 0.5) * 190;

      const z = (Math.random() - 0.5) * 190;

      if (Math.abs(x) < 25 && Math.abs(z) < 25) {
        continue;
      }

      this.createTree(

        new THREE.Vector3(x, 0, z),

        scene

      );

    }

  }

  // =======================================================
  // BATTLEFIELD ROCKS
  // =======================================================

  createBattleRocks(scene, environment) {

    if (!environment.rocks) return;

    for (let i = 0; i < 90; i++) {

      const x = (Math.random() - 0.5) * 220;

      const z = (Math.random() - 0.5) * 220;

      if (Math.abs(x) < 18 && Math.abs(z) < 18) {
        continue;
      }

      this.createRock(

        new THREE.Vector3(x, 0.4, z),

        0.5 + Math.random() * 2,

        scene

      );

    }

  }

  // =======================================================
  // ROADS
  // =======================================================

  createRoad(scene) {

    const road = new THREE.Mesh(

      new THREE.PlaneGeometry(12, 230),

      new THREE.MeshStandardMaterial({

        color: 0x343638,

        roughness: 0.95

      })

    );

    road.rotation.x = -Math.PI / 2;

    road.position.y = 0.035;

    road.receiveShadow = true;

    scene.add(road);

    // Road markings

    const markingMaterial = new THREE.MeshBasicMaterial({

      color: 0xd2c9a6

    });

    for (let z = -100; z < 100; z += 12) {

      const marking = new THREE.Mesh(

        new THREE.PlaneGeometry(0.25, 5),

        markingMaterial

      );

      marking.rotation.x = -Math.PI / 2;

      marking.position.set(0, 0.05, z);

      scene.add(marking);

    }

  }

  // =======================================================
  // COMPLETE BATTLEFIELD
  // =======================================================

  createBattleWorld(scene = this.scene, mapName = null) {

    if (!scene) {
      throw new Error("Create a scene first.");
    }

    const selectedMap = mapName ||
      MAP_NAMES[
        Math.floor(Math.random() * MAP_NAMES.length)
      ];

    this.clearWorld(scene);

    this.currentWorld = selectedMap;

    const environment =
      this.getMapEnvironment(selectedMap);

    scene.background = new THREE.Color(environment.sky);

    scene.fog = new THREE.FogExp2(
      environment.fog,
      0.0015
    );

    // Special underground lighting

    if (selectedMap === "Underground Complex") {

      this.createLighting(scene, {

        sunlight: 0.15,
        ambient: 0.55,
        color: 0x8fa9c7

      });

    } else {

      this.createLighting(scene);

    }

    this.createSky(scene, {

      topColor: environment.sky,
      bottomColor: environment.fog

    });

    this.createSun(scene);

    this.createTerrain(scene, {

      size: 300,
      color: environment.ground

    });

    this.createBattleBuildings(scene, environment);

    this.createVegetation(scene, environment);

    this.createBattleRocks(scene, environment);

    this.createRoad(scene);

    console.log(
      `Battlefield created: ${selectedMap}`
    );

    return {

      scene,
      mapName: selectedMap,
      environment

    };

  }

  // =======================================================
  // CLEAR PREVIOUS WORLD
  // =======================================================

  clearWorld(scene = this.scene) {

    if (!scene) return;

    // Remove previously generated world objects.

    const removable = [];

    scene.traverse(object => {

      if (
        object.userData.worldObject ||
        object.name === "World Terrain" ||
        object.name === "World Sky"
      ) {

        removable.push(object);

      }

    });

    for (const object of removable) {

      if (object.parent) {
        object.parent.remove(object);
      }

    }

    for (const light of this.lights) {

      if (light.parent) {
        light.parent.remove(light);
      }

    }

    this.lights = [];

    // Remove previously created scene groups.

    if (this.worldGroup) {

      scene.remove(this.worldGroup);

      this.worldGroup.clear();

    }

    if (this.environmentGroup) {

      scene.remove(this.environmentGroup);

      this.environmentGroup.clear();

    }

  }

  // =======================================================
  // WINDOW RESIZE
  // =======================================================

  resize(width, height) {

    if (!this.renderer) return;

    this.renderer.setSize(width, height);

  }

  // =======================================================
  // RENDER
  // =======================================================

  render(scene, camera) {

    if (!this.renderer) return;

    this.renderer.render(scene, camera);

  }

  // =======================================================
  // DISPOSE
  // =======================================================

  dispose() {

    if (this.renderer) {

      this.renderer.dispose();

      this.renderer.domElement.remove();

      this.renderer = null;

    }

    for (const texture of this.textureCache.values()) {

      texture.dispose();

    }

    this.textureCache.clear();

    this.lights = [];

    this.scene = null;

  }

}

// =========================================================
// EXPORT
// =========================================================

export const world = new World();

export { World, WORLD_CONFIG };
