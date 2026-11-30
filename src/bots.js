
import * as THREE from "three";
import { GAME_CONFIG, TEAM_COLORS } from "./config.js";

const AI_STATES = {
  IDLE: "idle",
  PATROL: "patrol",
  SEARCH: "search",
  ATTACK: "attack",
  COVER: "cover",
  RELOAD: "reload",
  DEAD: "dead"
};

const AI_SETTINGS = {
  detectionRange: 100,
  attackRange: 65,
  loseTargetRange: 125,
  coverHealthThreshold: 0.35,
  coverSearchRange: 35,
  accuracy: 0.72,
  reactionTime: 0.45,
  patrolRadius: 35,
  movementSpeed: 3.8,
  sprintSpeed: 6.2,
  reloadDuration: 2.4,
  fireInterval: 0.3,
  aimVariation: 0.035,
  obstacleCheckDistance: 2.5
};

export class CombatBotAI {
  constructor({
    characters,
    scene,
    weaponSystem = null,
    player = null,
    collisionTest = null,
    coverPoints = []
  }) {
    this.characters = characters;
    this.scene = scene;
    this.weaponSystem = weaponSystem;
    this.player = player;
    this.collisionTest = collisionTest;
    this.coverPoints = coverPoints;

    this.bots = [];
    this.targets = [];

    this.time = 0;
    this.enabled = true;

    this.raycaster = new THREE.Raycaster();

    this.tempVector = new THREE.Vector3();
    this.tempDirection = new THREE.Vector3();

    this.initializeBots();
  }

  // ------------------------------------
  // INITIALIZE BOTS
  // ------------------------------------

  initializeBots() {
    const allBots = this.characters?.combatBots || [];

    this.bots = allBots.map((bot, index) => {
      bot.team = bot.team || (
        index < GAME_CONFIG.battle.blueBots
          ? "blue"
          : "red"
      );

      bot.health = bot.health ?? 150;
      bot.maxHealth = bot.maxHealth ?? 150;

      bot.ai = {
        state: AI_STATES.PATROL,
        target: null,
        lastKnownPosition: null,
        reactionTimer: Math.random() * 1.5,
        fireTimer: Math.random(),
        reloadTimer: 0,
        patrolTimer: Math.random() * 3,
        destination: null,
        cover: null,
        accuracy: AI_SETTINGS.accuracy *
          (0.75 + Math.random() * 0.25),
        weapon: this.createBotWeapon(),
        eliminated: false,
        kills: 0
      };

      bot.takeDamage = (damage, attacker) => {
        this.damageBot(bot, damage, attacker);
      };

      bot.group.traverse((object) => {
        if (object.isMesh) {
          object.userData.character = bot;
        }
      });

      return bot;
    });
  }

  createBotWeapon() {
    return {
      damage: 20 + Math.random() * 20,
      fireRate: 0.15 + Math.random() * 0.2,
      range: 100 + Math.random() * 100,
      magazine: 30,
      ammo: 30,
      reserveAmmo: 120,
      reloadDuration: AI_SETTINGS.reloadDuration
    };
  }

  // ------------------------------------
  // CHARACTER POSITION
  // ------------------------------------

  getPosition(character) {
    const object =
      character.group ||
      character.model ||
      character.object;

    return object ? object.position : new THREE.Vector3();
  }

  distanceBetween(a, b) {
    return this.getPosition(a).distanceTo(
      this.getPosition(b)
    );
  }

  // ------------------------------------
  // FIND VALID TARGETS
  // ------------------------------------

  getLivingCharacters() {
    const livingBots = this.bots.filter(
      bot =>
        !bot.ai.eliminated &&
        bot.health > 0
    );

    const livingPlayer =
      this.player &&
      this.player.health > 0
        ? [this.player]
        : [];

    return [...livingBots, ...livingPlayer];
  }

  findTarget(bot) {
    const enemies = this.getLivingCharacters().filter(
      candidate =>
        candidate !== bot &&
        candidate.team !== bot.team
    );

    let bestTarget = null;
    let shortestDistance = AI_SETTINGS.detectionRange;

    for (const enemy of enemies) {
      const distance = this.distanceBetween(bot, enemy);

      if (distance < shortestDistance) {
        if (!this.hasLineOfSight(bot, enemy)) continue;

        shortestDistance = distance;
        bestTarget = enemy;
      }
    }

    return bestTarget;
  }

