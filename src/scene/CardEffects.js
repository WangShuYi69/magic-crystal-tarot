import * as THREE from 'three';

function createSoftParticleTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.28, 'rgba(255,248,230,0.88)');
  g.addColorStop(0.62, 'rgba(200,200,255,0.22)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRingTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size / 2;
  const g = ctx.createRadialGradient(cx, cx, cx * 0.56, cx, cx, cx);
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(0.5, 'rgba(255,242,200,0.35)');
  g.addColorStop(0.76, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.9, 'rgba(255,220,145,0.4)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStarFlareTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size / 2;
  ctx.clearRect(0, 0, size, size);

  const core = ctx.createRadialGradient(cx, cx, 0, cx, cx, cx * 0.65);
  core.addColorStop(0, 'rgba(255,255,255,1)');
  core.addColorStop(0.22, 'rgba(220,245,255,0.75)');
  core.addColorStop(0.6, 'rgba(130,190,255,0.18)');
  core.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = core;
  ctx.fillRect(0, 0, size, size);

  // 8-point crisp starlight spikes
  ctx.save();
  ctx.translate(cx, cx);
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    const len = i % 2 === 0 ? cx * 0.96 : cx * 0.62;
    const width = i % 2 === 0 ? 10 : 6;
    const g = ctx.createLinearGradient(0, 0, len, 0);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.45, 'rgba(215,242,255,0.45)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -width * 0.5);
    ctx.lineTo(len, 0);
    ctx.lineTo(0, width * 0.5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMoonPhaseTexture(phase) {
  // phase: -1 (new) -> 0 (half) -> 1 (full)
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size / 2;
  const r = 42;

  ctx.clearRect(0, 0, size, size);

  // Soft outer moonlight glow
  const glow = ctx.createRadialGradient(cx, cx, r * 0.7, cx, cx, cx);
  glow.addColorStop(0, 'rgba(200, 215, 255, 0.45)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cx, r, 0, Math.PI * 2);
  ctx.clip();

  ctx.fillStyle = '#e8f0ff';
  ctx.fillRect(0, 0, size, size);

  if (phase !== 0) {
    ctx.fillStyle = '#110f29';
    ctx.beginPath();
    const shift = phase * r * 1.15;
    ctx.arc(cx + shift, cx, r * 0.96, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.strokeStyle = 'rgba(235, 240, 255, 0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cx, r, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWheelSigilTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size / 2;
  ctx.translate(cx, cx);

  ctx.strokeStyle = '#ffdf88';
  ctx.fillStyle = '#ffdf88';

  [240, 224, 178, 132, 62].forEach((r, idx) => {
    ctx.lineWidth = idx === 0 ? 4 : 2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.lineWidth = i % 3 === 0 ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 62, Math.sin(a) * 62);
    ctx.lineTo(Math.cos(a) * 240, Math.sin(a) * 240);
    ctx.stroke();
  }

  const glyphs = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'];
  ctx.font = '600 28px "Segoe UI Symbol", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  glyphs.forEach((g, i) => {
    const a = (i / 12) * Math.PI * 2 + Math.PI / 12;
    ctx.save();
    ctx.rotate(a);
    ctx.translate(0, -200);
    ctx.fillText(g, 0, 0);
    ctx.restore();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class CardEffects {
  constructor() {
    this.group = new THREE.Group();
    this.anchorGroup = new THREE.Group();
    this.group.add(this.anchorGroup);

    this._particleTex = createSoftParticleTexture();
    this._ringTex = createRingTexture();
    this._flareTex = createStarFlareTexture();
    this._wheelTex = createWheelSigilTexture();
    this._moonTextures = [-0.65, -0.32, 0, 0.32, 0.65].map((p) => createMoonPhaseTexture(p));

    this.activeEffect = null;
    this.shockwaves = [];
    this.bursts = [];
  }

  triggerShockwave(worldPos, primaryHex = '#ffe099', secondaryHex = '#8d7bff', scale = 1.0) {
    // Expanding luminous shockwave ring
    const ringGeo = new THREE.PlaneGeometry(1.5, 1.5);
    const ringMat = new THREE.MeshBasicMaterial({
      map: this._ringTex,
      color: new THREE.Color(primaryHex),
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.position.copy(worldPos);
    ringMesh.renderOrder = 10;
    this.group.add(ringMesh);
    this.shockwaves.push({
      mesh: ringMesh,
      age: 0,
      duration: 1.05,
      maxScale: 5.4 * scale,
    });

    // Radial stardust burst
    const count = 90;
    const pos = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const c1 = new THREE.Color(primaryHex);
    const c2 = new THREE.Color(secondaryHex);
    const tmp = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const elev = (Math.random() - 0.5) * Math.PI * 0.85;
      const spd = (1.6 + Math.random() * 3.8) * scale;
      pos[i * 3] = worldPos.x;
      pos[i * 3 + 1] = worldPos.y;
      pos[i * 3 + 2] = worldPos.z;

      vel[i * 3] = Math.cos(a) * Math.cos(elev) * spd;
      vel[i * 3 + 1] = Math.sin(elev) * spd;
      vel[i * 3 + 2] = Math.sin(a) * Math.cos(elev) * spd * 0.55;

      tmp.copy(c1).lerp(c2, Math.random());
      col[i * 3] = tmp.r;
      col[i * 3 + 1] = tmp.g;
      col[i * 3 + 2] = tmp.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({
      map: this._particleTex,
      size: 0.24 * scale,
      vertexColors: true,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const pts = new THREE.Points(geo, mat);
    pts.renderOrder = 11;
    this.group.add(pts);
    this.bursts.push({
      points: pts,
      vel,
      age: 0,
      duration: 1.45,
    });
  }

  clearActiveEffect() {
    if (!this.activeEffect) return;
    const { root } = this.activeEffect;
    this.anchorGroup.remove(root);
    root.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
    this.activeEffect = null;
  }

  setAnchorPosition(pos) {
    if (pos) {
      this.anchorGroup.position.lerp(pos, 0.16);
    }
  }

  playCardEffect(card, worldPos) {
    this.clearActiveEffect();
    this.anchorGroup.position.copy(worldPos);
    this.triggerShockwave(worldPos, card.primaryColor, card.secondaryColor, 1.12);

    const root = new THREE.Group();
    this.anchorGroup.add(root);

    let updater = null;
    const c1 = new THREE.Color(card.primaryColor);
    const c2 = new THREE.Color(card.secondaryColor);

    switch (card.id) {
      case 'sun':
        updater = this._buildSunEffect(root, c1, c2);
        break;
      case 'moon':
        updater = this._buildMoonEffect(root, c1, c2);
        break;
      case 'star':
        updater = this._buildStarEffect(root, c1, c2);
        break;
      case 'wheel':
        updater = this._buildWheelEffect(root, c1, c2);
        break;
      case 'magician':
        updater = this._buildMagicianEffect(root, c1, c2);
        break;
      case 'lovers':
        updater = this._buildLoversEffect(root, c1, c2);
        break;
      case 'tower':
        updater = this._buildTowerEffect(root, c1, c2);
        break;
      case 'high_priestess':
        updater = this._buildHighPriestessEffect(root, c1, c2);
        break;
      case 'fool':
        updater = this._buildFoolEffect(root, c1, c2);
        break;
      case 'empress':
        updater = this._buildEmpressEffect(root, c1, c2);
        break;
      case 'death':
        updater = this._buildDeathEffect(root, c1, c2);
        break;
      case 'world':
      default:
        updater = this._buildWorldEffect(root, c1, c2);
        break;
    }

    this.activeEffect = {
      id: card.id,
      root,
      age: 0,
      updater,
    };
  }

  _makeParticleCloud(count, size, initFn) {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const meta = [];
    for (let i = 0; i < count; i++) {
      meta.push(initFn(i, pos, col));
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({
      map: this._particleTex,
      size,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const points = new THREE.Points(geo, mat);
    points.renderOrder = 8;
    return { points, pos, meta, mat };
  }

  // 1. THE SUN — Blazing solar corona, 16 rotating god-rays & ascending golden embers
  _buildSunEffect(root, c1, c2) {
    const backZ = -0.35;
    const corona = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this._flareTex,
        color: c1,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    corona.position.set(0, 0.1, backZ);
    corona.scale.set(4.8, 4.8, 1);
    root.add(corona);

    const raysGroup = new THREE.Group();
    raysGroup.position.set(0, 0.1, backZ - 0.05);
    const rayCount = 16;
    for (let i = 0; i < rayCount; i++) {
      const a = (i / rayCount) * Math.PI * 2;
      const len = i % 2 === 0 ? 3.2 : 2.3;
      const rayGeo = new THREE.PlaneGeometry(i % 2 === 0 ? 0.22 : 0.12, len);
      rayGeo.translate(0, len * 0.5 + 0.55, 0);
      const rayMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? c1 : c2,
        transparent: true,
        opacity: i % 2 === 0 ? 0.42 : 0.28,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const ray = new THREE.Mesh(rayGeo, rayMat);
      ray.rotation.z = a;
      raysGroup.add(ray);
    }
    root.add(raysGroup);

    const embers = this._makeParticleCloud(130, 0.19, (i, pos, col) => {
      const a = Math.random() * Math.PI * 2;
      const r = 0.4 + Math.random() * 1.9;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = -1.5 + Math.random() * 3.0;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 1.1;
      const tc = c1.clone().lerp(c2, Math.random());
      col[i * 3] = tc.r;
      col[i * 3 + 1] = tc.g;
      col[i * 3 + 2] = tc.b;
      return { a, r, speed: 0.45 + Math.random() * 0.9, phase: Math.random() * 6.28 };
    });
    root.add(embers.points);

    return (dt, age) => {
      const fadeIn = Math.min(1, age * 1.8);
      raysGroup.rotation.z += dt * 0.22;
      raysGroup.scale.setScalar(0.75 + fadeIn * 0.35 + Math.sin(age * 2.4) * 0.05);
      const cs = (4.2 + Math.sin(age * 3.0) * 0.35) * fadeIn;
      corona.scale.set(cs, cs, 1);

      const { pos, meta } = embers;
      for (let i = 0; i < meta.length; i++) {
        pos[i * 3 + 1] += meta[i].speed * dt;
        pos[i * 3] += Math.sin(age * 2.2 + meta[i].phase) * 0.18 * dt;
        if (pos[i * 3 + 1] > 2.2) {
          pos[i * 3 + 1] = -1.6;
          pos[i * 3] = Math.cos(meta[i].a + age) * meta[i].r;
        }
      }
      embers.points.geometry.attributes.position.needsUpdate = true;
    };
  }

  // 2. THE MOON — Floating 5-stage lunar phase arc & swirling violet-indigo tidal mist
  _buildMoonEffect(root, c1, c2) {
    const moonSprites = [];
    this._moonTextures.forEach((tex, idx) => {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: tex,
          transparent: true,
          opacity: 0.92,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const t = (idx - 2) / 2; // -1 .. 1
      sp.position.set(t * 1.48, 1.48 - Math.abs(t) * 0.38, -0.15);
      const s = idx === 2 ? 0.68 : 0.46;
      sp.scale.set(s, s, 1);
      root.add(sp);
      moonSprites.push({ sp, baseY: sp.position.y, s, idx });
    });

    const tide = this._makeParticleCloud(160, 0.28, (i, pos, col) => {
      const a = (i / 160) * Math.PI * 4;
      const r = 0.8 + Math.random() * 1.4;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = -1.15 + Math.sin(a * 2) * 0.35 + (Math.random() - 0.5) * 0.5;
      pos[i * 3 + 2] = Math.sin(a) * r * 0.55;
      const tc = c1.clone().lerp(c2, Math.random());
      col[i * 3] = tc.r;
      col[i * 3 + 1] = tc.g;
      col[i * 3 + 2] = tc.b;
      return { a, r, yOff: (Math.random() - 0.5) * 0.55, spd: 0.45 + Math.random() * 0.45 };
    });
    root.add(tide.points);

    return (dt, age) => {
      const fadeIn = Math.min(1, age * 1.6);
      moonSprites.forEach((m) => {
        m.sp.position.y = m.baseY + Math.sin(age * 1.8 + m.idx * 0.7) * 0.06;
        m.sp.material.opacity = fadeIn * (0.78 + Math.sin(age * 2.2 + m.idx) * 0.16);
      });

      const { pos, meta } = tide;
      for (let i = 0; i < meta.length; i++) {
        const ang = meta[i].a + age * meta[i].spd;
        pos[i * 3] = Math.cos(ang) * meta[i].r;
        pos[i * 3 + 1] = -0.95 + Math.sin(ang * 2.0) * 0.32 + meta[i].yOff;
        pos[i * 3 + 2] = Math.sin(ang) * meta[i].r * 0.52;
      }
      tide.points.geometry.attributes.position.needsUpdate = true;
    };
  }

  // 3. THE STAR — Sweeping meteor shower, radiant 8-pointed North Star flare & cyan ripples
  _buildStarEffect(root, c1, c2) {
    const northStar = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this._flareTex,
        color: c1,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    northStar.position.set(0, 1.38, -0.15);
    northStar.scale.set(2.3, 2.3, 1);
    root.add(northStar);

    // Expanding horizontal water ripples below card
    const ripples = [];
    for (let i = 0; i < 3; i++) {
      const rMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(2.6, 2.6),
        new THREE.MeshBasicMaterial({
          map: this._ringTex,
          color: c1,
          transparent: true,
          opacity: 0.6,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      );
      rMesh.rotation.x = -Math.PI / 2;
      rMesh.position.set(0, -1.25, 0);
      root.add(rMesh);
      ripples.push({ mesh: rMesh, phase: i / 3 });
    }

    // Diagonal shooting meteors
    const meteors = [];
    for (let i = 0; i < 14; i++) {
      const mGeo = new THREE.PlaneGeometry(0.06, 0.95);
      const mMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? c1 : c2,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const m = new THREE.Mesh(mGeo, mMat);
      m.rotation.z = -Math.PI * 0.3;
      const sx = -2.4 + Math.random() * 4.8;
      const sy = 1.4 + Math.random() * 1.8;
      m.position.set(sx, sy, -0.35 + (Math.random() - 0.5) * 0.6);
      root.add(m);
      meteors.push({
        mesh: m,
        speed: 2.2 + Math.random() * 2.2,
        resetX: -1.8 + Math.random() * 4.4,
        resetY: 1.8 + Math.random() * 1.2,
      });
    }

    return (dt, age) => {
      const pulse = 2.1 + Math.sin(age * 3.2) * 0.28;
      northStar.scale.set(pulse, pulse, 1);

      ripples.forEach((rp) => {
        const t = (age * 0.48 + rp.phase) % 1;
        const sc = 0.35 + t * 1.65;
        rp.mesh.scale.set(sc, sc, 1);
        rp.mesh.material.opacity = Math.sin(t * Math.PI) * 0.65;
      });

      meteors.forEach((mt) => {
        mt.mesh.position.x -= mt.speed * 0.85 * dt;
        mt.mesh.position.y -= mt.speed * 0.65 * dt;
        if (mt.mesh.position.y < -2.1 || mt.mesh.position.x < -3.1) {
          mt.mesh.position.set(mt.resetX, mt.resetY, -0.35 + (Math.random() - 0.5) * 0.5);
        }
      });
    };
  }

  // 4. WHEEL OF FORTUNE — Giant interlocking 3D golden zodiac clockwork wheels + comet sparks
  _buildWheelEffect(root, c1, c2) {
    const outerWheel = new THREE.Mesh(
      new THREE.PlaneGeometry(4.3, 4.3),
      new THREE.MeshBasicMaterial({
        map: this._wheelTex,
        color: c1,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    outerWheel.position.set(0, 0, -0.36);
    root.add(outerWheel);

    const innerWheel = new THREE.Mesh(
      new THREE.PlaneGeometry(2.85, 2.85),
      new THREE.MeshBasicMaterial({
        map: this._wheelTex,
        color: c2,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    innerWheel.position.set(0, 0, -0.26);
    root.add(innerWheel);

    const torusRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.75, 0.025, 10, 64),
      new THREE.MeshBasicMaterial({
        color: c1,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    torusRing.position.z = -0.2;
    root.add(torusRing);

    const sparks = this._makeParticleCloud(95, 0.16, (i, pos, col) => {
      const a = (i / 95) * Math.PI * 2;
      const r = 1.65 + (Math.random() - 0.5) * 0.4;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = Math.sin(a) * r;
      pos[i * 3 + 2] = -0.18 + (Math.random() - 0.5) * 0.3;
      const tc = c1.clone().lerp(c2, Math.random());
      col[i * 3] = tc.r;
      col[i * 3 + 1] = tc.g;
      col[i * 3 + 2] = tc.b;
      return { a, r, spd: 0.6 + Math.random() * 0.8 };
    });
    root.add(sparks.points);

    return (dt, age) => {
      const unfurl = Math.min(1, age * 1.45);
      const ease = 1 - Math.pow(1 - unfurl, 3);
      outerWheel.scale.setScalar(0.35 + ease * 0.65);
      innerWheel.scale.setScalar(0.35 + ease * 0.65);
      outerWheel.rotation.z -= dt * 0.42;
      innerWheel.rotation.z += dt * 0.78;
      torusRing.rotation.x = Math.sin(age * 0.9) * 0.35;
      torusRing.rotation.y = Math.cos(age * 0.8) * 0.35;

      const { pos, meta } = sparks;
      for (let i = 0; i < meta.length; i++) {
        const ang = meta[i].a + age * meta[i].spd;
        pos[i * 3] = Math.cos(ang) * meta[i].r * (0.4 + ease * 0.6);
        pos[i * 3 + 1] = Math.sin(ang) * meta[i].r * (0.4 + ease * 0.6);
      }
      sparks.points.geometry.attributes.position.needsUpdate = true;
    };
  }

  // 5. THE MAGICIAN — 4 floating elemental crystals orbiting on tilted alchemy ring + hexagram
  _buildMagicianEffect(root, c1, c2) {
    const orbitGroup = new THREE.Group();
    orbitGroup.rotation.x = 0.48;
    orbitGroup.rotation.z = -0.22;
    root.add(orbitGroup);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.52, 0.018, 8, 64),
      new THREE.MeshBasicMaterial({
        color: c1,
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    ring.rotation.x = Math.PI / 2;
    orbitGroup.add(ring);

    const elemColors = ['#ff5e4d', '#4cc9ff', '#5ee69c', '#ffd66b'];
    const beacons = elemColors.map((hex, i) => {
      const holder = new THREE.Group();
      const angle = (i / 4) * Math.PI * 2;
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.16, 0),
        new THREE.MeshStandardMaterial({
          color: hex,
          emissive: hex,
          emissiveIntensity: 1.9,
          roughness: 0.15,
          metalness: 0.3,
        })
      );
      const glow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this._particleTex,
          color: hex,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      glow.scale.set(0.85, 0.85, 1);
      holder.add(crystal);
      holder.add(glow);
      holder.position.set(Math.cos(angle) * 1.52, 0, Math.sin(angle) * 1.52);
      orbitGroup.add(holder);
      return { holder, crystal, baseAngle: angle };
    });

    // Sacred alchemy sigil behind card
    const sigil = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 3.2),
      new THREE.MeshBasicMaterial({
        map: this._wheelTex,
        color: c2,
        transparent: true,
        opacity: 0.5,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    sigil.position.z = -0.32;
    root.add(sigil);

    return (dt, age) => {
      orbitGroup.rotation.y += dt * 1.15;
      sigil.rotation.z += dt * 0.35;
      beacons.forEach((b, i) => {
        b.crystal.rotation.y += dt * 2.4;
        b.crystal.rotation.x += dt * 1.3;
        b.holder.position.y = Math.sin(age * 2.8 + i * 1.57) * 0.18;
      });
    };
  }

  // 6. THE LOVERS — Twin rose-gold & champagne double-helix particle ribbons + resonance rings
  _buildLoversEffect(root, c1, c2) {
    const helix = this._makeParticleCloud(170, 0.18, (i, pos, col) => {
      const strand = i % 2;
      const t = (i / 170) * 1.0;
      const tc = strand === 0 ? c1 : c2;
      col[i * 3] = tc.r;
      col[i * 3 + 1] = tc.g;
      col[i * 3 + 2] = tc.b;
      return { strand, t, jitter: (Math.random() - 0.5) * 0.18 };
    });
    root.add(helix.points);

    const heartRings = [];
    for (let i = 0; i < 2; i++) {
      const rm = new THREE.Mesh(
        new THREE.PlaneGeometry(2.8, 2.8),
        new THREE.MeshBasicMaterial({
          map: this._ringTex,
          color: i === 0 ? c1 : c2,
          transparent: true,
          opacity: 0.55,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      );
      rm.position.z = -0.25;
      root.add(rm);
      heartRings.push({ mesh: rm, phase: i * 0.5 });
    }

    return (dt, age) => {
      const { pos, meta } = helix;
      for (let i = 0; i < meta.length; i++) {
        const m = meta[i];
        const u = (m.t + age * 0.22) % 1;
        const y = -1.6 + u * 3.2;
        const ang = u * Math.PI * 5.0 + m.strand * Math.PI + age * 1.4;
        const rad = 0.85 + Math.sin(u * Math.PI) * 0.45;
        pos[i * 3] = Math.cos(ang) * rad + m.jitter;
        pos[i * 3 + 1] = y;
        pos[i * 3 + 2] = Math.sin(ang) * rad * 0.62;
      }
      helix.points.geometry.attributes.position.needsUpdate = true;

      heartRings.forEach((hr) => {
        const t = (age * 0.55 + hr.phase) % 1;
        hr.mesh.scale.setScalar(0.55 + t * 1.35);
        hr.mesh.material.opacity = Math.sin(t * Math.PI) * 0.58;
      });
    };
  }

  // 7. THE TOWER — Dynamic jagged 3D violet-gold lightning bolts & suspended crystal shards
  _buildTowerEffect(root, c1, c2) {
    const bolts = [];
    const buildBoltPoints = (xStart, xEnd) => {
      const pts = [];
      const segs = 9;
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        pts.push(
          new THREE.Vector3(
            THREE.MathUtils.lerp(xStart, xEnd, t) + (i > 0 && i < segs ? (Math.random() - 0.5) * 0.55 : 0),
            THREE.MathUtils.lerp(2.4, -1.6, t),
            -0.18 + (Math.random() - 0.5) * 0.35
          )
        );
      }
      return pts;
    };

    for (let i = 0; i < 4; i++) {
      const geo = new THREE.BufferGeometry().setFromPoints(buildBoltPoints(-1.2 + i * 0.8, -0.8 + i * 0.55));
      const mat = new THREE.LineBasicMaterial({
        color: i % 2 === 0 ? c2 : c1,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
      });
      const line = new THREE.Line(geo, mat);
      line.renderOrder = 10;
      root.add(line);
      bolts.push({ line, nextFlicker: i * 0.14, xStart: -1.4 + i * 0.95, xEnd: -0.9 + i * 0.6 });
    }

    // Floating shattered obsidian-gold crystal shards
    const shards = [];
    const shardGeo = new THREE.TetrahedronGeometry(0.12, 0);
    for (let i = 0; i < 24; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: i % 3 === 0 ? c2 : '#2b1846',
        emissive: i % 2 === 0 ? c1 : c2,
        emissiveIntensity: 1.1,
        roughness: 0.25,
        metalness: 0.75,
      });
      const mesh = new THREE.Mesh(shardGeo, mat);
      const a = Math.random() * Math.PI * 2;
      const r = 0.85 + Math.random() * 1.25;
      mesh.position.set(Math.cos(a) * r, (Math.random() - 0.5) * 2.4, (Math.random() - 0.5) * 0.9);
      mesh.scale.setScalar(0.55 + Math.random() * 1.0);
      root.add(mesh);
      shards.push({
        mesh,
        a,
        r,
        baseY: mesh.position.y,
        rx: (Math.random() - 0.5) * 2.2,
        ry: (Math.random() - 0.5) * 2.2,
      });
    }

    return (dt, age) => {
      bolts.forEach((b) => {
        b.nextFlicker -= dt;
        if (b.nextFlicker <= 0) {
          b.nextFlicker = 0.16 + Math.random() * 0.45;
          b.line.geometry.setFromPoints(buildBoltPoints(b.xStart, b.xEnd));
          b.line.material.opacity = 0.95;
        } else {
          b.line.material.opacity = Math.max(0.08, b.line.material.opacity - dt * 2.8);
        }
      });

      shards.forEach((s, idx) => {
        s.mesh.rotation.x += s.rx * dt;
        s.mesh.rotation.y += s.ry * dt;
        s.mesh.position.y = s.baseY + Math.sin(age * 1.4 + idx) * 0.14;
      });
    };
  }

  // 8. HIGH PRIESTESS — Silver crescent above pouring a luminous moonlit waterfall into ripples
  _buildHighPriestessEffect(root, c1, c2) {
    const crescent = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this._moonTextures[0],
        color: c1,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    crescent.position.set(0, 1.48, -0.1);
    crescent.scale.set(0.95, 0.95, 1);
    root.add(crescent);

    const cascade = this._makeParticleCloud(170, 0.17, (i, pos, col) => {
      pos[i * 3] = (Math.random() - 0.5) * 1.7;
      pos[i * 3 + 1] = -1.4 + Math.random() * 3.0;
      pos[i * 3 + 2] = -0.25 + (Math.random() - 0.5) * 0.55;
      const tc = c1.clone().lerp(c2, Math.random());
      col[i * 3] = tc.r;
      col[i * 3 + 1] = tc.g;
      col[i * 3 + 2] = tc.b;
      return { baseX: pos[i * 3], speed: 0.8 + Math.random() * 1.1, phase: Math.random() * 6.28 };
    });
    root.add(cascade.points);

    const poolRing = new THREE.Mesh(
      new THREE.PlaneGeometry(2.9, 2.9),
      new THREE.MeshBasicMaterial({
        map: this._ringTex,
        color: c1,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    poolRing.rotation.x = -Math.PI / 2;
    poolRing.position.set(0, -1.32, 0);
    root.add(poolRing);

    return (dt, age) => {
      crescent.position.y = 1.48 + Math.sin(age * 1.6) * 0.06;
      const rs = 0.85 + Math.sin(age * 2.1) * 0.15;
      poolRing.scale.set(rs, rs, 1);

      const { pos, meta } = cascade;
      for (let i = 0; i < meta.length; i++) {
        pos[i * 3 + 1] -= meta[i].speed * dt;
        pos[i * 3] = meta[i].baseX + Math.sin(age * 2.0 + meta[i].phase) * 0.08;
        if (pos[i * 3 + 1] < -1.38) {
          pos[i * 3 + 1] = 1.55;
        }
      }
      cascade.points.geometry.attributes.position.needsUpdate = true;
    };
  }

  // 9. THE FOOL — Spiraling luminous dawn feathers & joyful golden wind vortex
  _buildFoolEffect(root, c1, c2) {
    const feathers = [];
    const fGeo = new THREE.PlaneGeometry(0.14, 0.42);
    for (let i = 0; i < 20; i++) {
      const fMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? c1 : c2,
        transparent: true,
        opacity: 0.82,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const m = new THREE.Mesh(fGeo, fMat);
      const a = (i / 20) * Math.PI * 2;
      const r = 0.9 + Math.random() * 0.95;
      const y = -1.6 + Math.random() * 3.2;
      m.position.set(Math.cos(a) * r, y, Math.sin(a) * r * 0.6);
      root.add(m);
      feathers.push({ mesh: m, a, r, spd: 0.65 + Math.random() * 0.65, rise: 0.45 + Math.random() * 0.45 });
    }

    const breeze = this._makeParticleCloud(120, 0.16, (i, pos, col) => {
      const a = Math.random() * Math.PI * 2;
      const r = 0.65 + Math.random() * 1.4;
      const y = -1.5 + Math.random() * 3.0;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = Math.sin(a) * r * 0.55;
      const tc = c1.clone().lerp(c2, Math.random());
      col[i * 3] = tc.r;
      col[i * 3 + 1] = tc.g;
      col[i * 3 + 2] = tc.b;
      return { a, r, spd: 1.0 + Math.random() * 0.8, rise: 0.65 + Math.random() * 0.65 };
    });
    root.add(breeze.points);

    return (dt, age) => {
      feathers.forEach((f) => {
        f.a += f.spd * dt;
        f.mesh.position.x = Math.cos(f.a) * f.r;
        f.mesh.position.z = Math.sin(f.a) * f.r * 0.55;
        f.mesh.position.y += f.rise * dt;
        f.mesh.rotation.z = Math.sin(age * 2.5 + f.a) * 0.7;
        f.mesh.rotation.y += dt * 1.6;
        if (f.mesh.position.y > 2.1) f.mesh.position.y = -1.7;
      });

      const { pos, meta } = breeze;
      for (let i = 0; i < meta.length; i++) {
        meta[i].a += meta[i].spd * dt;
        pos[i * 3] = Math.cos(meta[i].a) * meta[i].r;
        pos[i * 3 + 2] = Math.sin(meta[i].a) * meta[i].r * 0.55;
        pos[i * 3 + 1] += meta[i].rise * dt;
        if (pos[i * 3 + 1] > 2.1) pos[i * 3 + 1] = -1.65;
      }
      breeze.points.geometry.attributes.position.needsUpdate = true;
    };
  }

  // 10. THE EMPRESS — Blooming spiral of emerald-gold botanical petals & luminous pollen
  _buildEmpressEffect(root, c1, c2) {
    const petals = [];
    const pGeo = new THREE.CircleGeometry(0.13, 6);
    pGeo.scale(0.65, 1.45, 1);

    for (let i = 0; i < 28; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? c2 : c1,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const m = new THREE.Mesh(pGeo, mat);
      const a = (i / 28) * Math.PI * 2;
      const r = 0.85 + Math.random() * 1.25;
      m.position.set(Math.cos(a) * r, -1.2 + Math.random() * 2.6, Math.sin(a) * r * 0.5);
      root.add(m);
      petals.push({ mesh: m, a, r, baseY: m.position.y, spd: 0.45 + Math.random() * 0.4 });
    }

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this._flareTex,
        color: c1,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    halo.position.z = -0.35;
    halo.scale.set(3.8, 3.8, 1);
    root.add(halo);

    return (dt, age) => {
      const hs = 3.5 + Math.sin(age * 2.0) * 0.35;
      halo.scale.set(hs, hs, 1);
      petals.forEach((p, idx) => {
        p.a += p.spd * dt;
        p.mesh.position.x = Math.cos(p.a) * p.r;
        p.mesh.position.z = Math.sin(p.a) * p.r * 0.52;
        p.mesh.position.y = p.baseY + Math.sin(age * 1.6 + idx) * 0.28;
        p.mesh.rotation.x += dt * 1.4;
        p.mesh.rotation.z += dt * 1.1;
      });
    };
  }

  // 11. DEATH / REBIRTH — Obsidian solar eclipse disc with blazing violet corona & phoenix embers
  _buildDeathEffect(root, c1, c2) {
    const corona = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this._ringTex,
        color: c1,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    corona.position.set(0, 0.15, -0.34);
    corona.scale.set(3.4, 3.4, 1);
    root.add(corona);

    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(1.12, 48),
      new THREE.MeshBasicMaterial({
        color: 0x05020a,
        transparent: true,
        opacity: 0.88,
      })
    );
    disc.position.set(0, 0.15, -0.32);
    root.add(disc);

    const phoenix = this._makeParticleCloud(140, 0.2, (i, pos, col) => {
      const a = Math.random() * Math.PI * 2;
      const r = 0.8 + Math.random() * 1.15;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = -1.5 + Math.random() * 3.0;
      pos[i * 3 + 2] = -0.15 + (Math.random() - 0.5) * 0.7;
      const tc = c1.clone().lerp(c2, Math.random());
      col[i * 3] = tc.r;
      col[i * 3 + 1] = tc.g;
      col[i * 3 + 2] = tc.b;
      return { a, r, spd: 0.55 + Math.random() * 0.85, phase: Math.random() * 6.28 };
    });
    root.add(phoenix.points);

    return (dt, age) => {
      const cs = 3.25 + Math.sin(age * 2.4) * 0.22;
      corona.scale.set(cs, cs, 1);

      const { pos, meta } = phoenix;
      for (let i = 0; i < meta.length; i++) {
        pos[i * 3 + 1] += meta[i].spd * dt;
        pos[i * 3] += Math.sin(age * 2.5 + meta[i].phase) * 0.22 * dt;
        if (pos[i * 3 + 1] > 2.2) {
          pos[i * 3 + 1] = -1.6;
          pos[i * 3] = Math.cos(meta[i].a + age) * meta[i].r;
        }
      }
      phoenix.points.geometry.attributes.position.needsUpdate = true;
    };
  }

  // 12. THE WORLD — Grand cosmic golden laurel halo + expanding galaxy stardust dome
  _buildWorldEffect(root, c1, c2) {
    const laurelGroup = new THREE.Group();
    root.add(laurelGroup);

    const outerTorus = new THREE.Mesh(
      new THREE.TorusGeometry(1.62, 0.032, 12, 72),
      new THREE.MeshBasicMaterial({
        color: c1,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    laurelGroup.add(outerTorus);

    const secondTorus = new THREE.Mesh(
      new THREE.TorusGeometry(1.92, 0.018, 10, 72),
      new THREE.MeshBasicMaterial({
        color: c2,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    secondTorus.rotation.x = 0.62;
    laurelGroup.add(secondTorus);

    const dome = this._makeParticleCloud(210, 0.17, (i, pos, col) => {
      const u = Math.random();
      const v = Math.random();
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      const rad = 1.2 + Math.random() * 1.9;
      pos[i * 3] = rad * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = rad * Math.cos(phi);
      pos[i * 3 + 2] = rad * Math.sin(phi) * Math.sin(theta) * 0.7;
      const tc = c1.clone().lerp(c2, Math.random());
      col[i * 3] = tc.r;
      col[i * 3 + 1] = tc.g;
      col[i * 3 + 2] = tc.b;
      return { rad };
    });
    root.add(dome.points);

    return (dt, age) => {
      const unfurl = Math.min(1, age * 1.3);
      const ease = 1 - Math.pow(1 - unfurl, 3);
      laurelGroup.scale.setScalar(0.45 + ease * 0.55);
      outerTorus.rotation.z += dt * 0.32;
      secondTorus.rotation.y += dt * 0.55;
      secondTorus.rotation.z -= dt * 0.25;
      dome.points.rotation.y += dt * 0.22;
      dome.points.rotation.x = Math.sin(age * 0.45) * 0.18;
      dome.points.scale.setScalar(0.5 + ease * 0.55);
    };
  }

  update(dt, camera) {
    // Update active bespoke card spectacle
    if (this.activeEffect) {
      this.activeEffect.age += dt;
      if (this.activeEffect.updater) {
        this.activeEffect.updater(dt, this.activeEffect.age);
      }
    }

    // Update one-shot shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.age += dt;
      const t = sw.age / sw.duration;
      if (t >= 1) {
        this.group.remove(sw.mesh);
        sw.mesh.geometry.dispose();
        sw.mesh.material.dispose();
        this.shockwaves.splice(i, 1);
      } else {
        const ease = 1 - Math.pow(1 - t, 3);
        const s = 0.4 + ease * sw.maxScale;
        sw.mesh.scale.set(s, s, 1);
        sw.mesh.lookAt(camera.position);
        sw.mesh.material.opacity = (1 - t) * 0.9;
      }
    }

    // Update radial stardust bursts
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.age += dt;
      const t = b.age / b.duration;
      if (t >= 1) {
        this.group.remove(b.points);
        b.points.geometry.dispose();
        b.points.material.dispose();
        this.bursts.splice(i, 1);
      } else {
        const attr = b.points.geometry.attributes.position;
        const arr = attr.array;
        for (let k = 0; k < arr.length; k += 3) {
          arr[k] += b.vel[k] * dt;
          arr[k + 1] += b.vel[k + 1] * dt;
          arr[k + 2] += b.vel[k + 2] * dt;
          b.vel[k] *= 0.96;
          b.vel[k + 1] *= 0.96;
          b.vel[k + 2] *= 0.96;
        }
        attr.needsUpdate = true;
        b.points.material.opacity = Math.pow(1 - t, 1.35);
      }
    }
  }
}
