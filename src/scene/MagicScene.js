import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { CrystalBall } from './CrystalBall.js';
import { TarotSystem } from './TarotSystem.js';
import { CardEffects } from './CardEffects.js';
import { HandTrail } from './HandTrail.js';
import { CosmicPhenomena } from './CosmicPhenomena.js';
import { THEMES } from './themes.js';

const SKY_VERT = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SKY_FRAG = /* glsl */ `
  precision highp float;
  varying vec3 vDir;
  uniform vec3 uTop;
  uniform vec3 uMid;
  uniform vec3 uBottom;
  uniform vec3 uAurora;
  uniform float uTime;
  uniform float uClearance;

  void main() {
    float h = clamp(vDir.y * 0.5 + 0.5, 0.0, 1.0);
    vec3 col = mix(uBottom, uMid, smoothstep(0.0, 0.48, h));
    col = mix(col, uTop, smoothstep(0.45, 0.95, h));

    // Ethereal soft nebula aurora ribbon in upper sky
    float wave = sin(vDir.x * 3.8 + uTime * 0.22) * cos(vDir.z * 2.6 - uTime * 0.16);
    float band = smoothstep(0.08, 0.65, h) * smoothstep(0.95, 0.42, h);
    float aurora = pow(clamp(wave * 0.5 + 0.5, 0.0, 1.0), 3.0) * band * (0.09 + uClearance * 0.18);
    col += uAurora * aurora;

    gl_FragColor = vec4(col, 1.0);
  }
`;

function createStarSpriteTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.28, 'rgba(255,244,215,0.82)');
  g.addColorStop(0.65, 'rgba(170,175,255,0.18)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildProceduralEnvMap(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x060410);

  // Curved studio light panels to give authentic glossy glass reflections on the crystal orb
  const panels = [
    { pos: [-8, 7, 6], rot: [0.4, -0.7, 0], scale: [5.5, 1.8, 1], color: 0xfff3dc },
    { pos: [9, 5, 4], rot: [0.2, 0.85, 0], scale: [4.5, 2.2, 1], color: 0xa0b4ff },
    { pos: [0, 11, -3], rot: [Math.PI / 2, 0, 0], scale: [8, 3, 1], color: 0xc299ff },
    { pos: [0, -7, 2], rot: [-Math.PI / 2, 0, 0], scale: [6, 6, 1], color: 0x7050cc },
    { pos: [-7, -2, -8], rot: [0, 0.6, 0], scale: [5, 3, 1], color: 0xf7cf7c },
  ];

  const planeGeo = new THREE.PlaneGeometry(1, 1);
  panels.forEach((p) => {
    const m = new THREE.Mesh(
      planeGeo,
      new THREE.MeshBasicMaterial({ color: p.color, side: THREE.DoubleSide })
    );
    m.position.set(...p.pos);
    m.rotation.set(...p.rot);
    m.scale.set(...p.scale);
    envScene.add(m);
  });

  const envRT = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  planeGeo.dispose();
  return envRT.texture;
}

export class MagicScene {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    this.theme = THEMES.eclipse;

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.clock = new THREE.Clock();
    this.elapsed = 0;
    this.ritualPhase = 'DORMANT'; // DORMANT | AWAKENING | SELECTING | DRAWN | REVEALED
    this.drawerOpen = false;

    this.parallaxTarget = new THREE.Vector2(0, 0);
    this.parallaxCurrent = new THREE.Vector2(0, 0);
    this.zoomTarget = 1.0; // >1 zooms closer, <1 zooms further
    this.zoomCurrent = 1.0;
    this._omenSparkTimer = 0;
    this.raycaster = new THREE.Raycaster();
    this._ndc = new THREE.Vector2();
    this._planeZ = new THREE.Plane(new THREE.Vector3(0, 0, 1), -1.8);
    this._hitPt = new THREE.Vector3();

    this._initRenderer();
    this._initLightingAndSky();
    this._initAmbientStars();

    this.crystalBall = new CrystalBall(this.theme);
    this.scene.add(this.crystalBall.group);

