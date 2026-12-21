import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  createGlowTexture,
  createSunTexture,
  createEarthTextures,
  createMoonTexture,
  createPlanetTexture,
  createSaturnRingTexture,
} from './textures.js';

// Smoothstep helper
function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// Bandpass envelope: fades in [a, b], stays 1 in [b, c], fades out [c, d]
function envelope(t, a, b, c, d) {
  return smoothstep(a, b, t) * (1 - smoothstep(c, d, t));
}

export class CosmicSimulation {
  constructor(container, flashOverlay) {
    this.container = container;
    this.flashOverlay = flashOverlay;
    this.autoCamera = true;
    this.time = 0;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x03050a);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(52, width / height, 0.05, 4000);
    this.camera.position.set(0, 1.5, 10);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 1.5;
    this.controls.maxDistance = 500;

    // If user manually drags, we can keep damping smooth
    this.controls.addEventListener('start', () => {
      if (this.onUserCameraInteract) this.onUserCameraInteract();
    });

    this.glowTex = createGlowTexture(128);

    this._buildStarfield();
    this._buildSingularity();
    this._buildInflationPlasma();
    this._buildCMB();
    this._buildCosmicWeb();
    this._buildMilkyWay();
    this._buildSolarNebula();
    this._buildSolarSystem();
    this._buildEarthHero();

