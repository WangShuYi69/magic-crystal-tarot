import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';

export const HAND_GESTURES = {
  NONE: 'NONE',
  OPEN_PALM: 'OPEN_PALM',
  PINCH: 'PINCH',
  FIST: 'FIST',
  SWIRL: 'SWIRL',
  NEUTRAL: 'NEUTRAL',
};

const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

const MODEL_CDN_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
const WASM_CDN_URL =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm';

function dist2D(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export class HandTracker {
  constructor({ videoEl, canvasEl, callbacks = {} }) {
    this.video = videoEl;
    this.canvas = canvasEl;
    this.ctx = canvasEl.getContext('2d');
    this.callbacks = callbacks;

    this.handLandmarker = null;
    this.stream = null;
    this.running = false;
    this.initializing = false;
    this.rafId = null;
    this.lastVideoTime = -1;

    this.accentColor = '#f3cf7a';
    this.secondaryColor = '#9c78ff';

    // Smoothed hand tracking coords (mirrored NDC: x in [-1, 1], y in [-1, 1])
    this.smoothX = 0;
    this.smoothY = 0;
    this.prevX = 0;
    this.prevY = 0;
    this.hasSmoothed = false;

    // Swirl angular tracker history
    this.trailHistory = [];
    this.lastAngle = null;
    this.swirlIntensity = 0;

    // Gesture hysteresis
    this.isPinching = false;
    this.activeGesture = HAND_GESTURES.NONE;
    this.gestureHoldTime = 0;
    this.lastFrameTs = 0;
  }

  setAccentColors(primary, secondary) {
    this.accentColor = primary;
    this.secondaryColor = secondary;
  }

  async _initLandmarker() {
    if (this.handLandmarker) return this.handLandmarker;

    let vision;
    try {
      vision = await FilesetResolver.forVisionTasks('./mediapipe/wasm');
    } catch {
      vision = await FilesetResolver.forVisionTasks(WASM_CDN_URL);
    }

    const createWithModel = async (modelAssetPath, delegate) =>
      HandLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath, delegate },
        runningMode: 'VIDEO',
        numHands: 1,
        minHandDetectionConfidence: 0.55,
        minHandPresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });

    try {
      this.handLandmarker = await createWithModel('./mediapipe/hand_landmarker.task', 'GPU');
    } catch {
      try {
        this.handLandmarker = await createWithModel('./mediapipe/hand_landmarker.task', 'CPU');
      } catch {
        this.handLandmarker = await createWithModel(MODEL_CDN_URL, 'CPU');
      }
    }
    return this.handLandmarker;
  }

  async start() {
    if (this.running || this.initializing) return;
    this.initializing = true;
    this.callbacks.onStatus?.('loading', '正在唤醒摄像头与手势灵瞳…');

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('当前浏览器不支持摄像头权限');
      }

      this.stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: 'user',
        },
        audio: false,
      });
      this.video.srcObject = this.stream;
      await this.video.play();

      this.callbacks.onStatus?.('loading', '正在载入手势识别星阵…');
      await this._initLandmarker();

      this.running = true;
      this.initializing = false;
      this.hasSmoothed = false;
      this.trailHistory = [];
      this.lastAngle = null;
      this.lastFrameTs = performance.now();

      this.callbacks.onStatus?.('active', '隔空手势已激活');
      this._loop();
    } catch (err) {
      this.initializing = false;
      this.stop();
      const msg =
        err?.name === 'NotAllowedError'
          ? '未获得摄像头权限，可继续使用鼠标体验全部交互'
          : err?.message || '摄像头启动失败，已保留鼠标交互';
      this.callbacks.onStatus?.('error', msg);
    }
  }

  stop() {
    this.running = false;
    this.initializing = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.video) {
      this.video.srcObject = null;
    }
    this.hasSmoothed = false;
    this.activeGesture = HAND_GESTURES.NONE;
    this.callbacks.onHandLost?.();
    this.callbacks.onStatus?.('idle', '手势未开启');
  }

  _classifyHand(lm) {
    const wrist = lm[0];
    const middleMcp = lm[9];
    const palmSize = Math.max(0.06, dist2D(wrist, middleMcp));

    // Finger extension check (tip significantly farther from wrist than PIP joint)
    const isExtended = (tipIdx, pipIdx) =>
      dist2D(lm[tipIdx], wrist) > dist2D(lm[pipIdx], wrist) * 1.16;

    const indexExt = isExtended(8, 6);
    const middleExt = isExtended(12, 10);
    const ringExt = isExtended(16, 14);
    const pinkyExt = isExtended(20, 18);
    const extCount = [indexExt, middleExt, ringExt, pinkyExt].filter(Boolean).length;

    // Pinch distance between thumb tip (4) and index tip (8)
    const pinchRatio = dist2D(lm[4], lm[8]) / palmSize;
    if (!this.isPinching && pinchRatio < 0.36) {
      this.isPinching = true;
    } else if (this.isPinching && pinchRatio > 0.5) {
      this.isPinching = false;
    }

    if (this.isPinching) {
      return HAND_GESTURES.PINCH;
    }
    if (extCount >= 4) {
      return HAND_GESTURES.OPEN_PALM;
    }
    if (extCount === 0) {
      return HAND_GESTURES.FIST;
    }
    return HAND_GESTURES.NEUTRAL;
  }

  _detectSwirl(nx, ny, dt) {
    this.trailHistory.push({ x: nx, y: ny });
    if (this.trailHistory.length > 22) {
      this.trailHistory.shift();
    }
    if (this.trailHistory.length < 8) return 0;

    // Compute rolling centroid of recent hand path
    let cx = 0;
    let cy = 0;
    for (const p of this.trailHistory) {
      cx += p.x;
      cy += p.y;
    }
    cx /= this.trailHistory.length;
    cy /= this.trailHistory.length;

    const dx = nx - cx;
    const dy = ny - cy;
    const rad = Math.hypot(dx, dy);

    if (rad < 0.06) {
      this.lastAngle = null;
      return 0;
    }

    const ang = Math.atan2(dy, dx);
    let dAng = 0;
    if (this.lastAngle !== null) {
      dAng = ang - this.lastAngle;
      while (dAng > Math.PI) dAng -= Math.PI * 2;
      while (dAng < -Math.PI) dAng += Math.PI * 2;
      if (Math.abs(dAng) > 1.1) dAng = 0;
    }
    this.lastAngle = ang;

    const speed = Math.abs(dAng) / Math.max(dt, 0.016);
    if (speed > 0.65 && rad > 0.07) {
      this.swirlIntensity = Math.min(1, this.swirlIntensity + dt * 3.5);
      return dAng;
    }
    this.swirlIntensity = Math.max(0, this.swirlIntensity - dt * 2.2);
    return 0;
  }

  _drawHud(landmarks, gesture) {
    const w = this.canvas.width;
    const h = this.canvas.height;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, w, h);

    // Mirrored dim mystical webcam backdrop
    if (this.video.readyState >= 2) {
      ctx.save();
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
      ctx.globalAlpha = 0.42;
      ctx.drawImage(this.video, 0, 0, w, h);
      ctx.restore();
    }

    // Subtle dark vignette
    ctx.fillStyle = 'rgba(8, 6, 20, 0.42)';
    ctx.fillRect(0, 0, w, h);

    if (!landmarks || landmarks.length === 0) return;

    const primary = gesture === HAND_GESTURES.PINCH ? '#ffe99e' : this.accentColor;

    // Draw mirrored glowing hand skeleton
    ctx.save();
    ctx.strokeStyle = primary;
    ctx.lineWidth = 2;
    ctx.shadowColor = this.secondaryColor;
    ctx.shadowBlur = 8;

    ctx.beginPath();
    for (const [a, b] of HAND_CONNECTIONS) {
      const p1 = landmarks[a];
      const p2 = landmarks[b];
      ctx.moveTo((1 - p1.x) * w, p1.y * h);
      ctx.lineTo((1 - p2.x) * w, p2.y * h);
    }
    ctx.stroke();

    // Glowing fingertip stars
    const tips = [4, 8, 12, 16, 20];
    landmarks.forEach((pt, idx) => {
      const x = (1 - pt.x) * w;
      const y = pt.y * h;
      const isTip = tips.includes(idx);
      ctx.fillStyle = isTip ? '#ffffff' : primary;
      ctx.beginPath();
      ctx.arc(x, y, isTip ? 3.5 : 2, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  _loop() {
    if (!this.running) return;
    const now = performance.now();
    const dt = Math.min(0.08, (now - this.lastFrameTs) / 1000);
    this.lastFrameTs = now;

    if (this.video.readyState >= 2 && this.video.currentTime !== this.lastVideoTime) {
      this.lastVideoTime = this.video.currentTime;
      let result = null;
      try {
        result = this.handLandmarker.detectForVideo(this.video, now);
      } catch {
        result = null;
      }

      const lm = result?.landmarks?.[0] || null;
      if (lm) {
        const gesture = this._classifyHand(lm);

        // Palm center (average of wrist 0 and middle MCP 9) -> mirrored NDC (-1..1)
        const rawX = 1 - (lm[0].x + lm[9].x) * 0.5;
        const rawY = (lm[0].y + lm[9].y) * 0.5;
        const ndcX = (rawX - 0.5) * 2.15;
        const ndcY = (0.5 - rawY) * 2.0;

        if (!this.hasSmoothed) {
          this.smoothX = ndcX;
          this.smoothY = ndcY;
          this.prevX = ndcX;
          this.prevY = ndcY;
          this.hasSmoothed = true;
        } else {
          this.prevX = this.smoothX;
          this.prevY = this.smoothY;
          this.smoothX += (ndcX - this.smoothX) * 0.34;
          this.smoothY += (ndcY - this.smoothY) * 0.34;
        }

        const vx = (this.smoothX - this.prevX) / Math.max(dt, 0.016);
        const vy = (this.smoothY - this.prevY) / Math.max(dt, 0.016);

        const swirlDelta =
          gesture === HAND_GESTURES.OPEN_PALM || gesture === HAND_GESTURES.NEUTRAL
            ? this._detectSwirl(this.smoothX, this.smoothY, dt)
            : 0;

        const effectiveGesture =
          swirlDelta !== 0 && this.swirlIntensity > 0.35 ? HAND_GESTURES.SWIRL : gesture;

        if (gesture === this.activeGesture) {
          this.gestureHoldTime += dt;
        } else {
          this.activeGesture = gesture;
          this.gestureHoldTime = 0;
        }

        this._drawHud(lm, effectiveGesture);

        this.callbacks.onHandFrame?.({
          ndcX: this.smoothX,
          ndcY: this.smoothY,
          vx,
          vy,
          gesture,
          displayGesture: effectiveGesture,
          holdTime: this.gestureHoldTime,
          swirlDelta,
          dt,
        });
      } else {
        this.hasSmoothed = false;
        this.isPinching = false;
        this.trailHistory = [];
        this.lastAngle = null;
        this.activeGesture = HAND_GESTURES.NONE;
        this.gestureHoldTime = 0;
        this._drawHud(null, HAND_GESTURES.NONE);
        this.callbacks.onHandLost?.();
      }
    }

    this.rafId = requestAnimationFrame(() => this._loop());
  }
}
