import * as THREE from 'three';

function createStarFlareTex() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size / 2;

  const g = ctx.createRadialGradient(cx, cx, 0, cx, cx, cx);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.2, 'rgba(255,244,210,0.92)');
  g.addColorStop(0.55, 'rgba(165,180,255,0.28)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  // Subtle 4-point diamond starlight cross
  ctx.save();
  ctx.translate(cx, cx);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    const lg = ctx.createLinearGradient(0, 0, cx * 0.95, 0);
    lg.addColorStop(0, 'rgba(255,255,255,0.95)');
    lg.addColorStop(0.5, 'rgba(255,236,185,0.35)');
    lg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(cx * 0.95, 0);
    lg && ctx.lineTo(0, 4);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMeteorTailTex() {
  const w = 256;
  const h = 32;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Horizontal tapered meteor streak: bright right head -> transparent left tail
  const lg = ctx.createLinearGradient(0, h / 2, w, h / 2);
  lg.addColorStop(0, 'rgba(255, 255, 255, 0)');
  lg.addColorStop(0.45, 'rgba(170, 200, 255, 0.32)');
  lg.addColorStop(0.84, 'rgba(255, 232, 168, 0.88)');
  lg.addColorStop(1, 'rgba(255, 255, 255, 1)');

  ctx.fillStyle = lg;
  ctx.beginPath();
  ctx.moveTo(0, h / 2);
  ctx.quadraticCurveTo(w * 0.65, h * 0.2, w, h * 0.34);
  ctx.arc(w - 4, h / 2, h * 0.16, -Math.PI / 2, Math.PI / 2);
  ctx.quadraticCurveTo(w * 0.65, h * 0.8, 0, h / 2);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class CosmicPhenomena {
  constructor(theme, callbacks = {}) {
    this.theme = theme;
    this.callbacks = callbacks;
    this.group = new THREE.Group();

    this._starTex = createStarFlareTex();
    this._meteorTex = createMeteorTailTex();
    this.primaryColor = new THREE.Color(theme.goldColor);
    this.secondaryColor = new THREE.Color(theme.fresnelRimA);

    // 1. Wish Meteor Infusion state
    this.wishMeteors = [];

    // 2. Interactive Constellation Ribbon Brush state
    this.constellationNodes = []; // { pos, age, maxAge, strokeId, sprite }
    this.constellationLines = []; // { line, age, maxAge }
    this._strokeId = 0;
    this._lastNodePos = null;
    this._brushCharge = 0; // 0 .. 1 -> triggers Meteor Shower easter egg at 1.0
    this._meteorCooldown = 0;

    // 3. Full-Sky Meteor Shower state
    this.meteors = [];
    this.pendingMeteorSpawns = [];

    // 4. Shared transient spark pool (used by wish comet tail & meteor wakes)
    this._initSparkPool(280);
  }

  _initSparkPool(maxCount) {
    this._sparkMax = maxCount;
    this._sparkCursor = 0;
    this._sparkPos = new Float32Array(maxCount * 3);
    this._sparkVel = new Float32Array(maxCount * 3);
    this._sparkCol = new Float32Array(maxCount * 3);
    this._sparkLife = new Float32Array(maxCount);
    this._sparkMaxLife = new Float32Array(maxCount);

    for (let i = 0; i < maxCount; i++) {
      this._sparkPos[i * 3 + 1] = -999;
      this._sparkLife[i] = 0;
      this._sparkMaxLife[i] = 1;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this._sparkPos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this._sparkCol, 3));

    this._sparkMat = new THREE.PointsMaterial({
      map: this._starTex,
      size: 0.24,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this._sparkPoints = new THREE.Points(geo, this._sparkMat);
    this._sparkPoints.frustumCulled = false;
    this._sparkPoints.renderOrder = 11;
    this.group.add(this._sparkPoints);
  }

  applyTheme(theme) {
    this.theme = theme;
    this.primaryColor.set(theme.goldColor);
    this.secondaryColor.set(theme.fresnelRimA);
  }

  emitSparks(worldPos, count = 4, colorA = this.primaryColor, colorB = this.secondaryColor, speed = 0.85) {
    const tmp = new THREE.Color();
    for (let k = 0; k < count; k++) {
      const i = this._sparkCursor;
      this._sparkCursor = (this._sparkCursor + 1) % this._sparkMax;

      this._sparkPos[i * 3] = worldPos.x + (Math.random() - 0.5) * 0.14;
      this._sparkPos[i * 3 + 1] = worldPos.y + (Math.random() - 0.5) * 0.14;
      this._sparkPos[i * 3 + 2] = worldPos.z + (Math.random() - 0.5) * 0.14;

      this._sparkVel[i * 3] = (Math.random() - 0.5) * speed;
      this._sparkVel[i * 3 + 1] = (Math.random() - 0.3) * speed;
      this._sparkVel[i * 3 + 2] = (Math.random() - 0.5) * speed;

      const life = 0.55 + Math.random() * 0.65;
      this._sparkLife[i] = life;
      this._sparkMaxLife[i] = life;

      tmp.copy(colorA).lerp(colorB, Math.random());
      this._sparkCol[i * 3] = tmp.r;
      this._sparkCol[i * 3 + 1] = tmp.g;
      this._sparkCol[i * 3 + 2] = tmp.b;
    }
  }

  // =========================================================================
  // 1. 许愿注能流星 · 3D Helical Wish Meteor flying into the Crystal Ball Core
  // =========================================================================
  launchWishMeteor(targetPos, onImpact) {
    const c1 = this.primaryColor.clone();
    const c2 = this.secondaryColor.clone();

    const head = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this._starTex,
        color: '#fff6da',
        transparent: true,
        opacity: 1,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    head.scale.set(0.95, 0.95, 1);
    head.renderOrder = 14;
    this.group.add(head);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this._starTex,
        color: c1,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    halo.scale.set(1.65, 1.65, 1);
    halo.renderOrder = 13;
    this.group.add(halo);

    // Trail ribbon line following the comet
    const maxTrail = 28;
    const trailPts = new Float32Array(maxTrail * 3);
    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPts, 3));
    const trailMat = new THREE.LineBasicMaterial({
      color: c1,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const trailLine = new THREE.Line(trailGeo, trailMat);
    trailLine.frustumCulled = false;
    trailLine.renderOrder = 12;
    this.group.add(trailLine);

    const startSide = Math.random() > 0.5 ? 1 : -1;
    const startAngle = startSide > 0 ? 0.35 : Math.PI - 0.35;

    this.wishMeteors.push({
      head,
      halo,
      trailLine,
      trailHistory: [],
      maxTrail,
      targetPos: targetPos.clone(),
      startAngle,
      spinDir: startSide,
      age: 0,
      duration: 1.25,
      colorA: c1,
      colorB: c2,
      onImpact,
    });
  }

  // =========================================================================
  // 2. 凌空星轨画笔 · Constellation Starlight Brush
  // =========================================================================
  addConstellationPoint(worldPos) {
    if (this._lastNodePos && this._lastNodePos.distanceTo(worldPos) < 0.36) {
      this.emitSparks(worldPos, 1, this.primaryColor, this.secondaryColor, 0.35);
      return;
    }

    const nodePos = worldPos.clone();
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this._starTex,
        color: Math.random() > 0.4 ? this.primaryColor : this.secondaryColor,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const s = 0.24 + Math.random() * 0.22;
    sprite.scale.set(s, s, 1);
    sprite.position.copy(nodePos);
    sprite.renderOrder = 10;
    this.group.add(sprite);

    const node = {
      pos: nodePos,
      age: 0,
      maxAge: 4.8,
      strokeId: this._strokeId,
      baseScale: s,
      sprite,
    };

    // Connect to previous node in stroke + up to 2 nearby recent nodes to form authentic constellation webs
    const connections = [];
    if (this._lastNodePos) {
      connections.push(this._lastNodePos.clone());
    }
    for (let i = this.constellationNodes.length - 1; i >= Math.max(0, this.constellationNodes.length - 18); i--) {
      const other = this.constellationNodes[i];
      const d = other.pos.distanceTo(nodePos);
      if (d > 0.32 && d < 1.35 && connections.length < 3) {
        connections.push(other.pos.clone());
      }
    }

    connections.forEach((otherPos, idx) => {
      const geo = new THREE.BufferGeometry().setFromPoints([otherPos, nodePos]);
      const mat = new THREE.LineBasicMaterial({
        color: idx === 0 ? this.primaryColor : this.secondaryColor,
        transparent: true,
        opacity: idx === 0 ? 0.72 : 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const line = new THREE.Line(geo, mat);
      line.renderOrder = 9;
      this.group.add(line);
      this.constellationLines.push({
        line,
        age: 0,
        maxAge: 4.6,
        baseOpacity: idx === 0 ? 0.72 : 0.42,
      });
    });

    this.constellationNodes.push(node);
    this._lastNodePos = nodePos;
    this.emitSparks(nodePos, 3, this.primaryColor, this.secondaryColor, 0.52);

    // Cap node count gracefully
    while (this.constellationNodes.length > 90) {
      const old = this.constellationNodes.shift();
      this.group.remove(old.sprite);
      old.sprite.material.dispose();
    }

    // Charge cosmic resonance -> unleash Meteor Shower easter egg when full!
    if (this._meteorCooldown <= 0) {
      this._brushCharge = Math.min(1, this._brushCharge + 0.055);
      if (this._brushCharge >= 1) {
        this._brushCharge = 0;
        this._meteorCooldown = 7.5;
        this.triggerMeteorShower(28);
        this.callbacks.onMeteorShowerAuto?.();
      }
    }
  }

  endConstellationStroke() {
    this._strokeId++;
    this._lastNodePos = null;
  }

  // =========================================================================
  // 3. 漫天流金流星雨 · Cinematic Full-Sky Meteor Shower
  // =========================================================================
  triggerMeteorShower(count = 26) {
    for (let i = 0; i < count; i++) {
      this.pendingMeteorSpawns.push({
        delay: i * 0.13 + Math.random() * 0.18,
      });
    }
    this.callbacks.onMeteorShowerStart?.();
  }

  _spawnSingleMeteor() {
    const length = 2.4 + Math.random() * 2.8;
    const width = 0.16 + Math.random() * 0.16;
    const geo = new THREE.PlaneGeometry(length, width);
    const tint = Math.random() > 0.35 ? this.primaryColor : this.secondaryColor;
    const mat = new THREE.MeshBasicMaterial({
      map: this._meteorTex,
      color: tint,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);

    const head = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this._starTex,
        color: '#ffffff',
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    head.scale.set(0.55, 0.55, 1);
    head.position.set(length * 0.48, 0, 0);
    mesh.add(head);

    // Sweeping upper-right -> lower-left diagonal trajectory across cosmic sky
    const startX = -3.5 + Math.random() * 17.5;
    const startY = 4.6 + Math.random() * 4.5;
    const startZ = -5.5 - Math.random() * 9.0;
    mesh.position.set(startX, startY, startZ);

    const speed = 9.5 + Math.random() * 6.5;
    const angle = -Math.PI * (0.76 + (Math.random() - 0.5) * 0.08); // ~ -137 deg
    mesh.rotation.z = angle;

    const vx = Math.cos(angle) * speed;
    const vy = Math.sin(angle) * speed;

    mesh.renderOrder = 7;
    this.group.add(mesh);

    this.meteors.push({
      mesh,
      head,
      vx,
      vy,
      age: 0,
      duration: 1.05 + Math.random() * 0.65,
      sparkTimer: 0,
    });
  }

  update(dt) {
    if (this._meteorCooldown > 0) {
      this._meteorCooldown = Math.max(0, this._meteorCooldown - dt);
    }
    this._brushCharge = Math.max(0, this._brushCharge - dt * 0.06);

    // 1. Update Wish Meteors spiraling inward into crystal orb core
    for (let i = this.wishMeteors.length - 1; i >= 0; i--) {
      const m = this.wishMeteors[i];
      m.age += dt;
      const t = Math.min(1, m.age / m.duration);
      const ease = 1 - Math.pow(1 - t, 2.4);

      const radius = (1 - ease) * 3.85;
      const angle = m.startAngle + ease * Math.PI * 2.65 * m.spinDir;
      const px = m.targetPos.x + Math.cos(angle) * radius;
      const py = m.targetPos.y + Math.sin(t * Math.PI) * 1.45 * (1 - t * 0.45) + (1 - ease) * 1.35;
      const pz = m.targetPos.z + Math.sin(angle) * radius * 0.8 + (1 - ease) * 3.2;

      m.head.position.set(px, py, pz);
      m.halo.position.set(px, py, pz);

      const pulseScale = 0.85 + Math.sin(t * 24) * 0.15 + t * 0.55;
      m.head.scale.setScalar(0.95 * pulseScale);
      m.halo.scale.setScalar(1.75 * pulseScale);

      m.trailHistory.unshift(new THREE.Vector3(px, py, pz));
      if (m.trailHistory.length > m.maxTrail) m.trailHistory.pop();

      const arr = m.trailLine.geometry.attributes.position.array;
      for (let k = 0; k < m.maxTrail; k++) {
        const pt = m.trailHistory[Math.min(k, m.trailHistory.length - 1)];
        arr[k * 3] = pt.x;
        arr[k * 3 + 1] = pt.y;
        arr[k * 3 + 2] = pt.z;
      }
      m.trailLine.geometry.attributes.position.needsUpdate = true;

      this.emitSparks(m.head.position, 2, m.colorA, m.colorB, 0.72);

      if (t >= 1) {
        // Dramatic starlight impact burst!
        this.emitSparks(m.targetPos, 48, m.colorA, m.colorB, 2.8);
        m.onImpact?.(m.targetPos);

        this.group.remove(m.head);
        this.group.remove(m.halo);
        this.group.remove(m.trailLine);
        m.head.material.dispose();
        m.halo.material.dispose();
        m.trailLine.geometry.dispose();
        m.trailLine.material.dispose();
        this.wishMeteors.splice(i, 1);
      }
    }

    // 2. Update Constellation Brush nodes & lines
    for (let i = this.constellationNodes.length - 1; i >= 0; i--) {
      const n = this.constellationNodes[i];
      n.age += dt;
      const r = n.age / n.maxAge;
      if (r >= 1) {
        this.group.remove(n.sprite);
        n.sprite.material.dispose();
        this.constellationNodes.splice(i, 1);
      } else {
        const fade = r < 0.15 ? r / 0.15 : Math.pow(1 - (r - 0.15) / 0.85, 1.4);
        const twinkle = 0.82 + 0.25 * Math.sin(n.age * 6.5 + i);
        n.sprite.material.opacity = fade * twinkle;
        n.sprite.scale.setScalar(n.baseScale * (0.75 + fade * 0.45));
        n.sprite.position.y += dt * 0.05;
      }
    }

    for (let i = this.constellationLines.length - 1; i >= 0; i--) {
      const l = this.constellationLines[i];
      l.age += dt;
      const r = l.age / l.maxAge;
      if (r >= 1) {
        this.group.remove(l.line);
        l.line.geometry.dispose();
        l.line.material.dispose();
        this.constellationLines.splice(i, 1);
      } else {
        l.line.material.opacity = l.baseOpacity * Math.pow(1 - r, 1.5);
        l.line.position.y += dt * 0.05;
      }
    }

    // 3. Process pending meteor spawns & animate active meteors
    for (let i = this.pendingMeteorSpawns.length - 1; i >= 0; i--) {
      this.pendingMeteorSpawns[i].delay -= dt;
      if (this.pendingMeteorSpawns[i].delay <= 0) {
        this.pendingMeteorSpawns.splice(i, 1);
        this._spawnSingleMeteor();
      }
    }

    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const mt = this.meteors[i];
      mt.age += dt;
      const t = mt.age / mt.duration;
      if (t >= 1) {
        this.group.remove(mt.mesh);
        mt.mesh.geometry.dispose();
        mt.mesh.material.dispose();
        mt.head.material.dispose();
        this.meteors.splice(i, 1);
      } else {
        mt.mesh.position.x += mt.vx * dt;
        mt.mesh.position.y += mt.vy * dt;
        const env = Math.sin(t * Math.PI);
        mt.mesh.material.opacity = env * 0.95;
        mt.head.material.opacity = env;

        mt.sparkTimer -= dt;
        if (mt.sparkTimer <= 0) {
          mt.sparkTimer = 0.05;
          this.emitSparks(mt.mesh.position, 1, this.primaryColor, this.secondaryColor, 0.4);
        }
      }
    }

    // 4. Update transient spark pool
    const posAttr = this._sparkPoints.geometry.attributes.position;
    const colAttr = this._sparkPoints.geometry.attributes.color;
    for (let i = 0; i < this._sparkMax; i++) {
      if (this._sparkLife[i] <= 0) continue;
      this._sparkLife[i] -= dt;
      if (this._sparkLife[i] <= 0) {
        this._sparkPos[i * 3 + 1] = -999;
        continue;
      }
      this._sparkPos[i * 3] += this._sparkVel[i * 3] * dt;
      this._sparkPos[i * 3 + 1] += this._sparkVel[i * 3 + 1] * dt;
      this._sparkPos[i * 3 + 2] += this._sparkVel[i * 3 + 2] * dt;
      this._sparkVel[i * 3] *= 0.95;
      this._sparkVel[i * 3 + 1] *= 0.95;
      this._sparkVel[i * 3 + 2] *= 0.95;
    }
    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
  }
}