  hasLineOfSight(bot, target) {
    const start = this.getPosition(bot).clone();
    const end = this.getPosition(target).clone();

    start.y += 1.45;
    end.y += 1.3;

    const direction = end.clone().sub(start);
    const distance = direction.length();

    direction.normalize();

    if (this.collisionTest) {
      return this.collisionTest(
        start,
        end,
        bot,
        target
      ) !== false;
    }

    // Without collision geometry, assume visible.
    return distance > 0;
  }

  // ------------------------------------
  // DAMAGE AND ELIMINATION
  // ------------------------------------

  damageBot(bot, damage, attacker = null) {
    if (bot.ai.eliminated) return;

    bot.health = Math.max(
      0,
      bot.health - damage
    );

    bot.ai.lastKnownPosition = attacker
      ? this.getPosition(attacker).clone()
      : bot.ai.lastKnownPosition;

    if (bot.health <= 0) {
      this.eliminateBot(bot, attacker);
    } else if (bot.health / bot.maxHealth <
               AI_SETTINGS.coverHealthThreshold) {
      bot.ai.state = AI_STATES.COVER;
    } else {
      bot.ai.state = AI_STATES.SEARCH;
    }
  }

  eliminateBot(bot, attacker) {
    if (bot.ai.eliminated) return;

    bot.ai.eliminated = true;
    bot.ai.state = AI_STATES.DEAD;
    bot.health = 0;

    bot.isAlive = false;

    if (attacker) {
      attacker.kills = (attacker.kills || 0) + 1;

      if (attacker.ai) {
        attacker.ai.kills++;
      }
    }

    if (this.characters?.setMovementState) {
      this.characters.setMovementState(bot, "death");
    }

    // Disable targeting and movement.
    bot.ai.target = null;
    bot.ai.destination = null;
  }

  // ------------------------------------
  // PATROL
  // ------------------------------------

  choosePatrolDestination(bot) {
    const position = this.getPosition(bot);

    const angle = Math.random() * Math.PI * 2;
    const distance = 10 + Math.random() *
      AI_SETTINGS.patrolRadius;

    bot.ai.destination = new THREE.Vector3(
      position.x + Math.cos(angle) * distance,
      position.y,
      position.z + Math.sin(angle) * distance
    );

    bot.ai.patrolTimer = 3 + Math.random() * 5;
  }

  // ------------------------------------
  // COVER SYSTEM
  // ------------------------------------

  findCover(bot, enemy) {
    if (!this.coverPoints.length) return null;

    const botPosition = this.getPosition(bot);

    let bestCover = null;
    let bestScore = -Infinity;

    for (const point of this.coverPoints) {
      const position = point.position || point;

      const distance = botPosition.distanceTo(position);

      if (distance > AI_SETTINGS.coverSearchRange) {
        continue;
      }

      let score = -distance;

      if (enemy) {
        const enemyPosition = this.getPosition(enemy);

        const enemyDistance =
          enemyPosition.distanceTo(position);

        score += enemyDistance * 0.5;

        if (this.collisionTest) {
          const blocked = this.collisionTest(
            enemyPosition,
            position,
            enemy,
            bot
          ) === false;

          if (blocked) score += 20;
        }
      }

      if (score > bestScore) {
        bestScore = score;
        bestCover = position.clone
          ? position.clone()
          : new THREE.Vector3(
              position.x,
              position.y || 0,
              position.z
            );
      }
    }

    return bestCover;
  }

  // ------------------------------------
  // MOVEMENT
  // ------------------------------------

