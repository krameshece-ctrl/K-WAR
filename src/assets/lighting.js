
import * as THREE from "three";

export class LightingSystem {
  constructor(scene, renderer) {
    this.scene = scene;
    this.renderer = renderer;

    this.lights = {};
    this.environment = null;
    this.pmremGenerator = null;
  }

  initialize(options = {}) {
    this.configureRenderer();
    this.createEnvironment();
    this.createAmbientLight(options);
    this.createSunLight(options);
    this.createFillLights();
    this.createAtmosphere();

    return this;
  }

  configureRenderer() {
    if (!this.renderer) return;

    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.renderer.physicallyCorrectLights = true;
  }

  createEnvironment() {
    const environmentScene = new THREE.Scene();

    const colors = [
      new THREE.Color("#101b30"),
      new THREE.Color("#596c85"),
      new THREE.Color("#c4b9a4")
    ];

    const skyGeometry = new THREE.SphereGeometry(
      500,
      32,
      24
    );

    const skyMaterial = new THREE.ShaderMaterial({
      uniforms: {
        topColor: { value: colors[0] },
        middleColor: { value: colors[1] },
        bottomColor: { value: colors[2] }
      },

      vertexShader: `
        varying vec3 vWorldPosition;

        void main() {
          vec4 worldPosition = modelMatrix * vec4(position, 1.0);
          vWorldPosition = worldPosition.xyz;

          gl_Position = projectionMatrix *
            modelViewMatrix * vec4(position, 1.0);
        }
      `,

      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 middleColor;
        uniform vec3 bottomColor;

        varying vec3 vWorldPosition;

        void main() {
          float h = normalize(vWorldPosition).y;

          vec3 color;

          if (h > 0.0) {
            color = mix(middleColor, topColor,
              smoothstep(0.0, 0.8, h));
          } else {
            color = mix(middleColor, bottomColor,
              smoothstep(0.0, -0.5, h));
          }

          gl_FragColor = vec4(color, 1.0);
        }
      `,

      side: THREE.BackSide,
      depthWrite: false
    });

    this.sky = new THREE.Mesh(
      skyGeometry,
      skyMaterial
    );

    this.sky.name = "CinematicSky";
    this.scene.add(this.sky);

    if (this.renderer) {
      this.pmremGenerator =
        new THREE.PMREMGenerator(this.renderer);

      this.pmremGenerator.compileEquirectangularShader();

      const environment = this.pmremGenerator.fromScene(
        environmentScene
      );

      this.environment = environment.texture;
      this.scene.environment = this.environment;
    }

    environmentScene.clear();
  }

  createAmbientLight(options = {}) {
    const ambient = new THREE.HemisphereLight(
      options.skyColor || 0xb8c9df,
      options.groundColor || 0x34312c,
      options.ambientIntensity ?? 1.1
    );

    ambient.position.set(0, 100, 0);

    this.scene.add(ambient);

    this.lights.ambient = ambient;
  }

  createSunLight(options = {}) {
    const sun = new THREE.DirectionalLight(
      options.sunColor || 0xffe2bd,
      options.sunIntensity ?? 3.2
    );

    sun.position.set(45, 75, 35);

    sun.castShadow = true;

    sun.shadow.mapSize.set(4096, 4096);

    sun.shadow.camera.left = -120;
    sun.shadow.camera.right = 120;
    sun.shadow.camera.top = 120;
    sun.shadow.camera.bottom = -120;

    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 250;

    sun.shadow.bias = -0.00015;
    sun.shadow.normalBias = 0.025;

    sun.shadow.radius = 3;

    this.scene.add(sun);

    this.lights.sun = sun;
  }

  createFillLights() {
    const fill = new THREE.DirectionalLight(
      0x9bbcff,
      0.65
    );

    fill.position.set(-45, 25, -35);

    this.scene.add(fill);

    this.lights.fill = fill;

    const rim = new THREE.DirectionalLight(
      0xffc98d,
      0.45
    );

    rim.position.set(-20, 15, 40);

    this.scene.add(rim);

    this.lights.rim = rim;
  }

  createAtmosphere() {
    this.scene.fog = new THREE.FogExp2(
      0x8291a2,
      0.0018
    );
  }

  setTimeOfDay(time) {
    const hour = THREE.MathUtils.clamp(
      time,
      0,
      24
    );

    const daylight = Math.max(
      0,
      Math.sin((hour - 6) / 12 * Math.PI)
    );

    if (this.lights.sun) {
      this.lights.sun.intensity =
        0.15 + daylight * 3.1;

      this.lights.sun.color.setHSL(
        0.09,
        0.65,
        0.55 + daylight * 0.2
      );

      const angle = (hour / 24) * Math.PI * 2;

      this.lights.sun.position.set(
        Math.cos(angle) * 80,
        15 + daylight * 75,
        Math.sin(angle) * 80
      );
    }

    if (this.lights.ambient) {
      this.lights.ambient.intensity =
        0.25 + daylight * 0.85;
    }
  }

  setWeather(type) {
    const weather = {
      clear: {
        fog: 0.001,
        ambient: 1.1
      },

      cloudy: {
        fog: 0.0025,
        ambient: 1.3
      },

      foggy: {
        fog: 0.009,
        ambient: 0.85
      },

      dusty: {
        fog: 0.006,
        ambient: 0.75
      }
    };

    const settings = weather[type] || weather.clear;

    this.scene.fog = new THREE.FogExp2(
      0x8291a2,
      settings.fog
    );

    if (this.lights.ambient) {
      this.lights.ambient.intensity =
        settings.ambient;
    }
  }

  setExposure(value) {
    if (!this.renderer) return;

    this.renderer.toneMappingExposure =
      THREE.MathUtils.clamp(value, 0.1, 3);
  }

  update() {
    if (this.sky) {
      this.sky.position.copy(
        this.scene.position
      );
    }
  }

  dispose() {
    if (this.sky) {
      this.scene.remove(this.sky);
      this.sky.geometry.dispose();
      this.sky.material.dispose();
    }

    Object.values(this.lights).forEach((light) => {
      this.scene.remove(light);
    });

    this.environment?.dispose();
    this.pmremGenerator?.dispose();

    this.lights = {};
    this.environment = null;
    this.pmremGenerator = null;
  }
}

export default LightingSystem;
