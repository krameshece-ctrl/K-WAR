
import * as THREE from "three";
import { MAP_NAMES, TEAM_COLORS } from "./config.js";
import { world } from "./world.js";

const MAP_SIZE = 180;

const MAP_LAYOUTS = {
  "Desert Outpost": {
    theme: "desert",
    spawnBlue: [-65, 0, 0],
    spawnRed: [65, 0, 0],
    cover: [
      [-35, 0, -30], [-35, 0, 30],
      [35, 0, -30], [35, 0, 30],
      [0, 0, -45], [0, 0, 45],
      [-65, 0, -45], [65, 0, 45]
    ],
    buildings: [
      [-45, 0, -45, 15, 12],
      [45, 0, 45, 15, 12],
      [0, 0, -65, 20, 10]
    ]
  },

  "Abandoned City": {
    theme: "urban",
    spawnBlue: [-70, 0, 0],
    spawnRed: [70, 0, 0],
    cover: [
      [-40, 0, -40], [-40, 0, 40],
      [40, 0, -40], [40, 0, 40],
      [-10, 0, -55], [10, 0, 55],
      [-65, 0, 55], [65, 0, -55]
    ],
    buildings: [
      [-50, 0, -50, 18, 18],
      [50, 0, 50, 18, 18],
      [-50, 0, 50, 15, 15],
      [50, 0, -50, 15, 15],
      [0, 0, 0, 12, 12]
    ]
  },

  "Military Base": {
    theme: "military",
    spawnBlue: [-65, 0, 0],
    spawnRed: [65, 0, 0],
    cover: [
      [-35, 0, -25], [-35, 0, 25],
      [35, 0, -25], [35, 0, 25],
      [-5, 0, -45], [5, 0, 45],
      [-60, 0, -45], [60, 0, 45]
    ],
    buildings: [
      [-45, 0, -45, 20, 14],
      [45, 0, 45, 20, 14],
      [0, 0, -60, 25, 12],
      [0, 0, 60, 25, 12]
    ]
  },

  "Mountain Fortress": {
    theme: "mountain",
    spawnBlue: [-65, 0, 0],
    spawnRed: [65, 0, 0],
    cover: [
      [-40, 0, -35], [-40, 0, 35],
      [40, 0, -35], [40, 0, 35],
      [0, 0, -55], [0, 0, 55],
      [-65, 0, 50], [65, 0, -50]
    ],
    buildings: [
      [-45, 0, -45, 18, 18],
      [45, 0, 45, 18, 18],
      [0, 0, 0, 22, 16]
    ]
  },

  "Industrial Zone": {
    theme: "industrial",
    spawnBlue: [-70, 0, 0],
    spawnRed: [70, 0, 0],
    cover: [
      [-40, 0, -35], [-40, 0, 35],
      [40, 0, -35], [40, 0, 35],
      [-10, 0, -55], [10, 0, 55],
      [-65, 0, 55], [65, 0, -55]
    ],
    buildings: [
      [-50, 0, -40, 22, 15],
      [50, 0, 40, 22, 15],
      [-50, 0, 40, 15, 20],
      [50, 0, -40, 15, 20]
    ]
  },

  "Forest Combat Zone": {
    theme: "forest",
    spawnBlue: [-65, 0, 0],
    spawnRed: [65, 0, 0],
    cover: [
      [-40, 0, -40], [-40, 0, 40],
      [40, 0, -40], [40, 0, 40],
      [-10, 0, -55], [10, 0, 55],
      [-65, 0, -55], [65, 0, 55]
    ],
    buildings: [
      [-45, 0, -45, 12, 10],
      [45, 0, 45, 12, 10]
    ]
  },

  "Coastal Stronghold": {
    theme: "coastal",
    spawnBlue: [-65, 0, 0],
    spawnRed: [65, 0, 0],
    cover: [
      [-40, 0, -35], [-40, 0, 35],
      [40, 0, -35], [40, 0, 35],
      [0, 0, -55], [0, 0, 55],
      [-65, 0, 50], [65, 0, -50]
    ],
    buildings: [
      [-45, 0, -45, 18, 14],
      [45, 0, 45, 18, 14],
      [0, 0, -60, 22, 12]
    ]
  },

  "Snowfield Base": {
    theme: "snow",
    spawnBlue: [-65, 0, 0],
    spawnRed: [65, 0, 0],
    cover: [
      [-40, 0, -40], [-40, 0, 40],
      [40, 0, -40], [40, 0, 40],
      [0, 0, -55], [0, 0, 55],
      [-65, 0, -50], [65, 0, 50]
    ],
    buildings: [
      [-45, 0, -45, 18, 14],
      [45, 0, 45, 18, 14],
      [0, 0, -60, 20, 12]
    ]
  },

  "Urban Warzone": {
    theme: "urban",
    spawnBlue: [-70, 0, 0],
    spawnRed: [70, 0, 0],
    cover: [
      [-40, 0, -40], [-40, 0, 40],
      [40, 0, -40], [40, 0, 40],
      [-10, 0, -55], [10, 0, 55],
      [-65, 0, 55], [65, 0, -55]
    ],
    buildings: [
      [-50, 0, -50, 20, 20],
      [50, 0, 50, 20, 20],
      [-50, 0, 50, 18, 18],
      [50, 0, -50, 18, 18],
      [0, 0, 0, 16, 16]
    ]
  },

  "Underground Complex": {
    theme: "industrial",
    spawnBlue: [-65, 0, 0],
    spawnRed: [65, 0, 0],
    cover: [
      [-40, 0, -35], [-40, 0, 35],
      [40, 0, -35], [40, 0, 35],
      [0, 0, -55], [0, 0, 55],
      [-65, 0, -45], [65, 0, 45]
    ],
    buildings: [
      [-45, 0, -45, 20, 15],
      [45, 0, 45, 20, 15],
      [-45, 0, 45, 15, 20],
      [45, 0, -45, 15, 20]
    ]
  }
};

