
import * as THREE from "three";
import { GAME_CONFIG, WEAPON_CATEGORIES } from "./config.js";

const STORAGE_KEY = "krithik_tps_weapon_data";

const WEAPON_PREFIXES = [
  "Shadow", "Viper", "Phantom", "Titan", "Raptor",
  "Spectre", "Predator", "Falcon", "Raven", "Storm",
  "Sentinel", "Reaper", "Havoc", "Wraith", "Thunder",
  "Nightfall", "Vanguard", "Onyx", "Tempest", "Apex"
];

const WEAPON_SUFFIXES = [
  "MK-I", "MK-II", "MK-III", "X", "Pro",
  "Elite", "Ultra", "Tactical", "Advanced", "Prime"
];

const CATEGORY_SETTINGS = {
  "Assault Rifles": {
    baseDamage: 25,
    basePrice: 500,
    fireRate: 0.12,
    magazine: 30,
    range: 180
  },
  "Submachine Guns": {
    baseDamage: 17,
    basePrice: 350,
    fireRate: 0.075,
    magazine: 35,
    range: 100
  },
  "Sniper Rifles": {
    baseDamage: 90,
    basePrice: 1800,
    fireRate: 1.2,
    magazine: 5,
    range: 400
  },
  "Shotguns": {
    baseDamage: 12,
    basePrice: 700,
    fireRate: 0.8,
    magazine: 8,
    range: 35
  },
  "Light Machine Guns": {
    baseDamage: 30,
    basePrice: 1200,
    fireRate: 0.15,
    magazine: 75,
    range: 200
  },
  "Pistols": {
    baseDamage: 22,
    basePrice: 150,
    fireRate: 0.25,
    magazine: 15,
    range: 80
  },
  "Marksman Rifles": {
    baseDamage: 55,
    basePrice: 1400,
    fireRate: 0.35,
    magazine: 12,
    range: 250
  }
};

export class WeaponSystem {
  constructor({
    player,
    camera,
    scene,
    onWeaponChanged = null,
    onAmmoChanged = null,
    onShot = null,
    onPurchase = null
  }) {
    this.player = player;
    this.camera = camera;
    this.scene = scene;

    this.onWeaponChanged = onWeaponChanged;
    this.onAmmoChanged = onAmmoChanged;
    this.onShot = onShot;
    this.onPurchase = onPurchase;

    this.catalog = this.generateCatalog();

    this.ownedWeapons = [];
    this.equippedWeaponId = null;

    this.cash = GAME_CONFIG.player.startingCash;

    this.ammo = 0;
    this.reserveAmmo = 0;
    this.isReloading = false;
    this.isFiring = false;

    this.lastShotTime = 0;
    this.reloadTimer = 0;

    this.raycaster = new THREE.Raycaster();
    this.raycaster.far = 500;

    this.hitObjects = [];

    this.loadSavedData();
    this.ensureStartingWeapon();
  }

  // ------------------------------------
  // GENERATE 1000 WEAPONS
  // ------------------------------------

  generateCatalog() {
    const weapons = [];

    for (let i = 0; i < 1000; i++) {
      const categoryIndex =
        i % WEAPON_CATEGORIES.length;

      const category = WEAPON_CATEGORIES[categoryIndex];
      const settings = CATEGORY_SETTINGS[category];

      const tier = Math.floor(i / 20);
      const prefix =
        WEAPON_PREFIXES[
          Math.floor(i / 7) % WEAPON_PREFIXES.length
        ];

      const suffix =
        WEAPON_SUFFIXES[
          i % WEAPON_SUFFIXES.length
        ];

      const progression = 1 + tier * 0.085;

      const damage = Math.round(
        settings.baseDamage * progression
      );

      const price = Math.round(
        settings.basePrice * Math.pow(1.075, tier)
      );

      weapons.push({
        id: `weapon-${i + 1}`,
        name: `${prefix} ${category.slice(0, -1)} ${suffix} ${i + 1}`,
        category,
        damage,
        price,
        fireRate: settings.fireRate,
        magazine: settings.magazine,
        range: settings.range,
        tier,
        index: i,
        ammoType: category,
        owned: false
      });
    }

    // Sort the shop from cheapest to most expensive.
    weapons.sort((a, b) => a.price - b.price);

    return weapons;
  }

  // ------------------------------------
  // SAVE AND LOAD
  // ------------------------------------

