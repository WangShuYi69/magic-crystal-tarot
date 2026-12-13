import * as THREE from 'three';

function createZodiacBandTexture(glyphs, accentHex = '#f5d487') {
  const w = 1024;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, w, h);

  // Subtle double filigree rails
  ctx.strokeStyle = 'rgba(255, 224, 150, 0.85)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, 14);
  ctx.lineTo(w, 14);
  ctx.moveTo(0, h - 14);
  ctx.lineTo(w, h - 14);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 232, 178, 0.35)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, 22);
  ctx.lineTo(w, 22);
  ctx.moveTo(0, h - 22);
  ctx.lineTo(w, h - 22);
  ctx.stroke();

  // Fine astronomical degree ticks
  const ticks = 96;
  for (let i = 0; i < ticks; i++) {
    const x = (i / ticks) * w;
    const major = i % 8 === 0;
    ctx.strokeStyle = major ? 'rgba(255, 230, 168, 0.9)' : 'rgba(255, 220, 148, 0.38)';
    ctx.lineWidth = major ? 2 : 1;
    const len = major ? 12 : 6;
    ctx.beginPath();
    ctx.moveTo(x, 14);
    ctx.lineTo(x, 14 + len);
    ctx.moveTo(x, h - 14);
    ctx.lineTo(x, h - 14 - len);
    ctx.stroke();
  }

  // Glyphs & separating star diamonds
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = accentHex;
  ctx.shadowColor = 'rgba(255, 214, 120, 0.85)';
  ctx.shadowBlur = 10;

  const step = w / glyphs.length;
  glyphs.forEach((g, idx) => {
    const cx = idx * step + step * 0.5;
    ctx.font = '600 48px "Cinzel", "Segoe UI Symbol", serif';
    ctx.fillText(g, cx, h * 0.52);

    // Small diamond divider
    const dx = idx * step;
    ctx.save();
    ctx.translate(dx, h * 0.5);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = 'rgba(255, 236, 186, 0.8)';
    ctx.fillRect(-4, -4, 8, 8);
    ctx.restore();
    ctx.fillStyle = accentHex;
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMagicCircleTexture(outer = true) {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.translate(cx, cy);

  const drawCircle = (r, width, alpha, dash = null) => {
    ctx.save();
    ctx.strokeStyle = `rgba(255, 224, 152, ${alpha})`;
    ctx.lineWidth = width;
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  };

  if (outer) {
    // Soft radial aura
    const aura = ctx.createRadialGradient(0, 0, 80, 0, 0, 495);
    aura.addColorStop(0, 'rgba(130, 110, 255, 0.16)');
    aura.addColorStop(0.55, 'rgba(245, 206, 122, 0.08)');
    aura.addColorStop(0.88, 'rgba(245, 206, 122, 0.14)');
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, 495, 0, Math.PI * 2);
    ctx.fill();

    drawCircle(480, 3.2, 0.9);
    drawCircle(462, 1.5, 0.55);
    drawCircle(408, 2.5, 0.85);
    drawCircle(396, 1.2, 0.45, [6, 8]);
    drawCircle(315, 2.0, 0.72);
    drawCircle(215, 1.8, 0.6);

    // 12 radial zodiac sectors & glyphs
    const zodiac = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.save();
      ctx.rotate(a);
      ctx.strokeStyle = 'rgba(255, 224, 152, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(408, 0);
      ctx.lineTo(480, 0);
      ctx.stroke();

      // Star dot at intersection
      ctx.fillStyle = 'rgba(255, 240, 198, 0.95)';
      ctx.beginPath();
      ctx.arc(408, 0, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const midA = a + Math.PI / 12;
      ctx.save();
      ctx.rotate(midA);
      ctx.translate(0, -444);
      ctx.fillStyle = 'rgba(255, 232, 176, 0.92)';
      ctx.font = '600 32px "Segoe UI Symbol", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(255, 214, 128, 0.85)';
      ctx.shadowBlur = 8;
      ctx.fillText(zodiac[i], 0, 0);
      ctx.restore();
    }

    // Interlocking 12-point star polygon (two hexagons + two squares)
    const drawPolygon = (sides, radius, rotOffset, alpha) => {
      ctx.save();
      ctx.rotate(rotOffset);
      ctx.strokeStyle = `rgba(255, 224, 152, ${alpha})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let i = 0; i <= sides; i++) {
        const ang = (i / sides) * Math.PI * 2;
        const x = Math.cos(ang) * radius;
        const y = Math.sin(ang) * radius;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    };

    drawPolygon(6, 396, 0, 0.52);
    drawPolygon(6, 396, Math.PI / 6, 0.52);
    drawPolygon(3, 315, -Math.PI / 2, 0.65);
    drawPolygon(3, 315, Math.PI / 2, 0.65);

    // 72 fine tick marks along outer rim
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      ctx.save();
      ctx.rotate(a);
      ctx.strokeStyle = 'rgba(255, 224, 152, 0.42)';
      ctx.lineWidth = i % 6 === 0 ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(468, 0);
      ctx.lineTo(480, 0);
      ctx.stroke();
      ctx.restore();
    }
  } else {
    // Inner counter-rotating moon-phase & rune ring
    drawCircle(460, 2.8, 0.85);
    drawCircle(428, 1.4, 0.55, [4, 10]);
    drawCircle(340, 2.2, 0.78);
    drawCircle(240, 1.5, 0.5);

    const runes = ['☉', '☽', '✦', '✧', '☿', '♀', '♂', '♃', '♄', '♅', '♆', '⚹', '△', '▽', '◇', '✴'];
    for (let i = 0; i < runes.length; i++) {
      const a = (i / runes.length) * Math.PI * 2;
      ctx.save();
      ctx.rotate(a);
      ctx.translate(0, -388);
      ctx.fillStyle = 'rgba(195, 220, 255, 0.92)';
      ctx.font = '600 30px "Segoe UI Symbol", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(140, 170, 255, 0.9)';
      ctx.shadowBlur = 10;
      ctx.fillText(runes[i], 0, 0);
      ctx.restore();
    }

    // Eight-pointed compass star
    ctx.strokeStyle = 'rgba(215, 232, 255, 0.75)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    for (let i = 0; i <= 16; i++) {
      const r = i % 2 === 0 ? 335 : 155;
      const a = (i / 16) * Math.PI * 2;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  ctx.restore();
  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSoftGlowTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255, 255, 255, 1)');
  g.addColorStop(0.22, 'rgba(255, 245, 214, 0.85)');
  g.addColorStop(0.55, 'rgba(190, 175, 255, 0.25)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Raymarched 3D Volumetric Mist inside the Crystal Sphere
const MIST_VERT = /* glsl */ `
  varying vec3 vLocalPos;
  void main() {
    vLocalPos = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const MIST_FRAG = /* glsl */ `
  precision highp float;

  varying vec3 vLocalPos;

  uniform vec3 uCamLocal;
  uniform float uTime;
  uniform float uClearance;
  uniform float uSwirlAngle;
  uniform float uSwirlEnergy;
  uniform float uPulse;
  uniform float uCharge;
  uniform vec3 uAttractPos;
  uniform float uAttractStrength;
  uniform float uRadius;

  uniform vec3 uDormantA;
  uniform vec3 uDormantB;
  uniform vec3 uAwakeA;
  uniform vec3 uAwakeB;
  uniform vec3 uCoreColor;
  uniform vec3 uCoreSecondary;
  uniform vec3 uPedestalGlow;

  float hash31(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  float noise3(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);

    float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
    float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
    float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
    float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
    float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
    float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
    float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
    float n111 = hash31(i + vec3(1.0, 1.0, 1.0));

    float nx00 = mix(n000, n100, f.x);
    float nx10 = mix(n010, n110, f.x);
    float nx01 = mix(n001, n101, f.x);
    float nx11 = mix(n011, n111, f.x);

    float nxy0 = mix(nx00, nx10, f.y);
    float nxy1 = mix(nx01, nx11, f.y);

    return mix(nxy0, nxy1, f.z);
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float amp = 0.52;
    for (int i = 0; i < 3; i++) {
      v += amp * noise3(p);
      p = p * 2.07 + vec3(13.1, 7.7, 5.3);
      amp *= 0.48;
    }
    return v;
  }

  mat2 rot2(float a) {
    float c = cos(a);
    float s = sin(a);
    return mat2(c, -s, s, c);
  }

  void main() {
    vec3 ro = uCamLocal;
    vec3 rd = normalize(vLocalPos - uCamLocal);

    float b = dot(ro, rd);
    float c = dot(ro, ro) - uRadius * uRadius;
    float h = b * b - c;
    if (h <= 0.0) discard;

    float sq = sqrt(h);
    float tNear = max(0.0, -b - sq);
    float tFar = -b + sq;
    if (tFar <= tNear) discard;

    const int STEPS = 20;
    float dt = (tFar - tNear) / float(STEPS);

    // Subtle screen-space jitter to smooth volume slices
    float jitter = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
    float t = tNear + dt * jitter;

    vec3 mistA = mix(uDormantA, uAwakeA, uClearance);
    vec3 mistB = mix(uDormantB, uAwakeB, uClearance);

    vec3 accumColor = vec3(0.0);
    float accumAlpha = 0.0;

    for (int i = 0; i < STEPS; i++) {
      vec3 p = ro + rd * t;
      float r = length(p) / uRadius;

      if (r < 0.995) {
        // Swirl coordinate around Y axis with spiral arm twist + magnetic finger vortex
        vec3 q = p;
        float twist = uSwirlAngle * (1.35 - r * 0.65) + uTime * 0.22 + q.y * (0.45 + uSwirlEnergy * 1.15 + uCharge * 1.1);
        q.xz = rot2(twist) * q.xz;
        q.xy = rot2(uTime * 0.09 + r * 0.5) * q.xy;

        // Magnetic gravitational pull & mini-vortex toward user fingertip touch on sphere
        vec3 toTouch = p - uAttractPos;
        float dTouch = length(toTouch);
        float pull = exp(-dTouch * 1.85) * uAttractStrength;
        q += normalize(toTouch + vec3(0.0001)) * (-pull * 0.42);
        q.xy = rot2(pull * 2.2) * q.xy;

        float n1 = fbm(q * 1.55 + vec3(0.0, -uTime * 0.16, uTime * 0.11));
        float n2 = fbm(q * 2.75 + vec3(n1 * 1.4, uTime * 0.21, -n1 * 1.1));

        // Soft outer sphere boundary fade
        float edgeMask = smoothstep(1.0, 0.72, r);

        // Center clearance cavity carved outward as palm circles clear the mist
        float cavityStart = uClearance * 0.76;
        float cavityMask = smoothstep(cavityStart - 0.12, cavityStart + 0.34, r);

        // Dormant dense nebula vs awakened delicate cosmic halo + wisps
        float baseDensity = smoothstep(0.30, 0.86, n1 * 0.65 + n2 * 0.55);
        float dormantWeight = mix(1.0, 0.24, uClearance);
        float rimWisp = smoothstep(0.54, 0.95, r) * smoothstep(0.38, 0.82, n2) * uClearance * 0.85;
        float swirlRibbon = uSwirlEnergy * smoothstep(0.42, 0.82, n2) * smoothstep(0.95, 0.25, abs(p.y / uRadius)) * 0.58;

        float density = (baseDensity * cavityMask * dormantWeight + rimWisp + swirlRibbon) * edgeMask;

        if (density > 0.004) {
          vec3 col = mix(mistA, mistB, clamp(n2 * 1.25, 0.0, 1.0));

          // Inner luminous core scattering
          float coreScatter = exp(-r * 2.55) * (0.18 + uClearance * 1.15 + uPulse * 0.9);
          col += mix(uCoreSecondary, uCoreColor, n1) * coreScatter * 1.15;

          // Swirling golden energy veins while hand is circling or touching orb
          float energyStreak = (uSwirlEnergy + uCharge * 1.4) * pow(clamp(n2, 0.0, 1.0), 2.4) * 1.45;
          col += uCoreColor * energyStreak;
          col += mix(uCoreSecondary, uCoreColor, 0.65) * pull * (0.85 + n2 * 1.25);

          // Subtle upward glow from the ornate pedestal
          float bottomLight = smoothstep(0.45, -0.95, p.y / uRadius) * (0.28 + uClearance * 0.35);
          col += uPedestalGlow * bottomLight * 0.55;

          // Starlight sparkles embedded in cleared wisps
          float sparkle = pow(clamp(n2 * n1 * 1.75, 0.0, 1.0), 5.0) * (0.25 + uClearance * 1.3 + uSwirlEnergy);
          col += uCoreColor * sparkle * 2.2;

          float sampleAlpha = 1.0 - exp(-density * dt * 2.55);
          accumColor += (1.0 - accumAlpha) * col * sampleAlpha;
          accumAlpha += (1.0 - accumAlpha) * sampleAlpha;

          if (accumAlpha > 0.95) break;
        }
      }

      t += dt;
    }

    if (accumAlpha < 0.003) discard;
    gl_FragColor = vec4(accumColor, accumAlpha);
  }
`;

// Crystal Outer Fresnel + Chromatic Glass Rim & Caustic Glint Shader
const FRESNEL_VERT = /* glsl */ `
  varying vec3 vNormalWorld;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;

  void main() {
    vLocalPos = position;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const FRESNEL_FRAG = /* glsl */ `
  precision highp float;

  varying vec3 vNormalWorld;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;

  uniform float uTime;
  uniform float uClearance;
  uniform float uSwirlEnergy;
  uniform float uPulse;
  uniform float uCharge;
  uniform vec3 uRimA;
  uniform vec3 uRimB;
  uniform vec3 uPedestalGlow;
  uniform vec3 uRippleOrigin0;
  uniform vec3 uRippleOrigin1;
  uniform vec3 uRippleOrigin2;
  uniform float uRippleAge0;
  uniform float uRippleAge1;
  uniform float uRippleAge2;
  uniform float uRippleAmp0;
  uniform float uRippleAmp1;
  uniform float uRippleAmp2;
  uniform vec3 uTouchDir;
  uniform float uTouchGlow;

  vec3 evalRipple(vec3 dir, vec3 origin, float age, float amp) {
    if (amp <= 0.005 || age <= 0.0 || age > 1.85) return vec3(0.0);
    float d = acos(clamp(dot(dir, origin), -1.0, 1.0));
    float radius = age * 2.35;
    float wave1 = exp(-pow((d - radius) * 11.0, 2.0));
    float wave2 = exp(-pow((d - max(0.0, radius - 0.26)) * 13.0, 2.0)) * 0.55;
    float fade = pow(max(0.0, 1.0 - age / 1.85), 1.35) * amp;
    float shimmer = 0.72 + 0.28 * sin(d * 24.0 - age * 14.0);
    // Prismatic rainbow dispersion across the ripple crest
    vec3 prism = vec3(
      0.72 + 0.28 * sin(d * 9.0 - age * 8.0 + 0.0),
      0.80 + 0.20 * sin(d * 9.0 - age * 8.0 + 2.1),
      0.95 + 0.05 * sin(d * 9.0 - age * 8.0 + 4.2)
    );
    return prism * (wave1 + wave2) * fade * shimmer * 1.45;
  }

  void main() {
    vec3 N = normalize(vNormalWorld);
    vec3 V = normalize(vViewDir);
    vec3 localDir = normalize(vLocalPos);
    float ndotv = clamp(dot(N, V), 0.0, 1.0);

    // Chromatic crystal Fresnel rim
    float fresnelOuter = pow(1.0 - ndotv, 3.1);
    float fresnelTight = pow(1.0 - ndotv, 6.2);

    // Top-left studio window specular crescent + rim bounce
    vec3 keyDir = normalize(vec3(-0.55, 0.72, 0.65));
    vec3 fillDir = normalize(vec3(0.68, -0.45, 0.58));
    vec3 H1 = normalize(keyDir + V);
    vec3 H2 = normalize(fillDir + V);
    float spec1 = pow(max(dot(N, H1), 0.0), 72.0) * 1.1;
    float specSoft = pow(max(dot(N, H1), 0.0), 14.0) * 0.16;
    float spec2 = pow(max(dot(N, H2), 0.0), 28.0) * 0.35;

    // Subtle moving caustic wave on glass shell when stirred or charging
    float caustic = sin(vLocalPos.y * 5.2 - uTime * 2.4 + atan(vLocalPos.z, vLocalPos.x) * 3.0) * 0.5 + 0.5;
    caustic = pow(caustic, 3.5) * fresnelOuter * (0.18 + uSwirlEnergy * 0.85 + uPulse * 0.65 + uCharge * 1.2);

    // Bottom light bounce from pedestal
    float bottomBounce = smoothstep(0.15, -0.95, localDir.y) * fresnelOuter * 0.55;

    // 3D Spherical Surface Touch Ripples + Fingertip Contact Hotspot
    vec3 ripples = evalRipple(localDir, uRippleOrigin0, uRippleAge0, uRippleAmp0)
                 + evalRipple(localDir, uRippleOrigin1, uRippleAge1, uRippleAmp1)
                 + evalRipple(localDir, uRippleOrigin2, uRippleAge2, uRippleAmp2);
    float touchSpot = pow(max(dot(localDir, uTouchDir), 0.0), 14.0) * uTouchGlow;

    vec3 rimCol = mix(uRimA, uRimB, smoothstep(-0.6, 0.85, N.y) * (0.45 + uClearance * 0.55));

    vec3 color = rimCol * fresnelOuter * (0.58 + uClearance * 0.42 + uSwirlEnergy * 0.45 + uPulse * 0.6 + uCharge * 0.9);
    color += mix(vec3(0.88, 0.94, 1.0), uRimB, 0.45) * fresnelTight * 0.85;
    color += vec3(1.0, 0.98, 0.94) * (spec1 + specSoft);
    color += uRimA * spec2;
    color += uRimB * caustic;
    color += uPedestalGlow * bottomBounce;
    color += ripples * mix(uRimA, uRimB, 0.55);
    color += mix(uRimB, vec3(1.0, 0.96, 0.88), 0.5) * touchSpot * 1.1;

    float rippleLuma = length(ripples);
    float alpha = clamp(
      fresnelOuter * 0.78 + spec1 * 0.9 + specSoft * 0.35 + caustic * 0.5 + rippleLuma * 0.65 + touchSpot * 0.65,
      0.0,
      0.98
    );
    gl_FragColor = vec4(color, alpha);
  }
`;

// Circular Energy Progress Ring above/around Crystal Ball
const CHARGE_RING_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const CHARGE_RING_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform float uProgress;
  uniform float uOpacity;
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    float angle = atan(p.y, p.x); // -pi .. pi
    float normAngle = fract((angle + 1.5707963) / 6.2831853);

    float ring = smoothstep(0.055, 0.0, abs(r - 0.84));
    float innerTick = smoothstep(0.02, 0.0, abs(r - 0.75)) * 0.35 * (0.5 + 0.5 * sin(angle * 24.0 + uTime * 2.0));

    float filled = smoothstep(uProgress + 0.02, uProgress - 0.015, normAngle);
    float headGlow = exp(-abs(normAngle - uProgress) * 28.0) * step(0.01, uProgress) * smoothstep(0.11, 0.0, abs(r - 0.84));

    vec3 baseCol = mix(uColorA, uColorB, 0.5 + 0.5 * sin(angle * 2.0 - uTime * 2.2));
    vec3 col = baseCol * (ring * (0.14 + filled * 1.25) + innerTick);
    col += vec3(1.0, 0.96, 0.85) * headGlow * 1.8;

    float alpha = clamp((ring * (0.16 + filled * 0.95) + innerTick + headGlow) * uOpacity, 0.0, 1.0);
    if (alpha < 0.005) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

export class CrystalBall {
  constructor(theme) {
    this.theme = theme;
    this.group = new THREE.Group();
    this.orbGroup = new THREE.Group();
    this.orbRadius = 1.62;
    this.orbCenterY = 0.25;
    this.orbGroup.position.set(0, this.orbCenterY, 0);
    this.group.add(this.orbGroup);

    this.clearance = 0; // 0 = misty dormant, 1 = crystal-clear starlight
    this.targetClearance = 0;
    this.swirlAngle = 0;
    this.swirlVelocity = 0;
    this.swirlEnergy = 0;
    this.pulse = 0;
    this.revealPulse = 0;
    this.chargeLevel = 0;
    this.attractStrength = 0;
    this.attractTargetStrength = 0;
    this._attractLocal = new THREE.Vector3(0, 0, 1.1);
    this._touchDirLocal = new THREE.Vector3(0, 0, 1);
    this._ripples = [
      { origin: new THREE.Vector3(0, 0, 1), age: 99, amp: 0 },
      { origin: new THREE.Vector3(0, 0, 1), age: 99, amp: 0 },
      { origin: new THREE.Vector3(0, 0, 1), age: 99, amp: 0 },
    ];
    this._rippleCursor = 0;
    this._tmpLocal = new THREE.Vector3();

    this._camLocal = new THREE.Vector3();
    this._glowTex = createSoftGlowTexture();

    this._buildInnerCoreAndAstrolabe();
    this._buildInnerConstellations();
    this._buildInnerStardust();
    this._buildVolumetricMist();
    this._buildCrystalGlassShell();
    this._buildChargeHalo();
    this._buildPedestalAndMagicCircle();

    this.applyTheme(theme);
  }

  _buildInnerCoreAndAstrolabe() {
    this.astrolabeGroup = new THREE.Group();
    this.orbGroup.add(this.astrolabeGroup);

    // Central starlight crystal core
    const coreGeo = new THREE.OctahedronGeometry(0.22, 1);
    this.coreMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(this.theme.coreColor),
      emissive: new THREE.Color(this.theme.coreColor),
      emissiveIntensity: 1.6,
      roughness: 0.15,
      metalness: 0.2,
      transparent: true,
      opacity: 0.85,
    });
    this.coreMesh = new THREE.Mesh(coreGeo, this.coreMat);
    this.astrolabeGroup.add(this.coreMesh);

    // Inner wireframed star cage
    const cageGeo = new THREE.IcosahedronGeometry(0.36, 0);
    this.cageMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(this.theme.goldColor),
      wireframe: true,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.cageMesh = new THREE.Mesh(cageGeo, this.cageMat);
    this.astrolabeGroup.add(this.cageMesh);

    // Soft radiant core sprite
    this.coreGlowMat = new THREE.SpriteMaterial({
      map: this._glowTex,
      color: new THREE.Color(this.theme.coreColor),
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.coreGlow = new THREE.Sprite(this.coreGlowMat);
    this.coreGlow.scale.set(1.35, 1.35, 1);
    this.astrolabeGroup.add(this.coreGlow);

    // Engraved 3-axis Golden Zodiac & Alchemy Rings
    const zodiacTex = createZodiacBandTexture(
      ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'],
      '#ffe2a0'
    );
    const alchemyTex = createZodiacBandTexture(
      ['☉', '☽', '☿', '♀', '♂', '♃', '♄', '♅', '♆', '✦', '✧', '✴'],
      '#d8e5ff'
    );

    this.ringMetalMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(this.theme.goldColor),
      emissive: new THREE.Color(this.theme.goldColor),
      emissiveIntensity: 0.65,
      metalness: 0.92,
      roughness: 0.22,
      transparent: true,
      opacity: 0.15,
    });

    this.zodiacBandMat = new THREE.MeshBasicMaterial({
      map: zodiacTex,
      color: new THREE.Color(this.theme.runeColor),
      transparent: true,
      opacity: 0.12,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.alchemyBandMat = new THREE.MeshBasicMaterial({
      map: alchemyTex,
      color: new THREE.Color(this.theme.runeSecondary),
      transparent: true,
      opacity: 0.1,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.astroRings = [];
    const ringConfigs = [
      { radius: 1.18, height: 0.16, mat: this.zodiacBandMat, tiltX: 0.42, tiltZ: 0.24, speedY: 0.22, speedX: 0.04 },
      { radius: 0.92, height: 0.13, mat: this.alchemyBandMat, tiltX: -0.78, tiltZ: 0.55, speedY: -0.32, speedX: 0.08 },
      { radius: 0.66, height: 0.1, mat: this.zodiacBandMat, tiltX: 1.15, tiltZ: -0.62, speedY: 0.45, speedX: -0.1 },
    ];

    ringConfigs.forEach((cfg) => {
      const holder = new THREE.Group();
      holder.rotation.set(cfg.tiltX, 0, cfg.tiltZ);

      const bandGeo = new THREE.CylinderGeometry(cfg.radius, cfg.radius, cfg.height, 64, 1, true);
      const bandMesh = new THREE.Mesh(bandGeo, cfg.mat);
      bandMesh.renderOrder = 2;
      holder.add(bandMesh);

      // Thin metallic gold rims hugging the engraved band
      const torusGeo = new THREE.TorusGeometry(cfg.radius, 0.011, 10, 72);
      const topRim = new THREE.Mesh(torusGeo, this.ringMetalMat);
      topRim.rotation.x = Math.PI / 2;
      topRim.position.y = cfg.height * 0.48;
      holder.add(topRim);

      const botRim = new THREE.Mesh(torusGeo, this.ringMetalMat);
      botRim.rotation.x = Math.PI / 2;
      botRim.position.y = -cfg.height * 0.48;
      holder.add(botRim);

      this.astrolabeGroup.add(holder);
      this.astroRings.push({ holder, cfg });
    });
  }

  _buildInnerConstellations() {
    this.constellationGroup = new THREE.Group();
    this.orbGroup.add(this.constellationGroup);

    // 3 miniature mystical constellation arcs floating inside the sphere
    const starPositions = [];
    const linePositions = [];
    const chains = [
      [
        [0.42, 0.78, 0.52],
        [0.72, 0.56, 0.34],
        [0.86, 0.18, 0.48],
        [0.64, -0.25, 0.68],
        [0.24, -0.52, 0.85],
        [-0.18, -0.32, 0.96],
      ],
      [
        [-0.78, 0.52, -0.36],
        [-0.95, 0.12, -0.14],
        [-0.74, -0.35, 0.42],
        [-0.36, -0.68, 0.52],
        [-0.12, -0.88, 0.15],
      ],
      [
        [-0.25, 0.92, -0.38],
        [0.18, 0.85, -0.58],
        [0.64, 0.45, -0.64],
        [0.82, -0.05, -0.55],
        [0.48, -0.58, -0.68],
        [-0.08, -0.74, -0.68],
        [-0.55, -0.45, -0.72],
      ],
    ];

    chains.forEach((chain) => {
      for (let i = 0; i < chain.length; i++) {
        const pt = chain[i];
        starPositions.push(pt[0], pt[1], pt[2]);
        if (i > 0) {
          const prev = chain[i - 1];
          linePositions.push(prev[0], prev[1], prev[2], pt[0], pt[1], pt[2]);
        }
      }
    });

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
    this.constellationStarMat = new THREE.PointsMaterial({
      map: this._glowTex,
      color: new THREE.Color('#fff1c7'),
      size: 0.22,
      transparent: true,
      opacity: 0.08,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const starPoints = new THREE.Points(starGeo, this.constellationStarMat);
    starPoints.renderOrder = 2;
    this.constellationGroup.add(starPoints);

    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
    this.constellationLineMat = new THREE.LineBasicMaterial({
      color: new THREE.Color(this.theme.runeColor),
      transparent: true,
      opacity: 0.05,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const lines = new THREE.LineSegments(lineGeo, this.constellationLineMat);
    lines.renderOrder = 2;
    this.constellationGroup.add(lines);
  }

  _buildInnerStardust() {
    const count = 360;
    const positions = new Float32Array(count * 3);
    const basePositions = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    this._dustSeeds = new Float32Array(count * 3);
    this._dustBasePositions = basePositions;
    this._dustVelocities = velocities;

    const cA = new THREE.Color(this.theme.ambientStarA);
    const cB = new THREE.Color(this.theme.ambientStarB);
    const tmp = new THREE.Color();

    for (let i = 0; i < count; i++) {
      // Uniform inside sphere radius 1.38
      const u = Math.random();
      const v = Math.random();
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      const rad = 0.25 + Math.cbrt(Math.random()) * 1.14;

      const x = rad * Math.sin(phi) * Math.cos(theta);
      const y = rad * Math.cos(phi);
      const z = rad * Math.sin(phi) * Math.sin(theta);

      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      basePositions[i * 3] = x;
      basePositions[i * 3 + 1] = y;
      basePositions[i * 3 + 2] = z;

      this._dustSeeds[i * 3] = Math.random() * Math.PI * 2;
      this._dustSeeds[i * 3 + 1] = 0.2 + Math.random() * 0.8;
      this._dustSeeds[i * 3 + 2] = rad;

      tmp.copy(cA).lerp(cB, Math.random());
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    this.innerDustMat = new THREE.PointsMaterial({
      map: this._glowTex,
      size: 0.095,
      vertexColors: true,
      transparent: true,
      opacity: 0.25,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.innerDust = new THREE.Points(geo, this.innerDustMat);
    this.innerDust.renderOrder = 2;
    this.orbGroup.add(this.innerDust);
  }

  _buildVolumetricMist() {
    const mistRadius = this.orbRadius - 0.08;
    const geo = new THREE.SphereGeometry(mistRadius, 48, 48);
    this.mistUniforms = {
      uCamLocal: { value: new THREE.Vector3(0, 0, 8) },
      uTime: { value: 0 },
      uClearance: { value: 0 },
      uSwirlAngle: { value: 0 },
      uSwirlEnergy: { value: 0 },
      uPulse: { value: 0 },
      uCharge: { value: 0 },
      uAttractPos: { value: new THREE.Vector3(0, 0, 1.1) },
      uAttractStrength: { value: 0 },
      uRadius: { value: mistRadius },
      uDormantA: { value: new THREE.Color(this.theme.dormantMistA) },
      uDormantB: { value: new THREE.Color(this.theme.dormantMistB) },
      uAwakeA: { value: new THREE.Color(this.theme.awakeMistA) },
      uAwakeB: { value: new THREE.Color(this.theme.awakeMistB) },
      uCoreColor: { value: new THREE.Color(this.theme.coreColor) },
      uCoreSecondary: { value: new THREE.Color(this.theme.coreSecondary) },
      uPedestalGlow: { value: new THREE.Color(this.theme.pedestalGlow) },
    };

    const mat = new THREE.ShaderMaterial({
      vertexShader: MIST_VERT,
      fragmentShader: MIST_FRAG,
      uniforms: this.mistUniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
    });

    this.mistMesh = new THREE.Mesh(geo, mat);
    this.mistMesh.renderOrder = 3;
    this.orbGroup.add(this.mistMesh);
  }

  _buildCrystalGlassShell() {
    // Physical optical clearcoat glass shell
    const glassGeo = new THREE.SphereGeometry(this.orbRadius, 64, 64);
    this.glassMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#eef4ff'),
      roughness: 0.03,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      reflectivity: 1.0,
      iridescence: 0.55,
      iridescenceIOR: 1.38,
      envMapIntensity: 2.4,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    });
    this.glassMesh = new THREE.Mesh(glassGeo, this.glassMat);
    this.glassMesh.renderOrder = 5;
    this.orbGroup.add(this.glassMesh);

    // Additive Fresnel & caustic rim highlight shell
    const fresnelGeo = new THREE.SphereGeometry(this.orbRadius + 0.018, 64, 64);
    this.fresnelUniforms = {
      uTime: { value: 0 },
      uClearance: { value: 0 },
      uSwirlEnergy: { value: 0 },
      uPulse: { value: 0 },
      uCharge: { value: 0 },
      uRimA: { value: new THREE.Color(this.theme.fresnelRimA) },
      uRimB: { value: new THREE.Color(this.theme.fresnelRimB) },
      uPedestalGlow: { value: new THREE.Color(this.theme.pedestalGlow) },
      uRippleOrigin0: { value: new THREE.Vector3(0, 0, 1) },
      uRippleOrigin1: { value: new THREE.Vector3(0, 0, 1) },
      uRippleOrigin2: { value: new THREE.Vector3(0, 0, 1) },
      uRippleAge0: { value: 99 },
      uRippleAge1: { value: 99 },
      uRippleAge2: { value: 99 },
      uRippleAmp0: { value: 0 },
      uRippleAmp1: { value: 0 },
      uRippleAmp2: { value: 0 },
      uTouchDir: { value: new THREE.Vector3(0, 0, 1) },
      uTouchGlow: { value: 0 },
    };

    const fresnelMat = new THREE.ShaderMaterial({
      vertexShader: FRESNEL_VERT,
      fragmentShader: FRESNEL_FRAG,
      uniforms: this.fresnelUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.fresnelMesh = new THREE.Mesh(fresnelGeo, fresnelMat);
    this.fresnelMesh.renderOrder = 6;
    this.orbGroup.add(this.fresnelMesh);

    // Subtle outer ambient aura sprite behind the sphere
    this.outerAuraMat = new THREE.SpriteMaterial({
      map: this._glowTex,
      color: new THREE.Color(this.theme.fresnelRimA),
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.outerAura = new THREE.Sprite(this.outerAuraMat);
    this.outerAura.scale.set(5.4, 5.4, 1);
    this.outerAura.renderOrder = 0;
    this.orbGroup.add(this.outerAura);
  }

  _buildChargeHalo() {
    // Floating golden progress halo above/framing the orb while swirling to disperse mist
    const geo = new THREE.PlaneGeometry(4.35, 4.35);
    this.chargeUniforms = {
      uProgress: { value: 0 },
      uOpacity: { value: 0 },
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color(this.theme.fresnelRimA) },
      uColorB: { value: new THREE.Color(this.theme.goldColor) },
    };
    const mat = new THREE.ShaderMaterial({
      vertexShader: CHARGE_RING_VERT,
      fragmentShader: CHARGE_RING_FRAG,
      uniforms: this.chargeUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    this.chargeRing = new THREE.Mesh(geo, mat);
    this.chargeRing.position.set(0, this.orbCenterY, 0);
    this.chargeRing.renderOrder = 7;
    this.group.add(this.chargeRing);
  }

  _buildPedestalAndMagicCircle() {
    this.pedestalGroup = new THREE.Group();
    this.group.add(this.pedestalGroup);

    // Sculpted antique obsidian-bronze chalice base using LatheGeometry
    const profile = [
      new THREE.Vector2(0.0, -2.52),
      new THREE.Vector2(1.52, -2.52),
      new THREE.Vector2(1.56, -2.44),
      new THREE.Vector2(1.36, -2.35),
      new THREE.Vector2(1.22, -2.25),
      new THREE.Vector2(0.95, -2.18),
      new THREE.Vector2(0.76, -1.96),
      new THREE.Vector2(0.84, -1.78),
      new THREE.Vector2(1.16, -1.52),
      new THREE.Vector2(1.24, -1.32),
      new THREE.Vector2(1.14, -1.26),
      new THREE.Vector2(0.96, -1.42),
      new THREE.Vector2(0.0, -1.52),
    ];

    const baseGeo = new THREE.LatheGeometry(profile, 48);
    this.pedestalDarkMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#191426'),
      metalness: 0.78,
      roughness: 0.34,
    });
    const baseMesh = new THREE.Mesh(baseGeo, this.pedestalDarkMat);
    this.pedestalGroup.add(baseMesh);

    // Gold decorative collar rings on the pedestal
    this.pedestalGoldMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(this.theme.goldColor),
      emissive: new THREE.Color(this.theme.goldDark),
      emissiveIntensity: 0.35,
      metalness: 0.92,
      roughness: 0.24,
    });

    const ringSpecs = [
      { r: 1.46, tube: 0.032, y: -2.42 },
      { r: 1.05, tube: 0.025, y: -2.2 },
      { r: 0.8, tube: 0.022, y: -1.85 },
      { r: 1.21, tube: 0.03, y: -1.32 },
    ];
    ringSpecs.forEach((s) => {
      const m = new THREE.Mesh(new THREE.TorusGeometry(s.r, s.tube, 12, 48), this.pedestalGoldMat);
      m.rotation.x = Math.PI / 2;
      m.position.y = s.y;
      this.pedestalGroup.add(m);
    });

    // 4 sculpted ornate cradle prongs gently embracing the lower crystal sphere
    this.gemMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(this.theme.fresnelRimA),
      emissive: new THREE.Color(this.theme.pedestalGlow),
      emissiveIntensity: 1.6,
      roughness: 0.12,
      metalness: 0.1,
    });

    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const prongHolder = new THREE.Group();
      prongHolder.rotation.y = angle;

      // Curved arc hugging the sphere contour
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(1.1, -1.42, 0),
        new THREE.Vector3(1.36, -1.16, 0),
        new THREE.Vector3(1.53, -0.78, 0),
        new THREE.Vector3(1.62, -0.42, 0),
      ]);
      const prongGeo = new THREE.TubeGeometry(curve, 18, 0.042, 8, false);
      const prong = new THREE.Mesh(prongGeo, this.pedestalGoldMat);
      prongHolder.add(prong);

      // Tip jewel on each prong
      const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.072, 0), this.gemMat);
      tip.position.set(1.63, -0.4, 0);
      prongHolder.add(tip);

      // Collar rune gem
      const collarGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), this.gemMat);
      collarGem.position.set(1.24, -1.33, 0);
      prongHolder.add(collarGem);

      this.pedestalGroup.add(prongHolder);
    }

    // Soft glowing disc tucked inside the chalice directly under the crystal ball
    const uplightGeo = new THREE.CircleGeometry(1.06, 36);
    this.uplightMat = new THREE.MeshBasicMaterial({
      map: this._glowTex,
      color: new THREE.Color(this.theme.pedestalGlow),
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const uplightDisc = new THREE.Mesh(uplightGeo, this.uplightMat);
    uplightDisc.rotation.x = -Math.PI / 2;
    uplightDisc.position.y = -1.45;
    this.pedestalGroup.add(uplightDisc);

    // Ground Celestial Ritual Magic Circle (outer + inner counter-rotating layers)
    const outerCircleGeo = new THREE.PlaneGeometry(10.8, 10.8);
    this.outerCircleMat = new THREE.MeshBasicMaterial({
      map: createMagicCircleTexture(true),
      color: new THREE.Color(this.theme.runeColor),
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.outerMagicCircle = new THREE.Mesh(outerCircleGeo, this.outerCircleMat);
    this.outerMagicCircle.rotation.x = -Math.PI / 2;
    this.outerMagicCircle.position.y = -2.53;
    this.group.add(this.outerMagicCircle);

    const innerCircleGeo = new THREE.PlaneGeometry(6.8, 6.8);
    this.innerCircleMat = new THREE.MeshBasicMaterial({
      map: createMagicCircleTexture(false),
      color: new THREE.Color(this.theme.runeSecondary),
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.innerMagicCircle = new THREE.Mesh(innerCircleGeo, this.innerCircleMat);
    this.innerMagicCircle.rotation.x = -Math.PI / 2;
    this.innerMagicCircle.position.y = -2.51;
    this.group.add(this.innerMagicCircle);
  }

  applyTheme(theme) {
    this.theme = theme;
    this.mistUniforms.uDormantA.value.set(theme.dormantMistA);
    this.mistUniforms.uDormantB.value.set(theme.dormantMistB);
    this.mistUniforms.uAwakeA.value.set(theme.awakeMistA);
    this.mistUniforms.uAwakeB.value.set(theme.awakeMistB);
    this.mistUniforms.uCoreColor.value.set(theme.coreColor);
    this.mistUniforms.uCoreSecondary.value.set(theme.coreSecondary);
    this.mistUniforms.uPedestalGlow.value.set(theme.pedestalGlow);

    this.fresnelUniforms.uRimA.value.set(theme.fresnelRimA);
    this.fresnelUniforms.uRimB.value.set(theme.fresnelRimB);
    this.fresnelUniforms.uPedestalGlow.value.set(theme.pedestalGlow);

    this.chargeUniforms.uColorA.value.set(theme.fresnelRimA);
    this.chargeUniforms.uColorB.value.set(theme.goldColor);

    this.coreMat.color.set(theme.coreColor);
    this.coreMat.emissive.set(theme.coreColor);
    this.cageMat.color.set(theme.goldColor);
    this.coreGlowMat.color.set(theme.coreColor);
    this.ringMetalMat.color.set(theme.goldColor);
    this.ringMetalMat.emissive.set(theme.goldColor);
    this.zodiacBandMat.color.set(theme.runeColor);
    this.alchemyBandMat.color.set(theme.runeSecondary);
    this.constellationLineMat.color.set(theme.runeColor);
    this.outerAuraMat.color.set(theme.fresnelRimA);
    this.pedestalGoldMat.color.set(theme.goldColor);
    this.pedestalGoldMat.emissive.set(theme.goldDark);
    this.gemMat.color.set(theme.fresnelRimA);
    this.gemMat.emissive.set(theme.pedestalGlow);
    this.uplightMat.color.set(theme.pedestalGlow);
    this.outerCircleMat.color.set(theme.runeColor);
    this.innerCircleMat.color.set(theme.runeSecondary);
  }

  addSwirlImpulse(angularDelta, intensity = 1) {
    this.swirlVelocity += angularDelta * 0.75;
    this.swirlVelocity = THREE.MathUtils.clamp(this.swirlVelocity, -6.5, 6.5);
    this.swirlEnergy = Math.min(1.35, this.swirlEnergy + Math.abs(angularDelta) * 0.32 * intensity);
  }

  setTargetClearance(value) {
    this.targetClearance = THREE.MathUtils.clamp(value, 0, 1);
  }

  triggerPulse(strength = 1.0) {
    this.pulse = Math.max(this.pulse, strength);
  }

  triggerRipple(worldPoint, strength = 1.0) {
    const slot = this._ripples[this._rippleCursor];
    this._rippleCursor = (this._rippleCursor + 1) % this._ripples.length;

    if (worldPoint) {
      this._tmpLocal.copy(worldPoint);
      this.fresnelMesh.worldToLocal(this._tmpLocal);
      if (this._tmpLocal.lengthSq() > 0.0001) {
        slot.origin.copy(this._tmpLocal).normalize();
      } else {
        slot.origin.set(0, 0, 1);
      }
    } else {
      slot.origin.set(0, 0.2, 0.98).normalize();
    }
    slot.age = 0.001;
    slot.amp = THREE.MathUtils.clamp(strength, 0.3, 2.2);
    this.swirlEnergy = Math.min(1.4, this.swirlEnergy + 0.28 * strength);
  }

  setAttractWorldPoint(worldPoint, active = false) {
    if (active && worldPoint) {
      this._tmpLocal.copy(worldPoint);
      this.orbGroup.worldToLocal(this._tmpLocal);
      if (this._tmpLocal.length() > this.orbRadius * 0.92) {
        this._tmpLocal.normalize().multiplyScalar(this.orbRadius * 0.92);
      }
      this._attractLocal.lerp(this._tmpLocal, 0.32);
      this._touchDirLocal.copy(this._attractLocal).normalize();
      this.attractTargetStrength = 1.0;
    } else {
      this.attractTargetStrength = 0.0;
    }
  }

  setChargeLevel(level) {
    this.chargeLevel = THREE.MathUtils.clamp(level, 0, 1);
  }

  triggerStarburst() {
    this.chargeLevel = 0;
    this.pulse = 1.95;
    this.swirlVelocity += 4.2;
    this.swirlEnergy = 1.5;

    // Launch dual opposing surface ripples across the crystal shell
    this.triggerRipple(this.orbGroup.position.clone().add(new THREE.Vector3(0, 0.25, 1.6)), 1.8);
    this.triggerRipple(this.orbGroup.position.clone().add(new THREE.Vector3(0, -0.35, 1.5)), 1.4);

    // Blast all inner stardust particles radially outward so they shimmer and spring back
    const pos = this.innerDust.geometry.attributes.position.array;
    const vel = this._dustVelocities;
    const count = pos.length / 3;
    for (let i = 0; i < count; i++) {
      const ix = i * 3;
      const len = Math.hypot(pos[ix], pos[ix + 1], pos[ix + 2]) || 0.1;
      const kick = 2.4 + Math.random() * 2.2;
      vel[ix] += (pos[ix] / len) * kick;
      vel[ix + 1] += (pos[ix + 1] / len) * kick;
      vel[ix + 2] += (pos[ix + 2] / len) * kick;
    }
  }

  getGlassMesh() {
    return this.glassMesh;
  }

  update(dt, elapsed, camera, showChargeRing = false) {
    // Smooth clearance interpolation
    this.clearance = THREE.MathUtils.lerp(this.clearance, this.targetClearance, Math.min(1, dt * 4.2));

    // Swirl momentum decay
    this.swirlAngle += (0.28 + this.swirlVelocity) * dt;
    this.swirlVelocity *= Math.pow(0.18, dt);
    this.swirlEnergy = Math.max(0, this.swirlEnergy - dt * 1.15);
    this.pulse = Math.max(0, this.pulse - dt * 1.35);

    // Subtle levitation breath of the crystal orb
    this.orbGroup.position.y = this.orbCenterY + Math.sin(elapsed * 1.15) * 0.035;

    // Update camera position in mistMesh local coordinates (WebGL1/2 safe!)
    this._camLocal.copy(camera.position);
    this.mistMesh.worldToLocal(this._camLocal);
    this.mistUniforms.uCamLocal.value.copy(this._camLocal);

    this.mistUniforms.uTime.value = elapsed;
    this.mistUniforms.uClearance.value = this.clearance;
    this.mistUniforms.uSwirlAngle.value = this.swirlAngle;
    this.mistUniforms.uSwirlEnergy.value = this.swirlEnergy;
    this.mistUniforms.uPulse.value = this.pulse;
    this.mistUniforms.uCharge.value = this.chargeLevel;
    this.attractStrength = THREE.MathUtils.lerp(
      this.attractStrength,
      this.attractTargetStrength,
      Math.min(1, dt * 6.0)
    );
    this.mistUniforms.uAttractPos.value.copy(this._attractLocal);
    this.mistUniforms.uAttractStrength.value = this.attractStrength;

    this.fresnelUniforms.uTime.value = elapsed;
    this.fresnelUniforms.uClearance.value = this.clearance;
    this.fresnelUniforms.uSwirlEnergy.value = this.swirlEnergy;
    this.fresnelUniforms.uPulse.value = this.pulse;
    this.fresnelUniforms.uCharge.value = this.chargeLevel;
    this.fresnelUniforms.uTouchDir.value.copy(this._touchDirLocal);
    this.fresnelUniforms.uTouchGlow.value = this.attractStrength * (0.85 + this.chargeLevel * 1.1);

    for (let rIdx = 0; rIdx < 3; rIdx++) {
      const rp = this._ripples[rIdx];
      if (rp.age < 2.2) rp.age += dt;
      this.fresnelUniforms[`uRippleOrigin${rIdx}`].value.copy(rp.origin);
      this.fresnelUniforms[`uRippleAge${rIdx}`].value = rp.age;
      this.fresnelUniforms[`uRippleAmp${rIdx}`].value = rp.amp;
    }

    // Charge ring faces camera and displays dispersion progress during dormant/swirling phase
    this.chargeRing.lookAt(camera.position);
    this.chargeRing.position.y = this.orbGroup.position.y;
    const targetRingOpacity = showChargeRing && this.clearance > 0.01 && this.clearance < 0.995 ? 0.92 : 0.0;
    this.chargeUniforms.uOpacity.value = THREE.MathUtils.lerp(
      this.chargeUniforms.uOpacity.value,
      targetRingOpacity,
      Math.min(1, dt * 6.5)
    );
    this.chargeUniforms.uProgress.value = this.clearance;
    this.chargeUniforms.uTime.value = elapsed;

    // Inner astrolabe emergence as mist clears
    const reveal = THREE.MathUtils.smoothstep(this.clearance, 0.12, 0.95);
    const astroScale = 0.74 + reveal * 0.26 + this.pulse * 0.05;
    this.astrolabeGroup.scale.setScalar(astroScale);

    const spinBoost = 1 + this.swirlEnergy * 3.8 + this.pulse * 2.2;
    this.coreMesh.rotation.y += dt * 0.85 * spinBoost;
    this.coreMesh.rotation.x += dt * 0.42 * spinBoost;
    this.cageMesh.rotation.y -= dt * 0.55 * spinBoost;
    this.cageMesh.rotation.z += dt * 0.32 * spinBoost;

    this.coreMat.emissiveIntensity = 0.35 + reveal * 1.45 + this.pulse * 1.4;
    this.coreMat.opacity = 0.24 + reveal * 0.62;
    this.cageMat.opacity = 0.08 + reveal * 0.52 + this.pulse * 0.25;
    this.coreGlowMat.opacity = 0.14 + reveal * 0.42 + Math.sin(elapsed * 2.6) * 0.05 + this.pulse * 0.25;
    const glowScale = 0.68 + reveal * 0.45 + Math.sin(elapsed * 2.1) * 0.07 + this.pulse * 0.45;
    this.coreGlow.scale.set(glowScale, glowScale, 1);

    this.ringMetalMat.opacity = 0.06 + reveal * 0.88;
    this.ringMetalMat.emissiveIntensity = 0.15 + reveal * 0.75 + this.pulse * 0.9;
    this.zodiacBandMat.opacity = 0.05 + reveal * 0.82 + this.pulse * 0.2;
    this.alchemyBandMat.opacity = 0.04 + reveal * 0.74 + this.pulse * 0.2;

    this.astroRings.forEach(({ holder, cfg }) => {
      holder.rotation.y += cfg.speedY * dt * spinBoost;
      holder.rotation.x += cfg.speedX * dt * (0.6 + this.swirlEnergy * 1.8);
    });

    // Inner constellations gently drift and brighten
    this.constellationGroup.rotation.y += dt * (0.09 + this.swirlEnergy * 0.55);
    this.constellationGroup.rotation.x = Math.sin(elapsed * 0.35) * 0.12;
    this.constellationStarMat.opacity = 0.06 + reveal * 0.9 + Math.sin(elapsed * 3.1) * 0.06;
    this.constellationLineMat.opacity = 0.02 + reveal * 0.42 + this.pulse * 0.25;

    // Inner stardust responds physically to fingertip magnetic vortex & starburst impulse
    const spinBoostDust = 0.14 + this.swirlEnergy * 0.95 + this.chargeLevel * 1.8;
    this.innerDust.rotation.y += dt * spinBoostDust;
    const dustAttr = this.innerDust.geometry.attributes.position;
    const dPos = dustAttr.array;
    const dBase = this._dustBasePositions;
    const dVel = this._dustVelocities;
    const ax = this._attractLocal.x;
    const ay = this._attractLocal.y;
    const az = this._attractLocal.z;
    const pullK = this.attractStrength * 3.8;
    const maxR = 1.42;

    // Transform attract point into innerDust's rotated local space
    const cosY = Math.cos(-this.innerDust.rotation.y);
    const sinY = Math.sin(-this.innerDust.rotation.y);
    const lax = ax * cosY - az * sinY;
    const laz = ax * sinY + az * cosY;

    for (let i = 0; i < dPos.length; i += 3) {
      // Spring back toward home orbit
      dVel[i] += (dBase[i] - dPos[i]) * 2.6 * dt;
      dVel[i + 1] += (dBase[i + 1] - dPos[i + 1]) * 2.6 * dt;
      dVel[i + 2] += (dBase[i + 2] - dPos[i + 2]) * 2.6 * dt;

      // Magnetic attraction + swirling tangential force toward fingertip
      if (pullK > 0.02) {
        const dx = lax - dPos[i];
        const dy = ay - dPos[i + 1];
        const dz = laz - dPos[i + 2];
        const dist = Math.hypot(dx, dy, dz) + 0.18;
        const f = (pullK / (dist * dist + 0.45)) * dt;
        dVel[i] += dx * f - dz * f * 0.55;
        dVel[i + 1] += dy * f;
        dVel[i + 2] += dz * f + dx * f * 0.55;
      }

      dVel[i] *= 0.92;
      dVel[i + 1] *= 0.92;
      dVel[i + 2] *= 0.92;

      dPos[i] += dVel[i] * dt;
      dPos[i + 1] += dVel[i + 1] * dt;
      dPos[i + 2] += dVel[i + 2] * dt;

      // Keep trapped gracefully inside crystal shell
      const rad = Math.hypot(dPos[i], dPos[i + 1], dPos[i + 2]);
      if (rad > maxR) {
        const inv = maxR / rad;
        dPos[i] *= inv;
        dPos[i + 1] *= inv;
        dPos[i + 2] *= inv;
      }
    }
    dustAttr.needsUpdate = true;
    this.innerDustMat.opacity = 0.18 + reveal * 0.68 + this.swirlEnergy * 0.25 + this.chargeLevel * 0.35;

    // Outer ambient aura
    this.outerAuraMat.opacity = 0.16 + reveal * 0.22 + this.swirlEnergy * 0.16 + this.pulse * 0.28;

    // Pedestal gems & ground magic circles
    this.gemMat.emissiveIntensity = 0.8 + reveal * 1.4 + this.pulse * 1.8;
    this.uplightMat.opacity = 0.35 + reveal * 0.45 + this.pulse * 0.35;

    this.outerMagicCircle.rotation.z += dt * (0.06 + reveal * 0.08 + this.swirlEnergy * 0.35);
    this.innerMagicCircle.rotation.z -= dt * (0.11 + reveal * 0.14 + this.swirlEnergy * 0.55);
    this.outerCircleMat.opacity = 0.18 + reveal * 0.34 + this.swirlEnergy * 0.18 + this.pulse * 0.35;
    this.innerCircleMat.opacity = 0.12 + reveal * 0.3 + this.swirlEnergy * 0.22 + this.pulse * 0.4;
  }
}