  moveBot(bot, destination, speed, deltaTime) {
    if (!destination) return;

    const position = this.getPosition(bot);

    this.tempDirection
      .copy(destination)
      .sub(position);

    this.tempDirection.y = 0;

    const distance = this.tempDirection.length();

    if (distance < 0.8) return;

    this.tempDirection.normalize();

    const movement = this.tempDirection.clone().multiplyScalar(
      speed * deltaTime
    );

    const nextPosition = position.clone().add(movement);

    if (
      !this.collisionTest ||
      this.collisionTest(
        position,
        nextPosition,
        bot
      ) !== false
    ) {
      position.copy(nextPosition);
    } else {
      // Try an alternate direction instead of getting stuck.
      const alternate = new THREE.Vector3(
        -this.tempDirection.z,
        0,
        this.tempDirection.x
      );

      const alternatePosition = position.clone().add(
        alternate.multiplyScalar(speed * deltaTime)
      );

      if (
        !this.collisionTest ||
        this.collisionTest(
          position,
          alternatePosition,
          bot
        ) !== false
      ) {
        position.copy(alternatePosition);
      } else {
        this.choosePatrolDestination(bot);
      }
    }

    const angle = Math.atan2(
      this.tempDirection.x,
      this.tempDirection.z
    );

    const object = bot.group;

    const targetRotation = new THREE.Quaternion()
      .setFromAxisAngle(
        new THREE.Vector3(0, 1, 0),
        angle
      );

    object.quaternion.slerp(
      targetRotation,
      Math.min(1, deltaTime * 7)
    );
  }

  // ------------------------------------
  // AIMING
  // ------------------------------------

  aimAt(bot, target, deltaTime) {
    const position = this.getPosition(bot);
    const targetPosition = this.getPosition(target);

    const direction = targetPosition.clone().sub(position);

    direction.y = 0;

    if (direction.lengthSq() === 0) return;

    direction.normalize();

    const angle = Math.atan2(
      direction.x,
      direction.z
    );

    const rotation = new THREE.Quaternion()
      .setFromAxisAngle(
        new THREE.Vector3(0, 1, 0),
        angle
      );

    bot.group.quaternion.slerp(
      rotation,
      Math.min(1, deltaTime * 10)
    );
  }

  // ------------------------------------
  // BOT SHOOTING
  // ------------------------------------

  shoot(bot, target) {
    const weapon = bot.ai.weapon;

    if (weapon.ammo <= 0) {
      bot.ai.state = AI_STATES.RELOAD;
      bot.ai.reloadTimer = weapon.reloadDuration;
      return;
    }

    const targetPosition = this.getPosition(target).clone();
    targetPosition.y += 1.3;

    const botPosition = this.getPosition(bot).clone();
    botPosition.y += 1.45;

    const distance = botPosition.distanceTo(targetPosition);

    if (distance > weapon.range) return;

    if (!this.hasLineOfSight(bot, target)) return;

    weapon.ammo--;

    const accuracy = bot.ai.accuracy;

    if (Math.random() > accuracy) return;

    // Accuracy decreases with distance.
    const distancePenalty = Math.min(
      0.65,
      distance / weapon.range
    );

    const finalAccuracy = accuracy * (1 - distancePenalty * 0.4);

    if (Math.random() > finalAccuracy) return;

    const damage = weapon.damage * (
      0.85 + Math.random() * 0.3
    );

    if (typeof target.takeDamage === "function") {
      target.takeDamage(damage, bot);
    } else if (typeof target.health === "number") {
      target.health = Math.max(
        0,
        target.health - damage
      );
    }

    bot.lastShot = this.time;
  }

  // ------------------------------------
  // RELOAD
  // ------------------------------------

  updateReload(bot, deltaTime) {
    bot.ai.reloadTimer -= deltaTime;

    if (bot.ai.reloadTimer <= 0) {
      const weapon = bot.ai.weapon;

      const amount = Math.min(
        weapon.magazine,
        weapon.reserveAmmo
      );

      weapon.ammo = amount;
      weapon.reserveAmmo -= amount;

      bot.ai.state = AI_STATES.ATTACK;
    }
  }

  // ------------------------------------
  // MAIN BOT AI
  // ------------------------------------