const COVER_MATERIALS = [
  new THREE.MeshStandardMaterial({
    color: 0x555b60,
    roughness: 0.95
  }),
  new THREE.MeshStandardMaterial({
    color: 0x716653,
    roughness: 0.9
  }),
  new THREE.MeshStandardMaterial({
    color: 0x42494b,
    roughness: 0.85
  })
];

export class MapSystem {
  constructor({
    scene,
    worldSystem = world
  }) {
    this.scene = scene;
    this.worldSystem = worldSystem;

    this.currentMap = null;
    this.currentLayout = null;

    this.mapGroup = new THREE.Group();
    this.mapGroup.name = "MapCollisionAndCover";

    this.coverPoints = [];
    this.collisionBoxes = [];

    this.mapSize = MAP_SIZE;
    this.loaded = false;
  }

  // ------------------------------------
  // RANDOM MAP SELECTION
  // ------------------------------------

  selectRandomMap() {
    const index = Math.floor(
      Math.random() * MAP_NAMES.length
    );

    return MAP_NAMES[index];
  }

  // ------------------------------------
  // LOAD MAP
  // ------------------------------------

  createMap(mapName = null) {
    this.clear();

    const selectedMap =
      mapName ||
      this.selectRandomMap();

    const layout = MAP_LAYOUTS[selectedMap];

    if (!layout) {
      throw new Error(`Unknown map: ${selectedMap}`);
    }

    this.currentMap = selectedMap;
    this.currentLayout = layout;

    this.scene.add(this.mapGroup);

    // Create the main environment using world.js.
    this.worldSystem.createBattleWorld(
      this.scene,
      selectedMap
    );

    this.createCoverObjects(layout);
    this.createBuildings(layout);
    this.createBoundaryWalls();

    this.loaded = true;

    return {
      name: selectedMap,
      theme: layout.theme,
      coverPoints: this.coverPoints,
      blueSpawns: this.getSpawnPositions("blue"),
      redSpawns: this.getSpawnPositions("red")
    };
  }

  // ------------------------------------
  // COVER OBJECTS
  // ------------------------------------