    this._handleResize = this._onResize.bind(this);
    window.addEventListener('resize', this._handleResize);
  }

  _onResize() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  // ---------------------------------------------------------------------------
  // 0. Deep Space Background Starfield
  // ---------------------------------------------------------------------------
  _buildStarfield() {
    const count = 5500;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      const r = 450 + Math.random() * 900;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = r * Math.cos(phi);

      const tint = Math.random();
      if (tint < 0.25) {
        colors[i * 3] = 0.72; colors[i * 3 + 1] = 0.85; colors[i * 3 + 2] = 1.0;
      } else if (tint < 0.45) {
        colors[i * 3] = 1.0; colors[i * 3 + 1] = 0.88; colors[i * 3 + 2] = 0.72;
      } else {
        colors[i * 3] = 0.96; colors[i * 3 + 1] = 0.97; colors[i * 3 + 2] = 1.0;
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    this.starfieldMat = new THREE.PointsMaterial({
      size: 2.2,
      map: this.glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.starfield = new THREE.Points(geo, this.starfieldMat);
    this.scene.add(this.starfield);
  }

  // ---------------------------------------------------------------------------
  // 1. The Singularity (t = 0 .. 7s)
  // ---------------------------------------------------------------------------
  _buildSingularity() {
    this.singularityGroup = new THREE.Group();

    const coreGeo = new THREE.SphereGeometry(0.42, 32, 32);
    this.singularityCoreMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 1,
    });
    this.singularityCore = new THREE.Mesh(coreGeo, this.singularityCoreMat);
    this.singularityGroup.add(this.singularityCore);

    const spriteMat = new THREE.SpriteMaterial({
      map: this.glowTex,
      color: 0xffdf9e,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.singularityGlow = new THREE.Sprite(spriteMat);
    this.singularityGlow.scale.set(5.5, 5.5, 1);
    this.singularityGroup.add(this.singularityGlow);

    // Expanding shockwave ring at ignition
    const ringGeo = new THREE.RingGeometry(0.8, 1.05, 64);
    this.shockwaveMat = new THREE.MeshBasicMaterial({
      color: 0xffe4a0,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.shockwaveRing = new THREE.Mesh(ringGeo, this.shockwaveMat);
    this.singularityGroup.add(this.shockwaveRing);

    this.scene.add(this.singularityGroup);
  }

  // ---------------------------------------------------------------------------
  // 2. Cosmic Inflation & Quark-Gluon Plasma (t = 5.8 .. 22s)
  // ---------------------------------------------------------------------------
  _buildInflationPlasma() {
    const count = 16000;
    const baseDirs = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      baseDirs[i * 3] = Math.sin(phi) * Math.cos(theta);
      baseDirs[i * 3 + 1] = Math.sin(phi) * Math.sin(theta);
      baseDirs[i * 3 + 2] = Math.cos(phi);
      speeds[i] = 0.25 + Math.pow(Math.random(), 0.7) * 1.45;
    }

    this.plasmaData = { count, baseDirs, speeds };
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    this.plasmaMat = new THREE.PointsMaterial({
      size: 1.4,
      map: this.glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.plasmaPoints = new THREE.Points(geo, this.plasmaMat);
    this.scene.add(this.plasmaPoints);
  }

  // ---------------------------------------------------------------------------
  // 3. Recombination & Cosmic Microwave Background (t = 15 .. 30s)
  // ---------------------------------------------------------------------------
  _buildCMB() {
    const geo = new THREE.SphereGeometry(52, 64, 64);
    this.cmbUniforms = {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
    };

    this.cmbMat = new THREE.ShaderMaterial({
      uniforms: this.cmbUniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        varying vec3 vPos;
        varying vec3 vNormal;
        void main() {
          vPos = normalize(position);
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uOpacity;
        varying vec3 vPos;
        varying vec3 vNormal;

        float hash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }

        float noise(vec3 x) {
          vec3 i = floor(x);
          vec3 f = fract(x);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
                mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
            mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
                mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
            f.z
          );
        }

        void main() {
          vec3 p = vPos * 4.5 + vec3(uTime * 0.04);
          float n = noise(p) * 0.55 + noise(p * 2.1) * 0.3 + noise(p * 4.3) * 0.15;
          vec3 cold = vec3(0.08, 0.32, 0.72);
          vec3 mid  = vec3(0.18, 0.72, 0.68);
          vec3 hot  = vec3(0.98, 0.76, 0.32);
          vec3 col = mix(cold, mid, smoothstep(0.25, 0.55, n));
          col = mix(col, hot, smoothstep(0.55, 0.85, n));
          float fresnel = pow(1.0 - abs(vNormal.z), 0.75) * 0.5 + 0.5;
          gl_FragColor = vec4(col, uOpacity * fresnel * 0.65);
        }
      `,
    });

    this.cmbMesh = new THREE.Mesh(geo, this.cmbMat);
    this.scene.add(this.cmbMesh);
  }

  // ---------------------------------------------------------------------------
  // 4. Cosmic Web & First Stars (t = 24 .. 42s)
  // ---------------------------------------------------------------------------
  _buildCosmicWeb() {
    const count = 9000;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      // Filamentary distribution using 3D sinusoidal sheets
      let x = (Math.random() - 0.5) * 140;
      let y = (Math.random() - 0.5) * 140;
      let z = (Math.random() - 0.5) * 140;

      // Pull toward filament ridges
      const pull = 0.68;
      x += Math.sin(y * 0.09 + z * 0.07) * 18 * pull;
      y += Math.cos(z * 0.08 - x * 0.06) * 18 * pull;
      z += Math.sin(x * 0.07 + y * 0.09) * 18 * pull;

      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      const isFirstStar = i < 900;
      if (isFirstStar) {
        // Brilliant Population III blue-white stars
        colors[i * 3] = 0.75;
        colors[i * 3 + 1] = 0.9;
        colors[i * 3 + 2] = 1.0;
      } else {
        // Hydrogen gas filaments (indigo-cyan)
        colors[i * 3] = 0.22;
        colors[i * 3 + 1] = 0.48;
        colors[i * 3 + 2] = 0.88;
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    this.webMat = new THREE.PointsMaterial({
      size: 1.5,
      map: this.glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.cosmicWeb = new THREE.Points(geo, this.webMat);
    this.scene.add(this.cosmicWeb);
  }

  // ---------------------------------------------------------------------------
  // 5. Milky Way Spiral Galaxy (t = 36 .. 56s)
  // ---------------------------------------------------------------------------
  _buildMilkyWay() {
    this.galaxyGroup = new THREE.Group();
    const count = 26000;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const arms = 4;
    const maxRadius = 48;

    const coreColor = new THREE.Color(0xffe1a8);
    const armColor = new THREE.Color(0x6fb3ff);
    const outerColor = new THREE.Color(0x3a64b8);

    for (let i = 0; i < count; i++) {
      const r = Math.pow(Math.random(), 1.45) * maxRadius;
      const armIndex = i % arms;
      const spinAngle = r * 0.24;
      const branchAngle = (armIndex / arms) * Math.PI * 2;
      const scatter = (Math.random() - 0.5) * (0.45 + r * 0.04);

      const angle = branchAngle + spinAngle + scatter;
      const thickness = (Math.random() - 0.5) * (3.6 * Math.exp(-r / 16) + 0.55);

      positions[i * 3] = Math.cos(angle) * r;
      positions[i * 3 + 1] = thickness;
      positions[i * 3 + 2] = Math.sin(angle) * r;

      const t = r / maxRadius;
      const c = coreColor.clone().lerp(armColor, Math.min(1, t * 1.4)).lerp(outerColor, Math.max(0, t - 0.4));
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    this.galaxyMat = new THREE.PointsMaterial({
      size: 0.72,
      map: this.glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.galaxyPoints = new THREE.Points(geo, this.galaxyMat);
    this.galaxyGroup.add(this.galaxyPoints);

    // Galactic core glow
    this.galaxyCoreGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.glowTex,
        color: 0xffd28e,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.galaxyCoreGlow.scale.set(22, 12, 1);
    this.galaxyGroup.add(this.galaxyCoreGlow);

    this.galaxyGroup.rotation.x = 0.35;
    this.scene.add(this.galaxyGroup);
  }

  // ---------------------------------------------------------------------------
  // 6. Solar Nebula & Protoplanetary Disk (t = 50 .. 66s)
  // ---------------------------------------------------------------------------
  _buildSolarNebula() {
    this.nebulaGroup = new THREE.Group();
    const count = 9000;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      const r = 2.5 + Math.pow(Math.random(), 0.85) * 30;
      const angle = Math.random() * Math.PI * 2;
      const height = (Math.random() - 0.5) * (1.8 * Math.exp(-r / 12) + 0.3);

      positions[i * 3] = Math.cos(angle) * r;
      positions[i * 3 + 1] = height;
      positions[i * 3 + 2] = Math.sin(angle) * r;

      const heat = Math.max(0, 1 - r / 26);
      colors[i * 3] = 0.95 * heat + 0.35 * (1 - heat);
      colors[i * 3 + 1] = 0.55 * heat + 0.45 * (1 - heat);
      colors[i * 3 + 2] = 0.2 * heat + 0.65 * (1 - heat);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    this.nebulaMat = new THREE.PointsMaterial({
      size: 0.65,
      map: this.glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.nebulaPoints = new THREE.Points(geo, this.nebulaMat);
    this.nebulaGroup.add(this.nebulaPoints);

    this.protosunGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.glowTex,
        color: 0xffb85c,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.protosunGlow.scale.set(14, 14, 1);
    this.nebulaGroup.add(this.protosunGlow);

    this.scene.add(this.nebulaGroup);
  }

  // ---------------------------------------------------------------------------
  // 7. Our Solar System (t = 62 .. 82s)
  // ---------------------------------------------------------------------------
  _buildSolarSystem() {
    this.solarGroup = new THREE.Group();

    // Sun
    const sunTex = createSunTexture(512, 256);
    this.sunMat = new THREE.MeshBasicMaterial({
      map: sunTex,
      transparent: true,
      opacity: 0,
    });
    this.sunMesh = new THREE.Mesh(new THREE.SphereGeometry(3.4, 48, 48), this.sunMat);
    this.solarGroup.add(this.sunMesh);

    this.sunCorona = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.glowTex,
        color: 0xffa838,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.sunCorona.scale.set(18, 18, 1);
    this.solarGroup.add(this.sunCorona);

    // Solar PointLight
    this.solarLight = new THREE.PointLight(0xfff5e0, 0, 260, 0.4);
    this.solarGroup.add(this.solarLight);

    const planetConfigs = [
      { name: 'Mercury', r: 0.35, dist: 6.5, speed: 0.52, angle0: 0.4, colors: [[135,128,122],[175,168,160]], banded: false },
      { name: 'Venus', r: 0.58, dist: 9.5, speed: 0.36, angle0: 2.1, colors: [[212,175,118],[235,205,152]], banded: true },
      { name: 'Earth', r: 0.65, dist: 13.5, speed: 0.25, angle0: 0.85, isEarth: true },
      { name: 'Mars', r: 0.46, dist: 17.5, speed: 0.19, angle0: 4.2, colors: [[175,78,52],[214,112,74]], banded: false },
      { name: 'Jupiter', r: 1.55, dist: 25.0, speed: 0.11, angle0: 1.4, colors: [[198,158,118],[226,204,174],[168,112,82]], banded: true },
      { name: 'Saturn', r: 1.32, dist: 33.0, speed: 0.08, angle0: 3.6, colors: [[214,194,148],[188,166,120]], banded: true, hasRings: true },
      { name: 'Uranus', r: 0.92, dist: 40.5, speed: 0.055, angle0: 5.1, colors: [[138,208,220],[170,228,236]], banded: true },
      { name: 'Neptune', r: 0.88, dist: 47.0, speed: 0.04, angle0: 2.7, colors: [[58,98,198],[88,136,232]], banded: true },
    ];

    this.planets = [];
    this.orbitLines = [];
    const earthTex = createEarthTextures(512, 256);

    for (const cfg of planetConfigs) {
      // Orbit ring
      const pts = [];
      for (let s = 0; s <= 128; s++) {
        const a = (s / 128) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * cfg.dist, 0, Math.sin(a) * cfg.dist));
      }
      const orbitGeo = new THREE.BufferGeometry().setFromPoints(pts);
      const orbitMat = new THREE.LineBasicMaterial({
        color: cfg.isEarth ? 0x60a5fa : 0xffffff,
        transparent: true,
        opacity: 0,
      });
      const orbitLine = new THREE.Line(orbitGeo, orbitMat);
      this.solarGroup.add(orbitLine);
      this.orbitLines.push({ mat: orbitMat, isEarth: !!cfg.isEarth });

      // Planet mesh
      const tex = cfg.isEarth ? earthTex.map : createPlanetTexture(cfg.colors, cfg.banded, cfg.dist * 7);
      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: cfg.isEarth ? 0.55 : 0.78,
        metalness: 0.05,
        transparent: true,
        opacity: 0,
      });
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(cfg.r, 32, 32), mat);

      if (cfg.hasRings) {
        const ringGeo = new THREE.RingGeometry(cfg.r * 1.35, cfg.r * 2.35, 64);
        const pos = ringGeo.attributes.position;
        const uv = ringGeo.attributes.uv;
        for (let k = 0; k < pos.count; k++) {
          const vx = pos.getX(k);
          const vy = pos.getY(k);
          const rad = Math.sqrt(vx * vx + vy * vy);
          uv.setXY(k, (rad - cfg.r * 1.35) / (cfg.r * 1.0), 0.5);
        }
        const ringMat = new THREE.MeshBasicMaterial({
          map: createSaturnRingTexture(512),
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0,
          depthWrite: false,
        });
        const ringMesh = new THREE.Mesh(ringGeo, ringMat);
        ringMesh.rotation.x = Math.PI / 2 - 0.38;
        mesh.add(ringMesh);
        cfg.ringMat = ringMat;
      }

      this.solarGroup.add(mesh);
      this.planets.push({ ...cfg, mesh, mat });
    }

    // Asteroid belt
    const astCount = 1100;
    const astPos = new Float32Array(astCount * 3);
    for (let i = 0; i < astCount; i++) {
      const r = 19.8 + Math.random() * 2.8;
      const a = Math.random() * Math.PI * 2;
      astPos[i * 3] = Math.cos(a) * r;
      astPos[i * 3 + 1] = (Math.random() - 0.5) * 0.8;
      astPos[i * 3 + 2] = Math.sin(a) * r;
    }
    const astGeo = new THREE.BufferGeometry();
    astGeo.setAttribute('position', new THREE.BufferAttribute(astPos, 3));
    this.asteroidMat = new THREE.PointsMaterial({
      color: 0xa8a29e,
      size: 0.22,
      transparent: true,
      opacity: 0,
    });
    this.asteroids = new THREE.Points(astGeo, this.asteroidMat);
    this.solarGroup.add(this.asteroids);

    this.scene.add(this.solarGroup);
  }

  // ---------------------------------------------------------------------------
  // 8. Hero Planet Earth & Moon (t = 74 .. 90s)
  // ---------------------------------------------------------------------------
  _buildEarthHero() {
    this.earthHeroGroup = new THREE.Group();

    const textures = createEarthTextures(1024, 512);
    const moonTex = createMoonTexture(512, 256);

    // Directional Sun light for crisp day/night terminator
    this.earthSunLight = new THREE.DirectionalLight(0xfff8ee, 0);
    this.earthSunLight.position.set(45, 14, 28);
    this.earthHeroGroup.add(this.earthSunLight);

    this.earthAmbient = new THREE.AmbientLight(0x162238, 0);
    this.earthHeroGroup.add(this.earthAmbient);

    // Earth surface
    this.earthMat = new THREE.MeshPhongMaterial({
      map: textures.map,
      bumpMap: textures.bumpMap,
      bumpScale: 0.08,
      specularMap: textures.specularMap,
      specular: new THREE.Color(0x3a6a99),
      shininess: 26,
      emissiveMap: textures.nightMap,
      emissive: new THREE.Color(0xffb860),
      emissiveIntensity: 0.65,
      transparent: true,
      opacity: 0,
    });
    this.earthMesh = new THREE.Mesh(new THREE.SphereGeometry(4.5, 64, 64), this.earthMat);
    this.earthMesh.rotation.z = 0.41; // 23.5 deg axial tilt
    this.earthHeroGroup.add(this.earthMesh);

    // Cloud layer
    this.cloudsMat = new THREE.MeshPhongMaterial({
      map: textures.cloudsMap,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.cloudsMesh = new THREE.Mesh(new THREE.SphereGeometry(4.58, 64, 64), this.cloudsMat);
    this.cloudsMesh.rotation.z = 0.41;
    this.earthHeroGroup.add(this.cloudsMesh);

    // Atmospheric Rayleigh Fresnel rim shader
    this.atmoUniforms = { uOpacity: { value: 0 } };
    this.atmoMat = new THREE.ShaderMaterial({
      uniforms: this.atmoUniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        varying vec3 vNormal;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uOpacity;
        varying vec3 vNormal;
        void main() {
          float intensity = pow(0.68 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 3.2);
          gl_FragColor = vec4(0.32, 0.68, 1.0, 1.0) * intensity * uOpacity * 1.15;
        }
      `,
    });
    this.atmoMesh = new THREE.Mesh(new THREE.SphereGeometry(4.86, 64, 64), this.atmoMat);
    this.earthHeroGroup.add(this.atmoMesh);

    // Moon
    this.moonMat = new THREE.MeshStandardMaterial({
      map: moonTex,
      roughness: 0.92,
      metalness: 0.02,
      transparent: true,
      opacity: 0,
    });
    this.moonMesh = new THREE.Mesh(new THREE.SphereGeometry(1.15, 48, 48), this.moonMat);
    this.earthHeroGroup.add(this.moonMesh);

    this.scene.add(this.earthHeroGroup);
  }

  // ---------------------------------------------------------------------------
  // Deterministic Timeline Update (0 .. 90s)
  // ---------------------------------------------------------------------------
  update(timeSec) {
    this.time = Math.max(0, Math.min(90, timeSec));
    const t = this.time;

    // 0. Background Starfield
    this.starfieldMat.opacity = smoothstep(18, 28, t) * 0.88;

    // 1. Singularity & Big Bang Flash (t = 0 .. 7.5s)
    const singVis = 1 - smoothstep(5.8, 7.2, t);
    this.singularityGroup.visible = singVis > 0.005;
    if (this.singularityGroup.visible) {
      const pulse = 1 + Math.sin(t * 9.0) * 0.12 * smoothstep(2, 5.8, t);
      const shrink = 1 - smoothstep(5.0, 5.78, t) * 0.55;
      this.singularityCore.scale.setScalar(pulse * shrink);
      this.singularityCoreMat.opacity = singVis;
      this.singularityGlow.material.opacity = singVis * 0.95;
      this.singularityGlow.scale.setScalar(5.5 * pulse + smoothstep(5.6, 6.5, t) * 18);

      // Shockwave ring
      const shockT = Math.max(0, t - 5.75);
      if (shockT > 0 && shockT < 2.2) {
        const sScale = 1 + shockT * 24;
        this.shockwaveRing.scale.setScalar(sScale);
        this.shockwaveMat.opacity = Math.max(0, 1 - shockT / 2.0) * 0.85;
      } else {
        this.shockwaveMat.opacity = 0;
      }
    }

    // Screen flash right at ignition (t = 5.75 .. 7.0s)
    if (this.flashOverlay) {
      const flash =
        t >= 5.7 && t <= 7.1
          ? Math.sin(Math.min(1, (t - 5.7) / 0.25) * Math.PI * 0.5) *
            (1 - smoothstep(5.95, 7.1, t))
          : 0;
      this.flashOverlay.style.opacity = flash.toFixed(3);
    }

    // 2. Inflation & Quark-Gluon Plasma (t = 5.8 .. 24s)
    const plasmaOp = envelope(t, 5.75, 6.5, 16, 24);
    this.plasmaPoints.visible = plasmaOp > 0.005;
    if (this.plasmaPoints.visible) {
      this.plasmaMat.opacity = plasmaOp * 0.92;
      const dt = Math.max(0, t - 5.75);
      // Rapid inflation curve + steady drift
      const radius = 65 * (1 - Math.exp(-dt * 0.48)) + dt * 2.1;
      const cool = smoothstep(6.2, 19.0, t);

      const posAttr = this.plasmaPoints.geometry.attributes.position;
      const colAttr = this.plasmaPoints.geometry.attributes.color;
      const { count, baseDirs, speeds } = this.plasmaData;

      for (let i = 0; i < count; i++) {
        const s = speeds[i];
        posAttr.array[i * 3] = baseDirs[i * 3] * radius * s;
        posAttr.array[i * 3 + 1] = baseDirs[i * 3 + 1] * radius * s;
        posAttr.array[i * 3 + 2] = baseDirs[i * 3 + 2] * radius * s;

        // Color cooling: White-Cyan -> Amber-Orange -> Deep Crimson
        colAttr.array[i * 3] = 1.0 - cool * 0.22;
        colAttr.array[i * 3 + 1] = (1.0 - cool * 0.72) * (0.75 + 0.25 * (s % 1));
        colAttr.array[i * 3 + 2] = Math.max(0.15, 1.0 - cool * 1.15);
      }
      posAttr.needsUpdate = true;
      colAttr.needsUpdate = true;
    }

    // 3. Recombination & CMB (t = 15 .. 30s)
    const cmbOp = envelope(t, 15.5, 18.5, 24.5, 29.5);
    this.cmbMesh.visible = cmbOp > 0.005;
    if (this.cmbMesh.visible) {
      this.cmbUniforms.uTime.value = t;
      this.cmbUniforms.uOpacity.value = cmbOp;
      this.cmbMesh.rotation.y = t * 0.05;
    }

    // 4. Cosmic Web & First Stars (t = 24 .. 42s)
    const webOp = envelope(t, 24, 28, 36, 42);
    this.cosmicWeb.visible = webOp > 0.005;
    if (this.cosmicWeb.visible) {
      this.webMat.opacity = webOp * 0.88;
      this.cosmicWeb.rotation.y = (t - 24) * 0.025;
    }

    // 5. Milky Way Galaxy (t = 36 .. 56s)
    const galOp = envelope(t, 36, 40, 51, 56);
    this.galaxyGroup.visible = galOp > 0.005;
    if (this.galaxyGroup.visible) {
      this.galaxyMat.opacity = galOp * 0.92;
      this.galaxyCoreGlow.material.opacity = galOp * 0.75;
      this.galaxyPoints.rotation.y = (t - 36) * 0.08;
    }

    // 6. Solar Nebula & Protoplanetary Disk (t = 50 .. 66s)
    const nebOp = envelope(t, 50, 54, 62, 66);
    this.nebulaGroup.visible = nebOp > 0.005;
    if (this.nebulaGroup.visible) {
      this.nebulaMat.opacity = nebOp * 0.9;
      this.protosunGlow.material.opacity = nebOp * 0.85;
      this.nebulaPoints.rotation.y = (t - 50) * 0.25;
    }

    // 7. Our Solar System (t = 62 .. 78s)
    const solarOp = envelope(t, 62, 65, 74.5, 78.0);
    this.solarGroup.visible = solarOp > 0.005;
    if (this.solarGroup.visible) {
      this.sunMat.opacity = solarOp;
      this.sunCorona.material.opacity = solarOp * 0.85;
      this.solarLight.intensity = solarOp * 4.5;
      this.sunMesh.rotation.y = t * 0.08;
      this.asteroidMat.opacity = solarOp * 0.7;
      this.asteroids.rotation.y = t * 0.03;

      for (const orb of this.orbitLines) {
        orb.mat.opacity = solarOp * (orb.isEarth ? 0.55 : 0.16);
      }

      for (const p of this.planets) {
        const a = p.angle0 + t * p.speed;
        p.mesh.position.set(Math.cos(a) * p.dist, 0, Math.sin(a) * p.dist);
        p.mesh.rotation.y = t * 0.4;
        p.mat.opacity = solarOp;
        if (p.ringMat) p.ringMat.opacity = solarOp * 0.85;
      }
    }

    // 8. Hero Planet Earth & Moon (t = 76 .. 90s)
    const earthOp = smoothstep(76.5, 80.0, t);
    this.earthHeroGroup.visible = earthOp > 0.005;
    if (this.earthHeroGroup.visible) {
      this.earthMat.opacity = earthOp;
      this.cloudsMat.opacity = earthOp * 0.88;
      this.atmoUniforms.uOpacity.value = earthOp;
      this.moonMat.opacity = earthOp;
      this.earthSunLight.intensity = earthOp * 3.2;
      this.earthAmbient.intensity = earthOp * 0.65;

      // Smooth Earth & cloud rotation
      this.earthMesh.rotation.y = (t - 76) * 0.14;
      this.cloudsMesh.rotation.y = (t - 76) * 0.175;

      // Moon orbiting Earth
      const moonAngle = 0.6 + (t - 76) * 0.12;
      this.moonMesh.position.set(
        Math.cos(moonAngle) * 16.5,
        Math.sin(moonAngle * 0.5) * 2.1,
        Math.sin(moonAngle) * 16.5
      );
      this.moonMesh.rotation.y = -moonAngle;
    }

    // Cinematic Auto-Camera Choreography
    if (this.autoCamera) {
      this._updateCamera(t);
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  _updateCamera(t) {
    // Keyframes: [time, camX, camY, camZ, targetX, targetY, targetZ]
    const keyframes = [
      [0,   0,   0.8,  7.5,   0, 0, 0],     // Singularity close-up
      [5.5, 0,   0.5,  5.5,   0, 0, 0],     // Tension right before ignition
      [8,   0,   3.0,  26.0,  0, 0, 0],     // Pull back during inflation
      [18,  0,   12.0, 78.0,  0, 0, 0],     // CMB sphere overview
      [30,  22,  18.0, 62.0,  0, 0, 0],     // Cosmic Web fly-through
      [42,  0,   28.0, 56.0,  0, 0, 0],     // Milky Way spiral overview
      [52,  14,  8.0,  26.0,  0, 0, 0],     // Diving into Orion Spur / Solar Nebula
      [64,  0,   26.0, 52.0,  0, 0, 0],     // Solar System overview
      [75,  8,   8.0,  22.0,  0, 0, 0],     // Sweeping inward toward Earth
      [80,  0,   3.2,  15.5,  0, 0, 0],     // Arriving at Earth orbit
      [90, -10.5, 2.2, 11.5,  0, 0, 0],     // Peaceful orbital sweep around Earth & Moon
    ];

    let k0 = keyframes[0];
    let k1 = keyframes[keyframes.length - 1];

    for (let i = 0; i < keyframes.length - 1; i++) {
      if (t >= keyframes[i][0] && t <= keyframes[i + 1][0]) {
        k0 = keyframes[i];
        k1 = keyframes[i + 1];
        break;
      }
    }

    const span = Math.max(0.0001, k1[0] - k0[0]);
    const alpha = smoothstep(0, 1, (t - k0[0]) / span);

    this.camera.position.set(
      k0[1] + (k1[1] - k0[1]) * alpha,
      k0[2] + (k1[2] - k0[2]) * alpha,
      k0[3] + (k1[3] - k0[3]) * alpha
    );

    this.controls.target.set(
      k0[4] + (k1[4] - k0[4]) * alpha,
      k0[5] + (k1[5] - k0[5]) * alpha,
      k0[6] + (k1[6] - k0[6]) * alpha
    );
  }

  dispose() {
    window.removeEventListener('resize', this._handleResize);
    this.renderer.dispose();
  }
}
