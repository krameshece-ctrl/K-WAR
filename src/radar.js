
import * as THREE from "three";
import { TEAM_COLORS } from "./config.js";

export class RadarSystem {
  constructor({
    player,
    bots = [],
    mapSystem = null,
    radarCanvas = document.getElementById("radar"),
    mapCanvas = document.getElementById("map")
  }) {
    this.player = player;
    this.bots = bots;
    this.mapSystem = mapSystem;

    this.radarCanvas = radarCanvas;
    this.mapCanvas = mapCanvas;

    this.radarContext = radarCanvas?.getContext("2d");
    this.mapContext = mapCanvas?.getContext("2d");

    this.radarRange = 85;
    this.radarRadius = 105;

    this.playerColor = "#ffffff";
    this.blueColor = "#168cff";
    this.redColor = "#ff3434";

    this.backgroundColor = "rgba(5, 12, 18, 0.88)";
    this.gridColor = "rgba(255,255,255,0.13)";

    this.mapSize = 180;

    this.lastMapName = null;

    this.resizeCanvases();
    this.setupResize();
  }

  // ------------------------------------
  // GET CHARACTER POSITION
  // ------------------------------------

  getPosition(character) {
    const object =
      character?.group ||
      character?.model ||
      character?.object ||
      character;

    return object?.position || new THREE.Vector3();
  }

  getPlayerRotation() {
    const object =
      this.player?.group ||
      this.player?.model ||
      this.player?.object ||
      this.player;

    return object?.rotation?.y || 0;
  }

  // ------------------------------------
  // CANVAS SIZE
  // ------------------------------------

  resizeCanvases() {
    if (this.radarCanvas) {
      this.radarCanvas.width = 220;
      this.radarCanvas.height = 220;
    }

    if (this.mapCanvas) {
      this.mapCanvas.width = 600;
      this.mapCanvas.height = 600;
    }
  }

  setupResize() {
    this.onResize = () => {
      this.resizeCanvases();
    };

    window.addEventListener("resize", this.onResize);
  }

  // ------------------------------------
  // RADAR BACKGROUND
  // ------------------------------------

  drawRadarBackground(ctx, width, height) {
    ctx.clearRect(0, 0, width, height);

    ctx.fillStyle = this.backgroundColor;
    ctx.fillRect(0, 0, width, height);

    const centerX = width / 2;
    const centerY = height / 2;

    ctx.strokeStyle = this.gridColor;
    ctx.lineWidth = 1;

    // Radar range circles.
    for (let i = 1; i <= 3; i++) {
      ctx.beginPath();

      ctx.arc(
        centerX,
        centerY,
        (this.radarRadius * i) / 3,
        0,
        Math.PI * 2
      );

      ctx.stroke();
    }

    // Horizontal and vertical guides.
    ctx.beginPath();
    ctx.moveTo(centerX, 0);
    ctx.lineTo(centerX, height);
    ctx.moveTo(0, centerY);
    ctx.lineTo(width, centerY);
    ctx.stroke();

    // Radar border.
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.arc(
      centerX,
      centerY,
      this.radarRadius,
      0,
      Math.PI * 2
    );

    ctx.stroke();
  }

  // ------------------------------------
  // CONVERT WORLD POSITION TO RADAR
  // ------------------------------------

  worldToRadar(position, playerPosition) {
    const scale = this.radarRadius / this.radarRange;

    const dx = position.x - playerPosition.x;
    const dz = position.z - playerPosition.z;

    const rotation = -this.getPlayerRotation();

    const rotatedX =
      dx * Math.cos(rotation) -
      dz * Math.sin(rotation);

    const rotatedZ =
      dx * Math.sin(rotation) +
      dz * Math.cos(rotation);

    const center = this.radarCanvas.width / 2;

    return {
      x: center + rotatedX * scale,
      y: center + rotatedZ * scale
    };
  }

  // ------------------------------------
  // DRAW PLAYER TRIANGLE
  // ------------------------------------

  drawPlayer(ctx, x, y) {
    const rotation = this.getPlayerRotation();

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-rotation);

    ctx.fillStyle = this.playerColor;
    ctx.strokeStyle = "#111820";
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(-8, 8);
    ctx.lineTo(0, 5);
    ctx.lineTo(8, 8);
    ctx.closePath();

    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  // ------------------------------------
  // DRAW BOT MARKERS
  // ------------------------------------

  drawBot(ctx, x, y, team) {
    const size = 6;

    ctx.fillStyle =
      team === "blue"
        ? this.blueColor
        : this.redColor;

    ctx.strokeStyle = "rgba(0,0,0,0.8)";
    ctx.lineWidth = 1.5;

    ctx.fillRect(
      x - size / 2,
      y - size / 2,
      size,
      size
    );

    ctx.strokeRect(
      x - size / 2,
      y - size / 2,
      size,
      size
    );
  }

  // ------------------------------------
  // DRAW RADAR
  // ------------------------------------