    this.tarotSystem = new TarotSystem(this.theme, {
      onCardHover: (card) => this.callbacks.onCardHover?.(card),
      onCardDrawn: (rec, count, total) => this.callbacks.onCardDrawn?.(rec, count, total),
      onCardFlipStart: (rec) => this.callbacks.onCardFlipStart?.(rec),
      onCardRevealed: (rec, worldPos) => {
        this.crystalBall.triggerPulse(1.1);
        this.cardEffects.playCardEffect(rec.card, worldPos);
        this.callbacks.onCardRevealed?.(rec, worldPos);
      },
      onInspectRevealed: (rec) => {
        const pos = rec.entry.holder.position.clone();
        this.cardEffects.playCardEffect(rec.card, pos);
        this.callbacks.onInspectRevealed?.(rec);
      },
    });
    this.scene.add(this.tarotSystem.group);

    this.cardEffects = new CardEffects();
    this.scene.add(this.cardEffects.group);

    this.handTrail = new HandTrail(this.theme);
    this.scene.add(this.handTrail.group);

    this.cosmic = new CosmicPhenomena(this.theme, {
      onMeteorShowerAuto: () => {
        this.crystalBall.triggerPulse(1.25);
        this.callbacks.onMeteorShowerAuto?.();
      },
      onMeteorShowerStart: () => {
        this.crystalBall.triggerPulse(0.85);
        this.callbacks.onMeteorShowerStart?.();
      },
    });
    this.scene.add(this.cosmic.group);

    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);

    this.applyTheme(this.theme.id);
    this.resize();
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(this.width, this.height);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(this.theme.fogColor, 0.036);
    this.scene.environment = buildProceduralEnvMap(this.renderer);

    this.camera = new THREE.PerspectiveCamera(42, this.width / this.height, 0.1, 120);
    this.camera.position.set(0, 0.9, 8.9);
    this.cameraLookAt = new THREE.Vector3(0, -0.05, 0);
    this.camera.lookAt(this.cameraLookAt);

    this.composer = new EffectComposer(this.renderer);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(this.width, this.height),
      this.theme.bloomStrength,
      this.theme.bloomRadius,
      this.theme.bloomThreshold
    );
    this.outputPass = new OutputPass();

    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(this.outputPass);
  }

  _initLightingAndSky() {
    // Deep cosmic gradient sky dome
    this.skyUniforms = {
      uTop: { value: new THREE.Color(this.theme.bgTop) },
      uMid: { value: new THREE.Color(this.theme.bgMid) },
      uBottom: { value: new THREE.Color(this.theme.bgBottom) },
      uAurora: { value: new THREE.Color(this.theme.fresnelRimA) },
      uTime: { value: 0 },
      uClearance: { value: 0 },
    };
    const skyMesh = new THREE.Mesh(
      new THREE.SphereGeometry(55, 32, 24),
      new THREE.ShaderMaterial({
        vertexShader: SKY_VERT,
        fragmentShader: SKY_FRAG,
        uniforms: this.skyUniforms,
        side: THREE.BackSide,
        depthWrite: false,
      })
    );
    this.scene.add(skyMesh);

    // Three-point mystical studio lighting
    this.ambientLight = new THREE.AmbientLight(0x8884c8, 0.72);
    this.scene.add(this.ambientLight);

    this.keyLight = new THREE.DirectionalLight(0xfff1d6, 1.9);
    this.keyLight.position.set(-4.5, 6.2, 7.0);
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0x8c7aff, 1.45);
    this.rimLight.position.set(5.5, 3.2, -5.0);
    this.scene.add(this.rimLight);

    this.orbLight = new THREE.PointLight(0xf6cf7c, 1.2, 16, 1.6);
    this.orbLight.position.set(0, 0.25, 0.2);
    this.scene.add(this.orbLight);

    this.cardFrontLight = new THREE.PointLight(0xfff0d4, 1.5, 12, 1.4);
    this.cardFrontLight.position.set(0, 1.6, 6.6);
    this.scene.add(this.cardFrontLight);
  }

  _initAmbientStars() {
    const count = 580;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const c1 = new THREE.Color(this.theme.ambientStarA);
    const c2 = new THREE.Color(this.theme.ambientStarB);
    const tmp = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const r = 7.5 + Math.random() * 24;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.cos(phi) * 0.7 + 1.2;
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta) - 3.5;

      tmp.copy(c1).lerp(c2, Math.random());
      col[i * 3] = tmp.r;
      col[i * 3 + 1] = tmp.g;
      col[i * 3 + 2] = tmp.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));

    this.starFieldMat = new THREE.PointsMaterial({
      map: createStarSpriteTexture(),
      size: 0.22,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.starField = new THREE.Points(geo, this.starFieldMat);
    this.scene.add(this.starField);
  }

  applyTheme(themeId) {
    const theme = THEMES[themeId] || THEMES.eclipse;
    this.theme = theme;

    this.scene.fog.color.setHex(theme.fogColor);
    this.skyUniforms.uTop.value.set(theme.bgTop);
    this.skyUniforms.uMid.value.set(theme.bgMid);
    this.skyUniforms.uBottom.value.set(theme.bgBottom);
    this.skyUniforms.uAurora.value.set(theme.fresnelRimA);

    this.rimLight.color.set(theme.fresnelRimA);
    this.orbLight.color.set(theme.coreColor);

    this.bloomPass.strength = theme.bloomStrength;
    this.bloomPass.radius = theme.bloomRadius;
    this.bloomPass.threshold = theme.bloomThreshold;

    this.crystalBall.applyTheme(theme);
    this.tarotSystem.applyTheme(theme);
    this.handTrail.applyTheme(theme);
    this.cosmic.applyTheme(theme);
  }

  setZoomFactor(factor) {
    this.zoomTarget = THREE.MathUtils.clamp(factor, 0.72, 1.48);
  }

  adjustZoom(delta) {
    this.setZoomFactor(this.zoomTarget + delta);
  }

  pickCrystalBallAtNdc(ndcX, ndcY) {
    this._ndc.set(ndcX, ndcY);
    this.raycaster.setFromCamera(this._ndc, this.camera);
    const hits = this.raycaster.intersectObject(this.crystalBall.getGlassMesh(), false);
    if (hits.length > 0) {
      return hits[0].point.clone();
    }
    return null;
  }

  setPhase(phase) {
    this.ritualPhase = phase;
  }

  setDrawerOpen(open) {
    this.drawerOpen = open;
    this._updateStageOffset();
  }

  _updateStageOffset() {
    const isWide = this.width >= 960;
    const isThree = this.tarotSystem.spreadMode === 'three';
    const offset = this.drawerOpen && isWide ? (isThree ? -1.18 : -0.95) : 0;
    this.tarotSystem.setStageOffsetX(offset);
  }

  setParallax(nx, ny) {
    this.parallaxTarget.set(
      THREE.MathUtils.clamp(nx, -1, 1),
      THREE.MathUtils.clamp(ny, -1, 1)
    );
  }

  // Convert normalized screen coords (ndcX in -1..1, ndcY in -1..1) to 3D point on floating interaction plane
  ndcToInteractionWorld(ndcX, ndcY, planeZ = 1.85) {
    this._ndc.set(ndcX, ndcY);
    this._planeZ.constant = -planeZ;
    this.raycaster.setFromCamera(this._ndc, this.camera);
    const out = new THREE.Vector3();
    if (this.raycaster.ray.intersectPlane(this._planeZ, out)) {
      return out;
    }
    return new THREE.Vector3(ndcX * 3.5, ndcY * 2.2, planeZ);
  }

  pickCardAtNdc(ndcX, ndcY) {
    this._ndc.set(ndcX, ndcY);
    this.raycaster.setFromCamera(this._ndc, this.camera);
    const hits = this.raycaster.intersectObjects(this.tarotSystem.getInteractiveMeshes(), false);
    if (hits.length > 0) {
      const idx = hits[0].object.userData.cardIndex;
      if (typeof idx === 'number') return idx;
    }
    return -1;
  }

  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(this.width, this.height);
    this.composer.setSize(this.width, this.height);
    this._updateStageOffset();
  }

  render() {
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.elapsed += dt;

    // Smooth camera parallax, two-hand zoom, & phase-based choreography
    this.parallaxCurrent.lerp(this.parallaxTarget, Math.min(1, dt * 4.2));
    this.zoomCurrent = THREE.MathUtils.lerp(this.zoomCurrent, this.zoomTarget, Math.min(1, dt * 5.0));

    let camZ = 8.6;
    let camY = 0.88;
    let lookY = -0.1;

    if (this.ritualPhase === 'SELECTING') {
      camZ = 9.85;
      camY = 1.25;
      lookY = 0.05;
    } else if (this.ritualPhase === 'DRAWN' || this.ritualPhase === 'REVEALED') {
      camZ = this.tarotSystem.spreadMode === 'three' ? (this.drawerOpen ? 10.65 : 9.75) : 8.75;
      camY = 0.72;
      lookY = 0.16;
    }

    // Gently narrow-screen pull-back so crystal ball and 3-card spread always fit beautifully
    if (this.width < 768) {
      camZ += 2.2;
    }

    // Apply interactive zoom scale (1.0 = default; >1 = closer inspection)
    camZ = camZ / this.zoomCurrent;

    const targetCamX = this.parallaxCurrent.x * 0.55;
    const targetCamY = camY + this.parallaxCurrent.y * 0.35;

    this.camera.position.x = THREE.MathUtils.lerp(this.camera.position.x, targetCamX, Math.min(1, dt * 3.5));
    this.camera.position.y = THREE.MathUtils.lerp(this.camera.position.y, targetCamY, Math.min(1, dt * 3.5));
    this.camera.position.z = THREE.MathUtils.lerp(this.camera.position.z, camZ, Math.min(1, dt * 3.2));

    this.cameraLookAt.y = THREE.MathUtils.lerp(this.cameraLookAt.y, lookY, Math.min(1, dt * 3.5));
    this.camera.lookAt(this.cameraLookAt);

    // Subtle recession of crystal ball during card showcase so card & bespoke 3D effects own the foreground
    const orbTargetZ = this.ritualPhase === 'DRAWN' || this.ritualPhase === 'REVEALED' ? -1.45 : 0;
    const orbTargetScale = this.ritualPhase === 'DRAWN' || this.ritualPhase === 'REVEALED' ? 0.88 : 1.0;
    this.crystalBall.group.position.z = THREE.MathUtils.lerp(
      this.crystalBall.group.position.z,
      orbTargetZ,
      Math.min(1, dt * 3.2)
    );
    const s = THREE.MathUtils.lerp(this.crystalBall.group.scale.x, orbTargetScale, Math.min(1, dt * 3.2));
    this.crystalBall.group.scale.setScalar(s);

    // Update sky & inner orb light
    this.skyUniforms.uTime.value = this.elapsed;
    this.skyUniforms.uClearance.value = this.crystalBall.clearance;
    this.orbLight.intensity = 0.85 + this.crystalBall.clearance * 1.9 + this.crystalBall.pulse * 1.8;

    this.starField.rotation.y += dt * 0.015;
    this.starField.rotation.x = Math.sin(this.elapsed * 0.08) * 0.04;

    const showChargeRing = this.ritualPhase === 'DORMANT';
    this.crystalBall.update(dt, this.elapsed, this.camera, showChargeRing);
    this.tarotSystem.update(dt, this.elapsed);

    // Emit subtle elemental omen sparks around hovered face-down orbiting tarot card
    if (this.ritualPhase === 'SELECTING') {
      this._omenSparkTimer -= dt;
      if (this._omenSparkTimer <= 0) {
        const hoverInfo = this.tarotSystem.getHoveredOrbitInfo();
        if (hoverInfo) {
          this._omenSparkTimer = 0.085;
          const elemCol = new THREE.Color(hoverInfo.color);
          const goldCol = new THREE.Color(this.theme.goldColor);
          const jitterPos = hoverInfo.pos.clone().add(
            new THREE.Vector3((Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 1.4, (Math.random() - 0.5) * 0.25)
          );
          this.cosmic.emitSparks(jitterPos, 2, elemCol, goldCol, 0.55);
        }
      }
    }

    if (this.ritualPhase === 'REVEALED') {
      this.cardEffects.setAnchorPosition(this.tarotSystem.getActiveAnchorPosition());
    }
    this.cardEffects.update(dt, this.camera);
    this.cosmic.update(dt);
    this.handTrail.update(dt);

    this.composer.render();
  }
}