  createCoverObjects(layout) {
    for (const position of layout.cover) {
      const height = 1.5 + Math.random() * 0.6;
      const width = 2.5 + Math.random() * 2;
      const depth = 1.2 + Math.random() * 1.5;

      const geometry = new THREE.BoxGeometry(
        width,
        height,
        depth
      );

      const material =
        COVER_MATERIALS[
          Math.floor(Math.random() * COVER_MATERIALS.length)
        ];

      const mesh = new THREE.Mesh(
        geometry,
        material
      );

      mesh.position.set(
        position[0],
        height / 2,
        position[2]
      );

      mesh.rotation.y = Math.random() * Math.PI;
      mesh.castShadow = true;
      mesh.receiveShadow = true;

      mesh.userData.isCover = true;

      this.mapGroup.add(mesh);

      const halfWidth = width / 2;
      const halfDepth = depth / 2;

      this.collisionBoxes.push({
        minX: position[0] - halfWidth,
        maxX: position[0] + halfWidth,
        minZ: position[2] - halfDepth,
        maxZ: position[2] + halfDepth,
        minY: 0,
        maxY: height
      });

      this.coverPoints.push(
        new THREE.Vector3(
          position[0],
          0,
          position[2]
        )
      );
    }
  }

  // ------------------------------------
  // BUILDINGS
  // ------------------------------------

  createBuildings(layout) {
    for (const building of layout.buildings) {
      const [x, y, z, width, depth] = building;

      const height = 8 + Math.random() * 5;

      const geometry = new THREE.BoxGeometry(
        width,
        height,
        depth
      );

      const material = new THREE.MeshStandardMaterial({
        color: 0x656565,
        roughness: 0.92,
        metalness: 0.08
      });

      const mesh = new THREE.Mesh(
        geometry,
        material
      );

      mesh.position.set(
        x,
        height / 2,
        z
      );

      mesh.castShadow = true;
      mesh.receiveShadow = true;

      this.mapGroup.add(mesh);

      this.collisionBoxes.push({
        minX: x - width / 2,
        maxX: x + width / 2,
        minZ: z - depth / 2,
        maxZ: z + depth / 2,
        minY: 0,
        maxY: height
      });
    }
  }

  // ------------------------------------
  // MAP BOUNDARIES
  // ------------------------------------

