import * as THREE from 'three';
import { TAROT_DECK } from '../data/tarotDeck.js';
import { createTarotBackTexture, createTarotFrontTextures } from './TarotCardTextures.js';

function createCardGlowTexture() {
  const w = 128;
  const h = 216;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(w / 2, h / 2, 16, w / 2, h / 2, h * 0.52);
  g.addColorStop(0, 'rgba(255, 232, 160, 0.95)');
  g.addColorStop(0.55, 'rgba(255, 210, 120, 0.35)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutQuart(t) {
  return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
}

// Prismatic Holographic Gold-Foil Sheen Shader mounted over each revealed card front
const HOLO_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const HOLO_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;

  uniform sampler2D uFoilMap;
  uniform float uTime;
  uniform float uTiltX;
  uniform float uTiltY;
  uniform float uIntensity;
  uniform vec3 uAccentA;
  uniform vec3 uAccentB;

  void main() {
    vec4 foil = texture2D(uFoilMap, vUv);
    float mask = max(foil.r, max(foil.g, foil.b));
    if (mask < 0.05 || uIntensity <= 0.01) discard;

    // Sweeping specular diagonal sheen driven by 3D tilt & subtle ambient drift
    float diag = vUv.x * 0.85 + vUv.y * 0.65;
    float sheenPos = fract(uTime * 0.16 + uTiltX * 0.58 - uTiltY * 0.42);
    float dist = abs(fract(diag - sheenPos + 0.5) - 0.5);
    float glint = exp(-dist * 15.0);
    float broad = exp(-dist * 5.2) * 0.42;

    // Subtle prismatic opal-gold dispersion wave across embossed metallic motifs
    float phase = diag * 7.5 + uTiltX * 6.0 - uTiltY * 5.0 + uTime * 1.4;
    vec3 prism = vec3(
      0.78 + 0.22 * sin(phase),
      0.80 + 0.20 * sin(phase + 2.094),
      0.86 + 0.14 * sin(phase + 4.188)
    );
    vec3 tint = mix(mix(uAccentA, uAccentB, 0.5 + 0.5 * sin(phase * 0.7)), prism, 0.48);

    // Fine glitter sparkle along foil lines
    float sparkle = pow(0.5 + 0.5 * sin(vUv.x * 68.0 + uTiltX * 14.0) * cos(vUv.y * 92.0 - uTiltY * 14.0), 6.0);

    vec3 color = tint * (glint * 1.55 + broad + sparkle * 0.55) * mask * uIntensity;
    float alpha = clamp((glint * 0.92 + broad * 0.5 + sparkle * 0.35) * mask * uIntensity, 0.0, 0.95);
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(color, alpha);
  }
`;

export class TarotSystem {
  constructor(theme, callbacks = {}) {
    this.theme = theme;
    this.callbacks = callbacks;
    this.group = new THREE.Group();

    this.spreadMode = 'single'; // 'single' | 'three'
    this.visible = false;
    this.orbitAngle = 0;
    this.orbitVelocity = 0;
    this.hoveredIndex = -1;
    this.stageOffsetX = 0; // shifts stage slightly left when oracle drawer is open on wide screens
    this.pointerTiltTarget = new THREE.Vector2(0, 0);
    this.pointerTilt = new THREE.Vector2(0, 0);
    this._artworkCanvases = new Map();
    this._omenColor = new THREE.Color();
    this._goldColor = new THREE.Color(theme.goldColor);

    this.cards = [];
    this.drawnEntries = []; // { slotIndex, entry, card, reversed, revealed, flipProgress }
    this.activeInspectSlot = -1;

    this._backTex = createTarotBackTexture();
    this._glowTex = createCardGlowTexture();
    this._tmpVec = new THREE.Vector3();

    this._buildDeckMeshes();
  }

  _buildDeckMeshes() {
    const cardW = 1.06;
    const cardH = 1.82;
    const cardD = 0.026;
    const geo = new THREE.BoxGeometry(cardW, cardH, cardD);

    const edgeMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#f4cf7a'),
      emissive: new THREE.Color('#a87a2c'),
      emissiveIntensity: 0.45,
      metalness: 0.92,
      roughness: 0.22,
    });

    const backMat = new THREE.MeshStandardMaterial({
      map: this._backTex,
      roughness: 0.35,
      metalness: 0.28,
      emissive: new THREE.Color('#4a3b8c'),
      emissiveIntensity: 0.14,
    });

    const glowGeo = new THREE.PlaneGeometry(cardW * 1.56, cardH * 1.38);
    const holoGeo = new THREE.PlaneGeometry(cardW, cardH);

    TAROT_DECK.forEach((cardData, idx) => {
      const { map, foilMap, canvas } = createTarotFrontTextures(cardData, idx);
      this._artworkCanvases.set(cardData.id, canvas);

      const frontMat = new THREE.MeshStandardMaterial({
        map,
        emissiveMap: foilMap,
        emissive: new THREE.Color(cardData.primaryColor),
        emissiveIntensity: 0.36,
        roughness: 0.3,
        metalness: 0.36,
      });

      const materials = [edgeMat, edgeMat, edgeMat, edgeMat, frontMat, backMat];
      const holder = new THREE.Group();
      const mesh = new THREE.Mesh(geo, materials);
      mesh.userData.cardIndex = idx;
      holder.add(mesh);

      // Holographic iridescent foil sheen plane child of mesh (inherits reversed 180deg Z rotation!)
      const holoUniforms = {
        uFoilMap: { value: foilMap },
        uTime: { value: 0 },
        uTiltX: { value: 0 },
        uTiltY: { value: 0 },
        uIntensity: { value: 0 },
        uAccentA: { value: new THREE.Color(cardData.primaryColor) },
        uAccentB: { value: new THREE.Color(cardData.secondaryColor) },
      };
      const holoMat = new THREE.ShaderMaterial({
        vertexShader: HOLO_VERT,
        fragmentShader: HOLO_FRAG,
        uniforms: holoUniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const holoMesh = new THREE.Mesh(holoGeo, holoMat);
      holoMesh.position.z = cardD * 0.5 + 0.003;
      holoMesh.renderOrder = 6;
      mesh.add(holoMesh);

      const auraMat = new THREE.MeshBasicMaterial({
        map: this._glowTex,
        color: new THREE.Color(this.theme.goldColor),
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const aura = new THREE.Mesh(glowGeo, auraMat);
      aura.position.z = -0.024;
      aura.renderOrder = 4;
      holder.add(aura);

      holder.visible = false;
      this.group.add(holder);

      this.cards.push({
        index: idx,
        data: cardData,
        holder,
        mesh,
        frontMat,
        holoUniforms,
        aura,
        auraMat,
        state: 'HIDDEN', // HIDDEN | ORBIT | DRAWN | REVEALING | REVEALED | DISMISSED
        orbitSlot: idx,
        appearDelay: idx * 0.055,
        appearProgress: 0,
        reversed: false,
        spreadSlot: -1,
        flipProgress: 0,
        flashTriggered: false,
        targetPos: new THREE.Vector3(),
        targetRot: new THREE.Euler(),
        targetScale: 1,
        hoverAmount: 0,
      });
    });
  }

  applyTheme(theme) {
    this.theme = theme;
    this._goldColor.set(theme.goldColor);
    this.cards.forEach((c) => {
      if (c.state === 'ORBIT' || c.state === 'HIDDEN') {
        c.auraMat.color.set(theme.goldColor);
      }
    });
  }

  setPointerTilt(nx, ny) {
    this.pointerTiltTarget.set(
      THREE.MathUtils.clamp(nx, -1, 1),
      THREE.MathUtils.clamp(ny, -1, 1)
    );
  }

  getCardArtworkCanvas(cardId) {
    return this._artworkCanvases.get(cardId) || null;
  }

  getHoveredOrbitInfo() {
    if (this.hoveredIndex < 0) return null;
    const c = this.cards[this.hoveredIndex];
    if (!c || c.state !== 'ORBIT') return null;
    return {
      index: c.index,
      pos: c.holder.position.clone(),
      color: c.data.primaryColor,
    };
  }

  cycleRevealedSlot(direction = 1) {
    const revealed = this.drawnEntries.filter((d) => d.revealed);
    if (revealed.length <= 1) return null;
    const curPos = revealed.findIndex((d) => d.slotIndex === this.activeInspectSlot);
    const nextIdx = (curPos + (direction >= 0 ? 1 : -1) + revealed.length) % revealed.length;
    return this.focusRevealedSlot(revealed[nextIdx].slotIndex);
  }

  setSpreadMode(mode) {
    this.spreadMode = mode === 'three' ? 'three' : 'single';
  }

  setStageOffsetX(offsetX) {
    this.stageOffsetX = offsetX;
  }

  getRequiredDraws() {
    return this.spreadMode === 'three' ? 3 : 1;
  }

  getInteractiveMeshes() {
    const meshes = [];
    for (const c of this.cards) {
      if (c.holder.visible && (c.state === 'ORBIT' || c.state === 'DRAWN' || c.state === 'REVEALED')) {
        meshes.push(c.mesh);
      }
    }
    return meshes;
  }

  // Shuffle orbit order & materialize all 12 tarot cards around the crystal ball
  summonRing() {
    this.visible = true;
    this.drawnEntries = [];
    this.activeInspectSlot = -1;
    this.hoveredIndex = -1;
    this.orbitVelocity = 0.75;

    // Fisher-Yates shuffle of orbital slots so every session draws freshly shuffled Arcana
    const slots = this.cards.map((_, i) => i);
    for (let i = slots.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [slots[i], slots[j]] = [slots[j], slots[i]];
    }

    this.cards.forEach((c, idx) => {
      c.orbitSlot = slots[idx];
      c.state = 'ORBIT';
      c.appearProgress = 0;
      c.appearDelay = slots[idx] * 0.05;
      c.flipProgress = 0;
      c.flashTriggered = false;
      c.spreadSlot = -1;
      c.reversed = Math.random() < 0.28; // Authentic 28% reversed probability
      c.hoverAmount = 0;
      c.mesh.rotation.set(0, 0, c.reversed ? Math.PI : 0);
      c.frontMat.emissiveIntensity = 0.36;
      c.auraMat.color.set(this.theme.goldColor);
      c.auraMat.opacity = 0;
      c.holder.visible = true;
      c.holder.position.set(0, 0.25, 0);
      c.holder.scale.setScalar(0.01);
      c.holder.rotation.set(0, Math.PI, 0);
    });
  }

  hideAll() {
    this.visible = false;
    this.drawnEntries = [];
    this.activeInspectSlot = -1;
    this.hoveredIndex = -1;
    this.cards.forEach((c) => {
      c.state = 'HIDDEN';
      c.holder.visible = false;
    });
  }

  spinOrbit(deltaAngle) {
    this.orbitVelocity += deltaAngle;
    this.orbitVelocity = THREE.MathUtils.clamp(this.orbitVelocity, -3.5, 3.5);
  }

  setHoveredCard(cardIndex) {
    if (cardIndex !== this.hoveredIndex) {
      this.hoveredIndex = cardIndex;
      if (cardIndex >= 0 && this.cards[cardIndex]?.state === 'ORBIT') {
        this.callbacks.onCardHover?.(this.cards[cardIndex].data);
      }
    }
  }

  // Pick the front-most orbiting card (useful for webcam hand selection)
  getFrontmostOrbitCardIndex(camera) {
    let bestIdx = -1;
    let bestScore = -Infinity;
    for (const c of this.cards) {
      if (c.state !== 'ORBIT') continue;
      // Score prefers cards closest to camera (+Z) and near center X
      const pos = c.holder.position;
      const score = pos.z * 2.2 - Math.abs(pos.x) * 1.15;
      if (score > bestScore) {
        bestScore = score;
        bestIdx = c.index;
      }
    }
    return bestIdx;
  }

  drawCard(cardIndex) {
    const c = this.cards[cardIndex];
    if (!c || c.state !== 'ORBIT') return null;

    const needed = this.getRequiredDraws();
    if (this.drawnEntries.length >= needed) return null;

    const slotIndex = this.drawnEntries.length;
    c.state = 'DRAWN';
    c.spreadSlot = slotIndex;
    c.auraMat.color.set(c.data.primaryColor);

    const record = {
      slotIndex,
      entry: c,
      card: c.data,
      reversed: c.reversed,
      revealed: false,
    };
    this.drawnEntries.push(record);

    if (this.hoveredIndex === cardIndex) {
      this.hoveredIndex = -1;
    }

    // If all required cards are drawn, gently dismiss the remaining orbiting cards
    if (this.drawnEntries.length >= needed) {
      this.cards.forEach((other) => {
        if (other.state === 'ORBIT') {
          other.state = 'DISMISSED';
        }
      });
    }

    this.callbacks.onCardDrawn?.(record, this.drawnEntries.length, needed);
    return record;
  }

  revealNextUnrevealed() {
    const next = this.drawnEntries.find((d) => !d.revealed && d.entry.state === 'DRAWN');
    if (!next) return null;
    return this.revealDrawnSlot(next.slotIndex);
  }

  revealDrawnSlot(slotIndex) {
    const rec = this.drawnEntries[slotIndex];
    if (!rec || rec.revealed || rec.entry.state !== 'DRAWN') return null;

    rec.entry.state = 'REVEALING';
    rec.entry.flipProgress = 0;
    rec.entry.flashTriggered = false;
    this.activeInspectSlot = slotIndex;
    this.callbacks.onCardFlipStart?.(rec);
    return rec;
  }

  focusRevealedSlot(slotIndex) {
    const rec = this.drawnEntries[slotIndex];
    if (!rec || !rec.revealed) return null;
    this.activeInspectSlot = slotIndex;
    this.callbacks.onInspectRevealed?.(rec);
    return rec;
  }

  getActiveAnchorPosition() {
    if (this.activeInspectSlot >= 0 && this.drawnEntries[this.activeInspectSlot]) {
      return this.drawnEntries[this.activeInspectSlot].entry.holder.position.clone();
    }
    if (this.drawnEntries.length > 0) {
      return this.drawnEntries[this.drawnEntries.length - 1].entry.holder.position.clone();
    }
    return new THREE.Vector3(this.stageOffsetX, 0.35, 3.6);
  }

  allDrawn() {
    return this.drawnEntries.length >= this.getRequiredDraws();
  }

  allRevealed() {
    return this.allDrawn() && this.drawnEntries.every((d) => d.revealed);
  }

  _computeStagePosition(slotIndex, isFocused, isThreeMode) {
    if (!isThreeMode) {
      return {
        pos: new THREE.Vector3(this.stageOffsetX, 0.36, 4.1),
        rotY: 0.08 * (this.stageOffsetX < 0 ? 1 : 0),
        scale: 1.48,
      };
    }

    // Three-card spread arranged gracefully in an arc, completely clear of right Oracle drawer
    const xOffsets = [-1.52, 0, 1.52];
    const zOffsets = [3.2, 3.45, 3.2];
    const yawOffsets = [0.14, 0, -0.14];

    const extraZ = isFocused ? 0.42 : 0;
    const extraY = isFocused ? 0.12 : 0;
    const sc = isFocused ? 1.12 : 0.94;

    return {
      pos: new THREE.Vector3(
        this.stageOffsetX * 1.18 + xOffsets[slotIndex],
        0.28 + extraY,
        zOffsets[slotIndex] + extraZ
      ),
      rotY: yawOffsets[slotIndex],
      scale: sc,
    };
  }

  update(dt, elapsed) {
    if (!this.visible) return;

    // Smooth interactive 3D pointer tilt for revealed cards
    this.pointerTilt.lerp(this.pointerTiltTarget, Math.min(1, dt * 6.5));

    // Gentle orbital carousel rotation + momentum damping
    const baseOrbitSpeed = this.hoveredIndex >= 0 ? 0.08 : 0.24;
    this.orbitAngle += (baseOrbitSpeed + this.orbitVelocity) * dt;
    this.orbitVelocity *= Math.pow(0.14, dt);

    const totalOrbit = this.cards.length;
    const orbitRadiusX = 3.72;
    const orbitRadiusZ = 3.25;
    const isThree = this.spreadMode === 'three';

    for (const c of this.cards) {
      if (c.state === 'HIDDEN') continue;

      if (c.state === 'ORBIT') {
        // Materialize with staggered delay
        if (c.appearDelay > 0) {
          c.appearDelay = Math.max(0, c.appearDelay - dt);
        } else {
          c.appearProgress = Math.min(1, c.appearProgress + dt * 1.45);
        }
        const appear = easeOutCubic(c.appearProgress);

        const isHovered = c.index === this.hoveredIndex;
        c.hoverAmount = THREE.MathUtils.lerp(c.hoverAmount, isHovered ? 1 : 0, Math.min(1, dt * 10));

        const ang = (c.orbitSlot / totalOrbit) * Math.PI * 2 + this.orbitAngle;
        const radBoost = 1 + c.hoverAmount * 0.12;
        const x = Math.sin(ang) * orbitRadiusX * radBoost * appear;
        const z = Math.cos(ang) * orbitRadiusZ * radBoost * appear;
        const bob = Math.sin(elapsed * 1.9 + c.orbitSlot * 0.85) * 0.11;
        const y = 0.42 + bob + Math.sin(ang) * 0.24 + c.hoverAmount * 0.34;

        c.holder.position.lerp(this._tmpVec.set(x, y, z), Math.min(1, dt * 8.5));

        // Cards face outward around the ring with back facing camera (rotation.y + PI)
        const desiredRotY = ang + Math.PI;
        const desiredRotX = -0.08 - c.hoverAmount * 0.12;
        c.holder.rotation.x = THREE.MathUtils.lerp(c.holder.rotation.x, desiredRotX, Math.min(1, dt * 8));
        c.holder.rotation.y = desiredRotY;
        c.holder.rotation.z = THREE.MathUtils.lerp(
          c.holder.rotation.z,
          Math.sin(elapsed * 1.2 + c.orbitSlot) * 0.04,
          Math.min(1, dt * 6)
        );

        const sc = (0.86 + c.hoverAmount * 0.18) * appear;
        c.holder.scale.setScalar(Math.max(0.001, sc));

        // Subtle elemental omen color whispers when hovered in the tarot halo
        this._omenColor.copy(this._goldColor).lerp(new THREE.Color(c.data.primaryColor), c.hoverAmount * 0.65);
        c.auraMat.color.copy(this._omenColor);
        c.auraMat.opacity = 0.08 + c.hoverAmount * 0.78;
        c.holoUniforms.uIntensity.value = 0;
      } else if (c.state === 'DISMISSED') {
        // Gently fade & drift away into starlight behind orb
        c.holder.scale.lerp(this._tmpVec.set(0.001, 0.001, 0.001), Math.min(1, dt * 5.2));
        c.holder.position.y += dt * 0.9;
        c.auraMat.opacity = Math.max(0, c.auraMat.opacity - dt * 2.0);
        if (c.holder.scale.x < 0.02) {
          c.holder.visible = false;
          c.state = 'HIDDEN';
        }
      } else if (c.state === 'DRAWN') {
        const stage = this._computeStagePosition(c.spreadSlot, !isThree, isThree);
        const bob = Math.sin(elapsed * 2.2 + c.spreadSlot * 1.4) * 0.06;

        c.holder.position.lerp(
          this._tmpVec.set(stage.pos.x, stage.pos.y + bob, stage.pos.z),
          Math.min(1, dt * 6.0)
        );
        c.holder.scale.lerp(
          this._tmpVec.set(stage.scale, stage.scale, stage.scale),
          Math.min(1, dt * 6.0)
        );

        // Keep face-down (rotation.y ≈ PI + yaw) waiting dramatically for reveal
        const targetY = Math.PI + stage.rotY;
        const dy = ((targetY - c.holder.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        c.holder.rotation.y += dy * Math.min(1, dt * 7.5);
        c.holder.rotation.x = THREE.MathUtils.lerp(
          c.holder.rotation.x,
          Math.sin(elapsed * 1.4 + c.spreadSlot) * 0.04,
          Math.min(1, dt * 6)
        );
        c.holder.rotation.z = THREE.MathUtils.lerp(
          c.holder.rotation.z,
          Math.cos(elapsed * 1.2 + c.spreadSlot) * 0.03,
          Math.min(1, dt * 6)
        );
        c.auraMat.opacity = 0.42 + Math.sin(elapsed * 3.8 + c.spreadSlot) * 0.16;
      } else if (c.state === 'REVEALING') {
        const isFocused = c.spreadSlot === this.activeInspectSlot;
        const stage = this._computeStagePosition(c.spreadSlot, isFocused, isThree);
        c.flipProgress = Math.min(1, c.flipProgress + dt * 0.92);
        const eased = easeInOutQuart(c.flipProgress);

        // Dramatic lift slightly forward during mid-flip
        const arcZ = Math.sin(c.flipProgress * Math.PI) * 0.65;
        c.holder.position.lerp(
          this._tmpVec.set(stage.pos.x, stage.pos.y, stage.pos.z + arcZ),
          Math.min(1, dt * 8.0)
        );
        c.holder.scale.lerp(
          this._tmpVec.set(stage.scale, stage.scale, stage.scale),
          Math.min(1, dt * 7.0)
        );

        // Smooth flip from PI -> 0 (plus stage yaw)
        c.holder.rotation.y = THREE.MathUtils.lerp(Math.PI + stage.rotY, stage.rotY, eased);
        c.holder.rotation.x = Math.sin(c.flipProgress * Math.PI) * 0.18;
        c.holder.rotation.z = Math.sin(c.flipProgress * Math.PI) * -0.08;

        // Golden foil burst at mid-flip!
        if (!c.flashTriggered && c.flipProgress >= 0.48) {
          c.flashTriggered = true;
          c.frontMat.emissiveIntensity = 1.85;
          const rec = this.drawnEntries[c.spreadSlot];
          if (rec) {
            rec.revealed = true;
            this.callbacks.onCardRevealed?.(rec, c.holder.position.clone());
          }
        }

        c.frontMat.emissiveIntensity = THREE.MathUtils.lerp(c.frontMat.emissiveIntensity, 0.48, dt * 2.5);
        c.auraMat.opacity = 0.55 + Math.sin(c.flipProgress * Math.PI) * 0.45;
        c.holoUniforms.uTime.value = elapsed;
        c.holoUniforms.uTiltX.value = Math.sin(c.flipProgress * Math.PI) * 1.1;
        c.holoUniforms.uTiltY.value = 0.25;
        c.holoUniforms.uIntensity.value = c.flipProgress > 0.42 ? 1.45 : 0;

        if (c.flipProgress >= 1) {
          c.state = 'REVEALED';
        }
      } else if (c.state === 'REVEALED') {
        const isFocused = c.spreadSlot === this.activeInspectSlot;
        const stage = this._computeStagePosition(c.spreadSlot, isFocused, isThree);
        const bob = Math.sin(elapsed * 1.8 + c.spreadSlot * 1.6) * 0.05;

        c.holder.position.lerp(
          this._tmpVec.set(stage.pos.x, stage.pos.y + bob, stage.pos.z),
          Math.min(1, dt * 6.0)
        );
        c.holder.scale.lerp(
          this._tmpVec.set(stage.scale, stage.scale, stage.scale),
          Math.min(1, dt * 6.0)
        );

        // Interactive 3D tilt parallax driven by mouse / palm so holographic gold foil shimmers realistically!
        const interactiveY = isFocused ? this.pointerTilt.x * 0.26 : this.pointerTilt.x * 0.08;
        const interactiveX = isFocused ? -this.pointerTilt.y * 0.18 : -this.pointerTilt.y * 0.06;
        const swayY = stage.rotY + interactiveY + Math.sin(elapsed * 1.15 + c.spreadSlot) * (isFocused ? 0.06 : 0.04);
        const swayX = interactiveX + Math.cos(elapsed * 0.95 + c.spreadSlot) * 0.03;
        c.holder.rotation.y = THREE.MathUtils.lerp(c.holder.rotation.y, swayY, Math.min(1, dt * 7.5));
        c.holder.rotation.x = THREE.MathUtils.lerp(c.holder.rotation.x, swayX, Math.min(1, dt * 7.5));
        c.holder.rotation.z = THREE.MathUtils.lerp(c.holder.rotation.z, 0, Math.min(1, dt * 6));

        c.holoUniforms.uTime.value = elapsed;
        c.holoUniforms.uTiltX.value = this.pointerTilt.x * (isFocused ? 1.0 : 0.45);
        c.holoUniforms.uTiltY.value = this.pointerTilt.y * (isFocused ? 1.0 : 0.45);
        c.holoUniforms.uIntensity.value = THREE.MathUtils.lerp(
          c.holoUniforms.uIntensity.value,
          isFocused ? 1.18 : 0.55,
          Math.min(1, dt * 5)
        );

        c.frontMat.emissiveIntensity = THREE.MathUtils.lerp(
          c.frontMat.emissiveIntensity,
          isFocused ? 0.55 + Math.sin(elapsed * 2.6) * 0.12 : 0.3,
          Math.min(1, dt * 4)
        );
        c.auraMat.opacity = isFocused ? 0.45 + Math.sin(elapsed * 2.5) * 0.12 : 0.14;
      }
    }
  }
}