  updateBot(bot, deltaTime) {
    if (bot.ai.eliminated) return;

    const ai = bot.ai;

    if (ai.state === AI_STATES.RELOAD) {
      this.updateReload(bot, deltaTime);
      return;
    }

    ai.reactionTimer -= deltaTime;
    ai.fireTimer -= deltaTime;

    // Search for enemies.
    if (!ai.target || ai.target.health <= 0) {
      ai.target = this.findTarget(bot);
    } else {
      const distance = this.distanceBetween(bot, ai.target);

      if (
        distance > AI_SETTINGS.loseTargetRange ||
        ai.target.health <= 0 ||
        ai.target.team === bot.team
      ) {
        ai.target = this.findTarget(bot);
      }
    }

    const target = ai.target;

    // No enemy visible: patrol or search.
    if (!target) {
      if (!ai.destination || ai.patrolTimer <= 0) {
        this.choosePatrolDestination(bot);
      }

      ai.patrolTimer -= deltaTime;

      ai.state = AI_STATES.PATROL;

      this.moveBot(
        bot,
        ai.destination,
        AI_SETTINGS.movementSpeed,
        deltaTime
      );

      return;
    }

    const distance = this.distanceBetween(bot, target);

    // Seek cover if health is low.
    if (
      bot.health / bot.maxHealth <
      AI_SETTINGS.coverHealthThreshold
    ) {
      ai.state = AI_STATES.COVER;

      if (!ai.cover) {
        ai.cover = this.findCover(bot, target);
      }

      if (ai.cover) {
        this.moveBot(
          bot,
          ai.cover,
          AI_SETTINGS.sprintSpeed,
          deltaTime
        );

        if (
          this.getPosition(bot).distanceTo(ai.cover) < 2
        ) {
          ai.target = null;
          ai.cover = null;
          ai.state = AI_STATES.SEARCH;
        }
      } else {
        this.moveBot(
          bot,
          this.getPosition(bot).clone().add(
            this.getPosition(bot).clone()
              .sub(this.getPosition(target))
              .normalize()
              .multiplyScalar(10)
          ),
          AI_SETTINGS.movementSpeed,
          deltaTime
        );
      }

      return;
    }

    // Close distance to enemy.
    if (distance > AI_SETTINGS.attackRange) {
      ai.state = AI_STATES.ATTACK;

      this.moveBot(
        bot,
        this.getPosition(target),
        AI_SETTINGS.sprintSpeed,
        deltaTime
      );

      return;
    }

    // Attack.
    ai.state = AI_STATES.ATTACK;

    this.aimAt(bot, target, deltaTime);

    if (ai.reactionTimer <= 0 && ai.fireTimer <= 0) {
      this.shoot(bot, target);

      ai.fireTimer = ai.weapon.fireRate;
    }
  }

  // ------------------------------------
  // GLOBAL UPDATE
  // ------------------------------------

  update(deltaTime) {
    if (!this.enabled) return;

    const dt = Math.min(deltaTime, 0.05);

    this.time += dt;

    for (const bot of this.bots) {
      this.updateBot(bot, dt);
    }
  }

  // ------------------------------------
  // TEAM INFORMATION
  // ------------------------------------

  getTeamScore() {
    let blueKills = 0;
    let redKills = 0;

    for (const bot of this.bots) {
      if (bot.ai.eliminated) {
        continue;
      }
    }

    return {
      blueKills,
      redKills
    };
  }

  getAliveCount(team) {
    return this.bots.filter(
      bot =>
        bot.team === team &&
        !bot.ai.eliminated
    ).length;
  }

  getTeamBots(team) {
    return this.bots.filter(
      bot => bot.team === team
    );
  }

  // ------------------------------------
  // RESET
  // ------------------------------------

  reset() {
    for (const bot of this.bots) {
      bot.health = bot.maxHealth;
      bot.ai.eliminated = false;
      bot.ai.state = AI_STATES.PATROL;
      bot.ai.target = null;
      bot.ai.cover = null;
      bot.ai.destination = null;
      bot.ai.weapon.ammo = bot.ai.weapon.magazine;
      bot.ai.weapon.reserveAmmo = 120;
      bot.visible = true;
    }

    this.time = 0;
    this.enabled = true;
  }

  dispose() {
    this.enabled = false;
    this.bots.length = 0;
    this.targets.length = 0;
  }
}

export { AI_STATES, AI_SETTINGS };

export default CombatBotAI;