  createBoundaryWalls() {
    const half = this.mapSize / 2;
    const thickness = 3;
    const height = 8;

    const walls = [
      {
        x: 0,
        z: -half,
        width: this.mapSize,
        depth: thickness
      },
      {
        x: 0,
        z: half,
        width: this.mapSize,
        depth: thickness
      },
      {
        x: -half,
        z: 0,
        width: thickness,
        depth: this.mapSize
      },
      {
        x: half,
        z: 0,
        width: thickness,
        depth: this.mapSize
      }
    ];

    for (const wall of walls) {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(
          wall.width,
          height,
          wall.depth
        ),
        new THREE.MeshStandardMaterial({
          color: 0x30383c,
          roughness: 1
        })
      );

      mesh.position.set(
        wall.x,
        height / 2,
        wall.z
      );

      mesh.castShadow = true;
      mesh.receiveShadow = true;

      this.mapGroup.add(mesh);

      this.collisionBoxes.push({
        minX: wall.x - wall.width / 2,
        maxX: wall.x + wall.width / 2,
        minZ: wall.z - wall.depth / 2,
        maxZ: wall.z + wall.depth / 2,
        minY: 0,
        maxY: height
      });
    }
  }

  // ------------------------------------
  // TEAM SPAWN POSITIONS
  // ------------------------------------

  getSpawnPositions(team) {
    if (!this.currentLayout) return [];

    const base = team === "blue"
      ? this.currentLayout.spawnBlue
      : this.currentLayout.spawnRed;

    const positions = [];

    for (let i = 0; i < 20; i++) {
      const row = Math.floor(i / 5);
      const column = i % 5;

      const offsetX = (column - 2) * 3.5;
      const offsetZ = (row - 1.5) * 4;

      positions.push(
        new THREE.Vector3(
          base[0] + offsetX,
          0,
          base[2] + offsetZ
        )
      );
    }

    return positions;
  }

  getRandomSpawn(team) {
    const positions = this.getSpawnPositions(team);

    if (!positions.length) {
      return new THREE.Vector3(0, 0, 0);
    }

    const index = Math.floor(
      Math.random() * positions.length
    );

    return positions[index].clone();
  }

  // ------------------------------------
  // COLLISION DETECTION
  // ------------------------------------

  isPointBlocked(position, radius = 0.6) {
    if (
      Math.abs(position.x) > this.mapSize / 2 - radius ||
      Math.abs(position.z) > this.mapSize / 2 - radius
    ) {
      return true;
    }

    for (const box of this.collisionBoxes) {
      const closestX = THREE.MathUtils.clamp(
        position.x,
        box.minX,
        box.maxX
      );

      const closestZ = THREE.MathUtils.clamp(
        position.z,
        box.minZ,
        box.maxZ
      );

      const dx = position.x - closestX;
      const dz = position.z - closestZ;

      if (
        dx * dx + dz * dz < radius * radius
      ) {
        return true;
      }
    }

    return false;
  }

  // ------------------------------------
  // LINE-OF-SIGHT TEST
  // ------------------------------------

  isSegmentBlocked(start, end) {
    const direction = end.clone().sub(start);
    const distance = direction.length();

    if (distance <= 0.01) return false;

    direction.normalize();

    for (const box of this.collisionBoxes) {
      const min = new THREE.Vector3(
        box.minX,
        box.minY,
        box.minZ
      );

      const max = new THREE.Vector3(
        box.maxX,
        box.maxY,
        box.maxZ
      );

      const ray = new THREE.Ray(
        start.clone(),
        direction.clone()
      );

      const intersection = new THREE.Vector3();

      if (
        ray.intersectBox(
          new THREE.Box3(min, max),
          intersection
        )
      ) {
        const hitDistance =
          start.distanceTo(intersection);

        if (
          hitDistance > 0.15 &&
          hitDistance < distance - 0.15
        ) {
          return true;
        }
      }
    }

    return false;
  }

  // ------------------------------------
  // SHARED COLLISION CALLBACK
  // ------------------------------------

  collisionTest(a, b, actor = null) {
    // Point test: used by player movement.
    if (a?.isVector3 && !b?.isVector3) {
      return !this.isPointBlocked(a);
    }

    // Segment test: used by bots and line-of-sight.
    if (a?.isVector3 && b?.isVector3) {
      const blocked = this.isSegmentBlocked(a, b);

      if (blocked) return false;

      // Also check the destination for movement.
      if (actor && !actor.isCombatBot) {
        if (this.isPointBlocked(b)) return false;
      }

      return true;
    }

    return true;
  }

  // ------------------------------------
  // CAMERA COLLISION
  // ------------------------------------

  cameraCollisionTest(origin, desiredPosition) {
    if (!origin?.isVector3 || !desiredPosition?.isVector3) {
      return desiredPosition;
    }

    const direction = desiredPosition.clone().sub(origin);
    const distance = direction.length();

    if (distance <= 0.01) return desiredPosition;

    direction.normalize();

    const steps = Math.ceil(distance / 0.25);

    for (let i = 1; i <= steps; i++) {
      const point = origin.clone().addScaledVector(
        direction,
        (distance * i) / steps
      );

      if (this.isPointBlocked(point, 0.3)) {
        return origin.clone().addScaledVector(
          direction,
          Math.max(0, (distance * (i - 1)) / steps)
        );
      }
    }

    return desiredPosition;
  }

  // ------------------------------------
  // MAP INFORMATION
  // ------------------------------------

  getMapInfo() {
    return {
      name: this.currentMap,
      theme: this.currentLayout?.theme || "unknown",
      size: this.mapSize,
      coverCount: this.coverPoints.length,
      buildingCount: this.currentLayout?.buildings.length || 0
    };
  }

  // ------------------------------------
  // CLEANUP
  // ------------------------------------

  clear() {
    if (this.mapGroup.parent) {
      this.mapGroup.parent.remove(this.mapGroup);
    }

    this.mapGroup.clear();

    this.coverPoints = [];
    this.collisionBoxes = [];

    this.currentMap = null;
    this.currentLayout = null;
    this.loaded = false;
  }

  dispose() {
    this.clear();
  }
}

export { MAP_LAYOUTS, MAP_SIZE };

export default MapSystem;