  drawRadar() {
    if (
      !this.radarCanvas ||
      !this.radarContext ||
      !this.player
    ) {
      return;
    }

    const ctx = this.radarContext;
    const width = this.radarCanvas.width;
    const height = this.radarCanvas.height;

    this.drawRadarBackground(ctx, width, height);

    const playerPosition = this.getPosition(this.player);

    const centerX = width / 2;
    const centerY = height / 2;

    // Draw bots.
    for (const bot of this.bots) {
      if (!bot || bot.health <= 0 || bot.ai?.eliminated) {
        continue;
      }

      const position = this.getPosition(bot);

      const marker = this.worldToRadar(
        position,
        playerPosition
      );

      const dx = marker.x - centerX;
      const dy = marker.y - centerY;

      // Hide bots outside the radar range.
      if (
        dx * dx + dy * dy >
        this.radarRadius * this.radarRadius
      ) {
        continue;
      }

      this.drawBot(
        ctx,
        marker.x,
        marker.y,
        bot.team
      );
    }

    // Player always remains in the center.
    this.drawPlayer(
      ctx,
      centerX,
      centerY
    );

    // Small radar heading label.
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    ctx.font = "bold 10px Arial";
    ctx.textAlign = "center";
    ctx.fillText("RADAR", centerX, 13);
  }

  // ------------------------------------
  // FULL MAP BACKGROUND
  // ------------------------------------

  drawFullMapBackground(ctx, width, height) {
    ctx.clearRect(0, 0, width, height);

    ctx.fillStyle = "#202a2d";
    ctx.fillRect(0, 0, width, height);

    const padding = 30;

    ctx.strokeStyle = "#8d989b";
    ctx.lineWidth = 3;

    ctx.strokeRect(
      padding,
      padding,
      width - padding * 2,
      height - padding * 2
    );

    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    ctx.lineWidth = 1;

    for (let i = 1; i < 6; i++) {
      const x = padding +
        (width - padding * 2) * i / 6;

      const y = padding +
        (height - padding * 2) * i / 6;

      ctx.beginPath();
      ctx.moveTo(x, padding);
      ctx.lineTo(x, height - padding);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(padding, y);
      ctx.lineTo(width - padding, y);
      ctx.stroke();
    }
  }

  // ------------------------------------
  // MAP COORDINATES
  // ------------------------------------

  worldToMap(position, width, height) {
    const padding = 30;
    const usableWidth = width - padding * 2;
    const usableHeight = height - padding * 2;

    const half = this.mapSize / 2;

    return {
      x: padding +
        ((position.x + half) / this.mapSize) * usableWidth,

      y: padding +
        ((position.z + half) / this.mapSize) * usableHeight
    };
  }

  // ------------------------------------
  // DRAW BUILDINGS
  // ------------------------------------

  drawMapBuildings(ctx, width, height) {
    const layout = this.mapSystem?.currentLayout;

    if (!layout) return;

    for (const building of layout.buildings) {
      const [x, , z, buildingWidth, buildingDepth] =
        building;

      const center = this.worldToMap(
        new THREE.Vector3(x, 0, z),
        width,
        height
      );

      const scale =
        (width - 60) / this.mapSize;

      ctx.fillStyle = "#879092";
      ctx.strokeStyle = "#c0c9cb";
      ctx.lineWidth = 2;

      ctx.fillRect(
        center.x - buildingWidth * scale / 2,
        center.y - buildingDepth * scale / 2,
        buildingWidth * scale,
        buildingDepth * scale
      );

      ctx.strokeRect(
        center.x - buildingWidth * scale / 2,
        center.y - buildingDepth * scale / 2,
        buildingWidth * scale,
        buildingDepth * scale
      );
    }
  }

  // ------------------------------------
  // DRAW COVER LOCATIONS
  // ------------------------------------

  drawMapCover(ctx, width, height) {
    if (!this.mapSystem) return;

    ctx.fillStyle = "#c3a77c";

    for (const point of this.mapSystem.coverPoints) {
      const marker = this.worldToMap(
        point,
        width,
        height
      );

      ctx.fillRect(
        marker.x - 4,
        marker.y - 4,
        8,
        8
      );
    }
  }

  // ------------------------------------
  // DRAW FULL MAP
  // ------------------------------------

  drawFullMap() {
    if (!this.mapCanvas || !this.mapContext) {
      return;
    }

    const ctx = this.mapContext;
    const width = this.mapCanvas.width;
    const height = this.mapCanvas.height;

    this.drawFullMapBackground(ctx, width, height);

    // Only static environment information is shown.
    this.drawMapBuildings(ctx, width, height);
    this.drawMapCover(ctx, width, height);

    // Do not draw bots or their positions here.

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 17px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
      this.mapSystem?.currentMap || "BATTLE MAP",
      width / 2,
      20
    );
  }

  // ------------------------------------
  // MAIN UPDATE
  // ------------------------------------

  update() {
    this.drawRadar();
    this.drawFullMap();
  }

  // ------------------------------------
  // CHANGE BOT LIST
  // ------------------------------------

  setBots(bots) {
    this.bots = bots || [];
  }

  setPlayer(player) {
    this.player = player;
  }

  // ------------------------------------
  // CLEANUP
  // ------------------------------------

  dispose() {
    window.removeEventListener(
      "resize",
      this.onResize
    );
  }
}

export default RadarSystem;
