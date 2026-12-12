import * as THREE from 'three';

function createSparkTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.25, 'rgba(255,244,210,0.9)');
  g.addColorStop(0.6, 'rgba(180,165,255,0.28)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class HandTrail {
  constructor(theme, maxParticles = 240) {
    this.maxParticles = maxParticles;
    this.cursor = 0;
    this.colorA = new THREE.Color(theme.trailColor);
    this.colorB = new THREE.Color(theme.trailSecondary);

    this.positions = new Float32Array(maxParticles * 3);
    this.colors = new Float32Array(maxParticles * 3);
    this.sizes = new Float32Array(maxParticles);
    this.velocities = new Float32Array(maxParticles * 3);
    this.life = new Float32Array(maxParticles);
    this.maxLife = new Float32Array(maxParticles);

    for (let i = 0; i < maxParticles; i++) {
      this.positions[i * 3 + 1] = -999;
      this.life[i] = 0;
      this.maxLife[i] = 1;
      this.sizes[i] = 0;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(this.sizes, 1));

    const tex = createSparkTexture();
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: tex },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      },
      vertexShader: /* glsl */ `
        attribute float aSize;
        varying vec3 vColor;
        uniform float uPixelRatio;
        void main() {
          vColor = color;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * uPixelRatio * (220.0 / max(1.0, -mvPos.z));
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        varying vec3 vColor;
        void main() {
          vec4 tex = texture2D(uMap, gl_PointCoord);
          if (tex.a < 0.02) discard;
          gl_FragColor = vec4(vColor * tex.rgb * 1.45, tex.a);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
    });

    this.points = new THREE.Points(geo, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 12;

    // Floating luminous palm cursor orb
    this.cursorMat = new THREE.SpriteMaterial({
      map: tex,
      color: this.colorA.clone(),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.cursorSprite = new THREE.Sprite(this.cursorMat);
    this.cursorSprite.scale.set(0.42, 0.42, 1);
    this.cursorSprite.renderOrder = 13;

    this.group = new THREE.Group();
    this.group.add(this.points);
    this.group.add(this.cursorSprite);
    this._tmpColor = new THREE.Color();
  }

  applyTheme(theme) {
    this.colorA.set(theme.trailColor);
    this.colorB.set(theme.trailSecondary);
    this.cursorMat.color.copy(this.colorA);
  }

  emit(worldPos, count = 3, spread = 0.08, speed = 0.35) {
    for (let k = 0; k < count; k++) {
      const i = this.cursor;
      this.cursor = (this.cursor + 1) % this.maxParticles;

      this.positions[i * 3] = worldPos.x + (Math.random() - 0.5) * spread;
      this.positions[i * 3 + 1] = worldPos.y + (Math.random() - 0.5) * spread;
      this.positions[i * 3 + 2] = worldPos.z + (Math.random() - 0.5) * spread;

      this.velocities[i * 3] = (Math.random() - 0.5) * speed;
      this.velocities[i * 3 + 1] = (Math.random() * 0.7 + 0.15) * speed;
      this.velocities[i * 3 + 2] = (Math.random() - 0.5) * speed;

      const lifeSpan = 0.45 + Math.random() * 0.55;
      this.life[i] = lifeSpan;
      this.maxLife[i] = lifeSpan;
      this.sizes[i] = 0.42 + Math.random() * 0.55;

      this._tmpColor.copy(this.colorA).lerp(this.colorB, Math.random());
      this.colors[i * 3] = this._tmpColor.r;
      this.colors[i * 3 + 1] = this._tmpColor.g;
      this.colors[i * 3 + 2] = this._tmpColor.b;
    }
  }

  setCursor(worldPos, visible, pinching = false) {
    if (visible && worldPos) {
      this.cursorSprite.position.lerp(worldPos, 0.38);
      this.cursorMat.opacity = THREE.MathUtils.lerp(this.cursorMat.opacity, pinching ? 0.95 : 0.65, 0.25);
      const s = pinching ? 0.62 : 0.38;
      this.cursorSprite.scale.set(s, s, 1);
      this.cursorMat.color.copy(pinching ? this.colorA : this.colorB).lerp(this.colorA, 0.55);
    } else {
      this.cursorMat.opacity = THREE.MathUtils.lerp(this.cursorMat.opacity, 0, 0.18);
    }
  }

  update(dt) {
    const posAttr = this.points.geometry.attributes.position;
    const sizeAttr = this.points.geometry.attributes.aSize;
    const colAttr = this.points.geometry.attributes.color;

    for (let i = 0; i < this.maxParticles; i++) {
      if (this.life[i] <= 0) {
        this.sizes[i] = 0;
        continue;
      }
      this.life[i] -= dt;
      const ratio = Math.max(0, this.life[i] / this.maxLife[i]);

      this.positions[i * 3] += this.velocities[i * 3] * dt;
      this.positions[i * 3 + 1] += this.velocities[i * 3 + 1] * dt;
      this.positions[i * 3 + 2] += this.velocities[i * 3 + 2] * dt;

      this.velocities[i * 3] *= 0.96;
      this.velocities[i * 3 + 1] *= 0.96;
      this.velocities[i * 3 + 2] *= 0.96;

      this.sizes[i] = ratio * (0.48 + Math.sin(ratio * Math.PI) * 0.55);
      if (this.life[i] <= 0) {
        this.positions[i * 3 + 1] = -999;
        this.sizes[i] = 0;
      }
    }

    posAttr.needsUpdate = true;
    sizeAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
  }
}