  loadSavedData() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);

      if (!saved) return;

      const data = JSON.parse(saved);

      if (typeof data.cash === "number") {
        this.cash = Math.max(0, data.cash);
      }

      if (Array.isArray(data.ownedWeapons)) {
        this.ownedWeapons = data.ownedWeapons.filter(
          id => this.catalog.some(weapon => weapon.id === id)
        );
      }

      if (
        typeof data.equippedWeaponId === "string" &&
        this.ownedWeapons.includes(data.equippedWeaponId)
      ) {
        this.equippedWeaponId = data.equippedWeaponId;
      }
    } catch (error) {
      console.warn("Could not load weapon save:", error);
    }
  }

  saveData() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          cash: this.cash,
          ownedWeapons: this.ownedWeapons,
          equippedWeaponId: this.equippedWeaponId
        })
      );
    } catch (error) {
      console.warn("Could not save weapon data:", error);
    }
  }

  // ------------------------------------
  // STARTING WEAPON
  // ------------------------------------

  ensureStartingWeapon() {
    if (this.ownedWeapons.length === 0) {
      const starter = this.catalog.find(
        weapon => weapon.category === "Assault Rifles"
      );

      this.ownedWeapons.push(starter.id);
      this.equippedWeaponId = starter.id;
    }

    if (!this.equippedWeaponId) {
      this.equippedWeaponId = this.ownedWeapons[0];
    }

    this.equipWeapon(this.equippedWeaponId);
    this.saveData();
  }

  // ------------------------------------
  // GET WEAPON INFORMATION
  // ------------------------------------

  getWeapon(id) {
    return this.catalog.find(
      weapon => weapon.id === id
    ) || null;
  }

  getEquippedWeapon() {
    return this.getWeapon(this.equippedWeaponId);
  }

  getWeaponsByCategory(category) {
    return this.catalog.filter(
      weapon => weapon.category === category
    );
  }

  getShopWeapons({
    category = null,
    search = "",
    page = 0,
    pageSize = 30
  } = {}) {
    let results = this.catalog;

    if (category) {
      results = results.filter(
        weapon => weapon.category === category
      );
    }

    if (search.trim()) {
      const query = search.toLowerCase();

      results = results.filter(
        weapon =>
          weapon.name.toLowerCase().includes(query) ||
          weapon.category.toLowerCase().includes(query)
      );
    }

    const start = Math.max(0, page) * pageSize;

    return {
      total: results.length,
      page,
      pageSize,
      weapons: results.slice(start, start + pageSize)
    };
  }

  // ------------------------------------
  // PURCHASING
  // ------------------------------------

  purchaseWeapon(id) {
    const weapon = this.getWeapon(id);

    if (!weapon) {
      return {
        success: false,
        reason: "Weapon not found."
      };
    }

    if (this.ownedWeapons.includes(id)) {
      return {
        success: false,
        reason: "You already own this weapon."
      };
    }

    if (this.cash < weapon.price) {
      return {
        success: false,
        reason: "Not enough money."
      };
    }

    this.cash -= weapon.price;
    this.ownedWeapons.push(id);

    this.equipWeapon(id);
    this.saveData();

    if (this.onPurchase) {
      this.onPurchase(weapon, this.cash);
    }

    return {
      success: true,
      weapon,
      remainingCash: this.cash
    };
  }

  // ------------------------------------
  // EQUIPPING
  // ------------------------------------

  equipWeapon(id) {
    if (!this.ownedWeapons.includes(id)) {
      return false;
    }

    const weapon = this.getWeapon(id);

    if (!weapon) return false;

    this.equippedWeaponId = id;

    this.ammo = weapon.magazine;
    this.reserveAmmo = weapon.magazine * 4;

    this.isReloading = false;
    this.isFiring = false;

    this.saveData();

    if (this.onWeaponChanged) {
      this.onWeaponChanged(weapon);
    }

    this.notifyAmmo();

    return true;
  }

  // ------------------------------------
  // AMMUNITION
  // ------------------------------------

  notifyAmmo() {
    if (!this.onAmmoChanged) return;

    this.onAmmoChanged({
      magazine: this.ammo,
      reserve: this.reserveAmmo,
      reloading: this.isReloading
    });
  }

  // ------------------------------------
  // RELOADING
  // ------------------------------------

  reload() {
    const weapon = this.getEquippedWeapon();

    if (!weapon) return false;
    if (this.isReloading) return false;
    if (this.ammo >= weapon.magazine) return false;
    if (this.reserveAmmo <= 0) return false;

    this.isReloading = true;
    this.reloadTimer = GAME_CONFIG.weapons.reloadTime;

    this.notifyAmmo();

    return true;
  }

  updateReload(deltaTime) {
    if (!this.isReloading) return;

    this.reloadTimer -= deltaTime;

    if (this.reloadTimer <= 0) {
      const weapon = this.getEquippedWeapon();

      if (!weapon) {
        this.isReloading = false;
        return;
      }

      const needed = weapon.magazine - this.ammo;
      const transferred = Math.min(
        needed,
        this.reserveAmmo
      );

      this.ammo += transferred;
      this.reserveAmmo -= transferred;

      this.isReloading = false;

      this.notifyAmmo();
    }
  }

  // ------------------------------------
  // FIRE
  // ------------------------------------

  fire(targetObjects = []) {
    const weapon = this.getEquippedWeapon();

    if (!weapon) return false;
    if (this.isReloading) return false;
    if (this.ammo <= 0) {
      this.reload();
      return false;
    }

    const now = performance.now() / 1000;

    if (now - this.lastShotTime < weapon.fireRate) {
      return false;
    }

    this.lastShotTime = now;
    this.ammo--;

    this.isFiring = true;

    const result = this.performHitscan(
      weapon,
      targetObjects
    );

    if (this.onShot) {
      this.onShot({
        weapon,
        result,
        ammo: this.ammo
      });
    }

    this.notifyAmmo();

    if (this.ammo === 0) {
      this.reload();
    }

    return result || true;
  }

  // ------------------------------------
  // HIT DETECTION
  // ------------------------------------

  performHitscan(weapon, targetObjects) {
    if (!this.camera) return null;

    const origin = new THREE.Vector3();
    const direction = new THREE.Vector3();

    this.camera.getWorldPosition(origin);
    this.camera.getWorldDirection(direction);

    // Slightly randomize shotgun pellets.
    const pelletCount =
      weapon.category === "Shotguns" ? 8 : 1;

    const hits = [];

    for (let i = 0; i < pelletCount; i++) {
      const shotDirection = direction.clone();

      if (pelletCount > 1) {
        shotDirection.x += (Math.random() - 0.5) * 0.12;
        shotDirection.y += (Math.random() - 0.5) * 0.12;
        shotDirection.z += (Math.random() - 0.5) * 0.12;
        shotDirection.normalize();
      }

      this.raycaster.set(origin, shotDirection);
      this.raycaster.far = weapon.range;

      const intersections =
        this.raycaster.intersectObjects(
          targetObjects,
          true
        );

      if (intersections.length === 0) continue;

      const hit = intersections[0];

      const character = this.findCharacter(hit.object);

      if (!character) continue;

      // Prevent friendly fire.
      if (
        character.team &&
        this.player.team &&
        character.team === this.player.team
      ) {
        continue;
      }

      const damage =
        pelletCount > 1
          ? weapon.damage
          : weapon.damage;

      if (typeof character.takeDamage === "function") {
        character.takeDamage(damage, this.player);
      } else if (typeof character.health === "number") {
        character.health = Math.max(
          0,
          character.health - damage
        );
      }

      hits.push({
        character,
        object: hit.object,
        point: hit.point.clone(),
        damage
      });
    }

    return hits;
  }

  findCharacter(object) {
    let current = object;

    while (current) {
      if (current.userData?.character) {
        return current.userData.character;
      }

      if (current.userData?.gameCharacter) {
        return current.userData.gameCharacter;
      }

      if (current.userData?.ownerCharacter) {
        return current.userData.ownerCharacter;
      }

      current = current.parent;
    }

    return null;
  }

  // ------------------------------------
  // CASH AND REWARDS
  // ------------------------------------

  addCash(amount) {
    if (!Number.isFinite(amount) || amount <= 0) return;

    this.cash += Math.floor(amount);

    this.saveData();
  }

  rewardForWinning() {
    this.addCash(
      GAME_CONFIG.battle.rewardForWinning
    );
  }

  // ------------------------------------
  // MAIN UPDATE
  // ------------------------------------

  update(deltaTime) {
    this.updateReload(deltaTime);
  }

  // ------------------------------------
  // RESET / CLEANUP
  // ------------------------------------

  resetCombatState() {
    this.isFiring = false;
    this.isReloading = false;
    this.lastShotTime = 0;

    const weapon = this.getEquippedWeapon();

    if (weapon) {
      this.ammo = weapon.magazine;
      this.reserveAmmo = weapon.magazine * 4;
      this.notifyAmmo();
    }
  }

  dispose() {
    this.isFiring = false;
    this.isReloading = false;
    this.hitObjects.length = 0;
  }
}

export default WeaponSystem;
