import './styles/main.css';
import { MagicScene } from './scene/MagicScene.js';
import { THEMES, THEME_ORDER } from './scene/themes.js';
import { SPREAD_POSITIONS, buildSpreadSynthesis } from './data/tarotDeck.js';
import { HandTracker, HAND_GESTURES } from './gesture/HandTracker.js';
import { MysticAudio } from './audio/MysticAudio.js';
import { exportOraclePoster } from './utils/OraclePoster.js';

const GESTURE_TEXT = {
  [HAND_GESTURES.NONE]: '等待手掌入镜',
  [HAND_GESTURES.OPEN_PALM]: '🖐️ 张掌 · 感应 / 翻转 / 挥手切牌',
  [HAND_GESTURES.PINCH]: '🤏 捏合 · 隔空抽牌',
  [HAND_GESTURES.FIST]: '✊ 握拳 · 蓄力星爆 / 重聚迷雾',
  [HAND_GESTURES.SWIRL]: '🌀 画圈 · 驱散迷雾唤星',
  [HAND_GESTURES.POINT]: '☝️ 食指 · 凌空星轨画笔',
  [HAND_GESTURES.PEACE]: '✌️ 比耶 · 切换视觉风格',
  [HAND_GESTURES.TWO_HAND_ZOOM]: '🙌 双手控场 · 自由缩放审视',
  [HAND_GESTURES.TWO_HAND_PRAY]: '🙏 双手合十 · 许愿流星注能',
  [HAND_GESTURES.NEUTRAL]: '✨ 星尘灵瞳追踪中',
};

class MagicCrystalApp {
  constructor() {
    this.phase = 'DORMANT'; // DORMANT | SELECTING | DRAWN | REVEALED
    this.spreadMode = 'single'; // single | three
    this.themeId = 'eclipse';
    this.mistProgress = 0; // 0 .. 1
    this.autoAwakening = false;
    this.drawerCollapsed = false;
    this.activeTabIndex = 0;

    // Wish ritual state
    this.wishText = '';
    this.wishBarPinned = false;

    // Pointer swirling, crystal touch/charge & constellation brush state
    this.pointerDown = false;
    this.pointerOnOrb = false;
    this.orbPressStartTs = 0;
    this.orbChargeProgress = 0;
    this.paintingConstellation = false;
    this.lastPointerX = 0;
    this.lastPointerY = 0;
    this.dragMoved = 0;
    this.lastMouseAngle = null;
    this.lastRippleTs = 0;

    // Hand gesture cooldowns
    this.lastPinchDrawTs = 0;
    this.lastFlipGestureTs = 0;
    this.lastResetGestureTs = 0;
    this.lastPeaceThemeTs = 0;
    this.lastPrayWishTs = 0;
    this.lastWaveSwitchTs = 0;
    this.handPainting = false;
    this.cameraEnabled = false;
    this._toastTimer = null;

    this._cacheDom();
    this.audio = new MysticAudio();
    this.scene = new MagicScene(this.dom.canvas, {
      onCardHover: () => this.audio.playCardHover(),
      onCardDrawn: (rec, count, total) => this._handleCardDrawn(rec, count, total),
      onCardFlipStart: () => {},
      onCardRevealed: (rec) => this._handleCardRevealed(rec),
      onInspectRevealed: (rec) => this._handleInspectRevealed(rec),
      onMeteorShowerAuto: () => {
        this.audio.playMeteorShower();
        this.showToast('✨ 星轨灵气蓄满！漫天流金流星雨降临');
      },
      onMeteorShowerStart: () => {
        this.audio.playMeteorShower();
      },
    });

    this.handTracker = new HandTracker({
      videoEl: this.dom.video,
      canvasEl: this.dom.handCanvas,
      callbacks: {
        onStatus: (state, msg) => this._handleCameraStatus(state, msg),
        onHandFrame: (frame) => this._handleHandFrame(frame),
        onHandLost: () => this._handleHandLost(),
      },
    });

    this._bindEvents();
    this._syncUI();
    this._startLoop();
  }

  _cacheDom() {
    const $ = (id) => document.getElementById(id);
    this.dom = {
      canvas: $('magic-canvas'),
      video: $('webcam-video'),
      phasePillText: $('phase-pill-text'),
      btnModeSingle: $('btn-mode-single'),
      btnModeThree: $('btn-mode-three'),
      themeChips: Array.from(document.querySelectorAll('.theme-chip')),
      btnCamera: $('btn-camera'),
      btnCameraText: $('btn-camera-text'),
      btnWishToggle: $('btn-wish-toggle'),
      btnMeteor: $('btn-meteor'),
      btnAudio: $('btn-audio'),
      btnGuide: $('btn-guide'),
      btnZen: $('btn-zen'),
      btnZenExit: $('btn-zen-exit'),
      wishBadge: $('wish-badge'),
      wishBadgeText: $('wish-badge-text'),
      wishBar: $('wish-bar'),
      wishInput: $('wish-input'),
      btnInfuseWish: $('btn-infuse-wish'),
      wishChips: Array.from(document.querySelectorAll('.wish-chip')),
      spreadBar: $('spread-bar'),
      spreadSlots: [0, 1, 2].map((i) => $(`slot-${i}`)),
      spreadSlotCards: [0, 1, 2].map((i) => $(`slot-card-${i}`)),
      handHud: $('hand-hud'),
      handCanvas: $('hand-canvas'),
      handGestureLabel: $('hand-gesture-label'),
      oracleDrawer: $('oracle-drawer'),
      oracleBody: $('oracle-body'),
      oracleTabs: $('oracle-tabs'),
      oracleWishEcho: $('oracle-wish-echo'),
      oracleWishEchoText: $('oracle-wish-echo-text'),
      btnCollapseOracle: $('btn-collapse-oracle'),
      btnReopenOracle: $('btn-reopen-oracle'),
      oracleRoman: $('oracle-roman'),
      oracleElement: $('oracle-element'),
      oracleOrientation: $('oracle-orientation'),
      oracleTitle: $('oracle-title'),
      oracleSubtitle: $('oracle-subtitle'),
      oracleEffectName: $('oracle-effect-name'),
      oracleKeywords: $('oracle-keywords'),
      oracleQuote: $('oracle-quote'),
      oracleInsight: $('oracle-insight'),
      oracleGuidance: $('oracle-guidance'),
      oracleSynthesisBox: $('oracle-synthesis-box'),
      oracleSynthesisText: $('oracle-synthesis-text'),
      btnReplayFx: $('btn-replay-fx'),
      btnExportPoster: $('btn-export-poster'),
      btnExportDock: $('btn-export-dock'),
      btnResetDrawer: $('btn-reset-drawer'),
      ritualIcon: $('ritual-icon'),
      ritualText: $('ritual-text'),
      ritualProgress: $('ritual-progress'),
      btnQuickAwaken: $('btn-quick-awaken'),
      btnRevealCard: $('btn-reveal-card'),
      btnDrawRandom: $('btn-draw-random'),
      btnResetDock: $('btn-reset-dock'),
      toast: $('toast'),
      guideModal: $('guide-modal'),
      btnCloseGuide: $('btn-close-guide'),
    };
  }

  _bindEvents() {
    const unlockAudio = () => this.audio.ensureStarted();
    window.addEventListener('pointerdown', unlockAudio, { once: true });
    window.addEventListener('keydown', unlockAudio, { once: true });

    // Spread mode switcher
    this.dom.btnModeSingle.addEventListener('click', () => this.setSpreadMode('single'));
    this.dom.btnModeThree.addEventListener('click', () => this.setSpreadMode('three'));

    // Visual theme switcher
    this.dom.themeChips.forEach((chip) => {
      chip.addEventListener('click', () => this.setTheme(chip.dataset.theme));
    });

    // Camera toggle
    this.dom.btnCamera.addEventListener('click', () => {
      if (this.cameraEnabled) {
        this.cameraEnabled = false;
        this.handTracker.stop();
      } else {
        this.cameraEnabled = true;
        this.handTracker.start();
      }
    });

    // Wish infusion toggle & presets
    this.dom.btnWishToggle.addEventListener('click', () => {
      this.wishBarPinned = !this.wishBarPinned;
      this._syncWishBarVisibility();
      if (!this.dom.wishBar.classList.contains('hidden')) {
        this.dom.wishInput.focus();
      }
    });

    this.dom.wishChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        const preset = chip.dataset.wish || '';
        this.dom.wishInput.value = preset;
        this.infuseWish(preset);
      });
    });

    this.dom.btnInfuseWish.addEventListener('click', () => {
      const txt = this.dom.wishInput.value.trim() || '愿星象映照此刻最需要的启示';
      this.infuseWish(txt);
    });

    this.dom.wishInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const txt = this.dom.wishInput.value.trim() || '愿星象映照此刻最需要的启示';
        this.infuseWish(txt);
      }
      e.stopPropagation(); // don't trigger global Space/R/H/M while typing wish!
    });

    // Meteor shower button
    this.dom.btnMeteor.addEventListener('click', () => {
      this.audio.ensureStarted();
      this.scene.cosmic.triggerMeteorShower(28);
      this.showToast('☄️ 星穹回应 · 漫天流金流星雨倾泻而下');
    });

    // Audio mute toggle
    this.dom.btnAudio.addEventListener('click', () => {
      const muted = this.audio.toggleMute();
      this.dom.btnAudio.textContent = muted ? '🔇' : '🔊';
      this.showToast(muted ? '氛围音效已静音' : '空灵氛围音效已开启');
    });

    // Guide modal
    this.dom.btnGuide.addEventListener('click', () => this.dom.guideModal.classList.remove('hidden'));
    this.dom.btnCloseGuide.addEventListener('click', () => this.dom.guideModal.classList.add('hidden'));
    this.dom.guideModal.addEventListener('click', (e) => {
      if (e.target === this.dom.guideModal) this.dom.guideModal.classList.add('hidden');
    });

    // Zen mode
    this.dom.btnZen.addEventListener('click', () => this.toggleZenMode(true));
    this.dom.btnZenExit.addEventListener('click', () => this.toggleZenMode(false));

    // Ritual quick buttons
    this.dom.btnQuickAwaken.addEventListener('click', () => {
      this.audio.ensureStarted();
      this.autoAwakening = true;
    });

    this.dom.btnDrawRandom.addEventListener('click', () => {
      if (this.phase !== 'SELECTING') return;
      const idx =
        this.scene.tarotSystem.hoveredIndex >= 0
          ? this.scene.tarotSystem.hoveredIndex
          : this.scene.tarotSystem.getFrontmostOrbitCardIndex(this.scene.camera);
      if (idx >= 0) this.scene.tarotSystem.drawCard(idx);
    });

    this.dom.btnRevealCard.addEventListener('click', () => this._triggerRevealNext());
    this.dom.btnResetDock.addEventListener('click', () => this.resetRitual());
    this.dom.btnResetDrawer.addEventListener('click', () => this.resetRitual());

    this.dom.btnReplayFx.addEventListener('click', () => {
      const slot = this.scene.tarotSystem.activeInspectSlot;
      const rec = this.scene.tarotSystem.drawnEntries[slot];
      if (rec && rec.revealed) {
        this.scene.crystalBall.triggerPulse(1.0);
        this.scene.cardEffects.playCardEffect(rec.card, rec.entry.holder.position.clone());
        this.audio.playCardReveal(rec.card.soundProfile);
      }
    });

    // Export Oracle Poster PNG
    const doExport = () => this.exportCurrentPoster();
    this.dom.btnExportPoster.addEventListener('click', doExport);
    this.dom.btnExportDock.addEventListener('click', doExport);

    // Oracle drawer collapse / reopen
    this.dom.btnCollapseOracle.addEventListener('click', () => {
      this.drawerCollapsed = true;
      this._updateDrawerVisibility();
    });
    this.dom.btnReopenOracle.addEventListener('click', () => {
      this.drawerCollapsed = false;
      this._updateDrawerVisibility();
    });

    // Spread slot click (focus revealed card or reveal face-down slot)
    this.dom.spreadSlots.forEach((btn) => {
      btn.addEventListener('click', () => {
        const slot = Number(btn.dataset.slot);
        const rec = this.scene.tarotSystem.drawnEntries[slot];
        if (!rec) return;
        if (!rec.revealed && this.scene.tarotSystem.allDrawn()) {
          this.scene.tarotSystem.revealDrawnSlot(slot);
        } else if (rec.revealed) {
          this.drawerCollapsed = false;
          this.scene.tarotSystem.focusRevealedSlot(slot);
        }
      });
    });

    // Canvas pointer interaction (crystal ripples/starburst, constellation brush, card ring spin, card flip)
    const canvas = this.dom.canvas;
    canvas.addEventListener('pointerdown', (e) => {
      this.pointerDown = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.dragMoved = 0;

      const { ndcX, ndcY } = this._clientToNdc(e.clientX, e.clientY);
      const cardHit = this.scene.pickCardAtNdc(ndcX, ndcY);
      const orbHit = cardHit < 0 ? this.scene.pickCrystalBallAtNdc(ndcX, ndcY) : null;

      if (orbHit) {
        this.pointerOnOrb = true;
        this.orbPressStartTs = performance.now();
        this.orbChargeProgress = 0;
        this._triggerOrbRipple(orbHit, 1.15);
      } else if (cardHit < 0 && this.phase !== 'SELECTING') {
        // Dragging in empty cosmic sky paints luminous 3D constellation star-trails!
        this.paintingConstellation = true;
        const pt = this.scene.ndcToInteractionWorld(ndcX, ndcY, 1.4);
        this.scene.cosmic.addConstellationPoint(pt);
        this.audio.playConstellationStar();
      }
    });

    window.addEventListener('pointerup', (e) => {
      if (this.pointerOnOrb) {
        if (this.orbChargeProgress >= 0.45) {
          // Release charged Starburst Pulse!
          this._triggerStarburst();
        }
        this.pointerOnOrb = false;
        this.orbChargeProgress = 0;
        this.scene.crystalBall.setChargeLevel(0);
      }

      if (this.paintingConstellation) {
        this.paintingConstellation = false;
        this.scene.cosmic.endConstellationStroke();
      }

      if (this.pointerDown && this.dragMoved < 10 && e.target === canvas) {
        this._handleCanvasClick(e.clientX, e.clientY);
      }
      this.pointerDown = false;
    });

    window.addEventListener('pointermove', (e) => this._handlePointerMove(e));

    canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        if (this.phase === 'SELECTING') {
          this.scene.tarotSystem.spinOrbit(e.deltaY * 0.0042);
        } else {
          // Smooth camera zoom in/out for inspecting crystal orb & holographic tarot cards
          this.scene.adjustZoom(-e.deltaY * 0.00075);
        }
      },
      { passive: false }
    );

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (document.activeElement === this.dom.wishInput) return;

      if (e.code === 'KeyH') {
        this.toggleZenMode();
      } else if (e.code === 'KeyR') {
        this.resetRitual();
      } else if (e.code === 'KeyM') {
        this.audio.ensureStarted();
        this.scene.cosmic.triggerMeteorShower(28);
        this.showToast('☄️ 星穹回应 · 漫天流金流星雨倾泻而下');
      } else if (e.code === 'Space') {
        e.preventDefault();
        if (this.phase === 'DORMANT') {
          this.autoAwakening = true;
        } else if (this.phase === 'DRAWN' || (this.phase === 'REVEALED' && !this.scene.tarotSystem.allRevealed())) {
          this._triggerRevealNext();
        }
      } else if (e.code === 'Escape') {
        this.dom.guideModal.classList.add('hidden');
      }
    });
  }

  _clientToNdc(clientX, clientY) {
    return {
      ndcX: (clientX / window.innerWidth) * 2 - 1,
      ndcY: -(clientY / window.innerHeight) * 2 + 1,
    };
  }

  _triggerOrbRipple(worldPt, strength = 1.0) {
    const now = performance.now();
    this.scene.crystalBall.triggerRipple(worldPt, strength);
    this.scene.handTrail.emit(worldPt, 6, 0.14, 0.72);
    if (now - this.lastRippleTs > 130) {
      this.lastRippleTs = now;
      const pitch = Math.max(0, Math.min(1, (worldPt.y + 1.5) / 3.2));
      this.audio.playCrystalRipple(pitch);
    }
  }

  _triggerStarburst() {
    this.scene.crystalBall.triggerStarburst();
    this.scene.cardEffects.triggerShockwave(
      this.scene.crystalBall.orbGroup.position.clone(),
      this.scene.theme.goldColor,
      this.scene.theme.fresnelRimA,
      1.55
    );
    this.audio.playStarburst();
    this.showToast('✦ 星爆脉冲释放！水晶球能量震亮整座星盘');

    // In dormant state, a starburst also boosts mist dispersion generously!
    if (this.phase === 'DORMANT') {
      this.mistProgress = Math.min(1, this.mistProgress + 0.35);
      this.scene.crystalBall.setTargetClearance(this.mistProgress);
      this.dom.ritualProgress.classList.remove('hidden');
      this.dom.ritualProgress.textContent = `${Math.round(this.mistProgress * 100)}%`;
      if (this.mistProgress >= 1) {
        this._awakenCrystalBall();
      }
    }
  }

  infuseWish(text) {
    const clean = (text || '').trim() || '愿星象映照此刻最需要的启示';
    this.wishText = clean;
    this.wishBarPinned = false;
    this.dom.wishBadgeText.textContent = `「${clean}」`;
    this.dom.wishBadge.classList.remove('hidden');
    this._syncWishBarVisibility();

    this.audio.playWishMeteor();
    this.showToast(`☄️ 心愿已化作流星注入水晶球：「${clean}」`);

    const targetPos = this.scene.crystalBall.orbGroup.position.clone();
    this.scene.cosmic.launchWishMeteor(targetPos, (impactPt) => {
      this.scene.crystalBall.triggerRipple(impactPt.clone().add({ x: 0, y: 0.2, z: 1.5 }), 1.75);
      this.scene.crystalBall.triggerPulse(1.45);
      this.scene.cardEffects.triggerShockwave(
        impactPt,
        this.scene.theme.goldColor,
        this.scene.theme.fresnelRimA,
        1.35
      );
      this.audio.playStarburst();

      if (this.phase === 'DORMANT') {
        this.mistProgress = Math.min(0.92, this.mistProgress + 0.28);
        this.scene.crystalBall.setTargetClearance(this.mistProgress);
        this.dom.ritualProgress.classList.remove('hidden');
        this.dom.ritualProgress.textContent = `${Math.round(this.mistProgress * 100)}%`;
      }
    });

    // If oracle drawer is already open, refresh wish echo
    if (!this.dom.oracleDrawer.classList.contains('hidden')) {
      this.dom.oracleWishEcho.classList.remove('hidden');
      this.dom.oracleWishEchoText.textContent = `「${clean}」`;
    }
  }

  exportCurrentPoster() {
    const ok = exportOraclePoster({
      entries: this.scene.tarotSystem.drawnEntries,
      activeSlot: this.scene.tarotSystem.activeInspectSlot,
      spreadMode: this.spreadMode,
      wishText: this.wishText,
      theme: this.scene.theme,
      getArtworkCanvas: (id) => this.scene.tarotSystem.getCardArtworkCanvas(id),
    });
    if (ok) {
      this.audio.playPosterCapture();
      this.showToast('🖼 暗金神谕星签海报已生成并开始下载');
    } else {
      this.showToast('请先翻转揭晓塔罗牌后再保存星签');
    }
  }

  _handlePointerMove(e) {
    const { ndcX, ndcY } = this._clientToNdc(e.clientX, e.clientY);
    this.scene.setParallax(ndcX, ndcY);
    // Drive 3D card tilt parallax & holographic gold-foil sweep
    this.scene.tarotSystem.setPointerTilt(ndcX, ndcY);

    if (this.pointerDown) {
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.dragMoved += Math.hypot(dx, dy);
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;

      if (this.phase === 'SELECTING' && !this.pointerOnOrb) {
        this.scene.tarotSystem.spinOrbit(dx * 0.0085);
      }

      if (this.paintingConstellation) {
        const pt = this.scene.ndcToInteractionWorld(ndcX, ndcY, 1.4);
        this.scene.cosmic.addConstellationPoint(pt);
        this.audio.playConstellationStar();
      }
    }

    // Crystal ball magnetic nebula vortex attraction when hovering or dragging across the sphere
    const orbHit = this.scene.pickCrystalBallAtNdc(ndcX, ndcY);
    if (orbHit && (this.phase === 'DORMANT' || this.phase === 'SELECTING')) {
      this.scene.crystalBall.setAttractWorldPoint(orbHit, true);
      if (this.pointerDown && this.dragMoved > 14 && performance.now() - this.lastRippleTs > 260) {
        this._triggerOrbRipple(orbHit, 0.72);
      }
    } else {
      this.scene.crystalBall.setAttractWorldPoint(null, false);
    }

    // Swirl crystal mist by circling mouse over the crystal sphere area!
    if (this.phase === 'DORMANT' && !this.paintingConstellation) {
      const distFromOrb = Math.hypot(ndcX, ndcY - 0.04);
      if (distFromOrb < 0.72) {
        const ang = Math.atan2(ndcY - 0.04, ndcX);
        if (this.lastMouseAngle !== null) {
          let dAng = ang - this.lastMouseAngle;
          while (dAng > Math.PI) dAng -= Math.PI * 2;
          while (dAng < -Math.PI) dAng += Math.PI * 2;
          const absD = Math.abs(dAng);
          if (absD > 0.015 && absD < 0.85) {
            this._applySwirlMotion(dAng, ndcX, ndcY, 0.088);
          }
        }
        this.lastMouseAngle = ang;
      } else {
        this.lastMouseAngle = null;
      }
    } else if (this.phase === 'SELECTING') {
      const hitIdx = this.scene.pickCardAtNdc(ndcX, ndcY);
      this.scene.tarotSystem.setHoveredCard(hitIdx);
      this.dom.canvas.style.cursor = hitIdx >= 0 ? 'pointer' : 'grab';
    } else if (this.phase === 'DRAWN' || this.phase === 'REVEALED') {
      const hitIdx = this.scene.pickCardAtNdc(ndcX, ndcY);
      this.dom.canvas.style.cursor = hitIdx >= 0 ? 'pointer' : 'crosshair';
    }
  }

  _handleCanvasClick(clientX, clientY) {
    const { ndcX, ndcY } = this._clientToNdc(clientX, clientY);

    if (this.phase === 'SELECTING') {
      const hitIdx = this.scene.pickCardAtNdc(ndcX, ndcY);
      if (hitIdx >= 0) {
        this.scene.tarotSystem.drawCard(hitIdx);
        return;
      }
    } else if (this.phase === 'DRAWN' || this.phase === 'REVEALED') {
      const hitIdx = this.scene.pickCardAtNdc(ndcX, ndcY);
      if (hitIdx >= 0) {
        const rec = this.scene.tarotSystem.drawnEntries.find((d) => d.entry.index === hitIdx);
        if (rec) {
          if (!rec.revealed) {
            this.scene.tarotSystem.revealDrawnSlot(rec.slotIndex);
          } else {
            this.drawerCollapsed = false;
            this.scene.tarotSystem.focusRevealedSlot(rec.slotIndex);
          }
          return;
        }
      }
      if (!this.scene.tarotSystem.allRevealed()) {
        this._triggerRevealNext();
      }
    }
  }

  _applySwirlMotion(dAng, ndcX, ndcY, gainScale = 0.085) {
    if (this.phase !== 'DORMANT') return;
    const mag = Math.abs(dAng);
    this.mistProgress = Math.min(1, this.mistProgress + mag * gainScale);
    this.scene.crystalBall.setTargetClearance(this.mistProgress);
    this.scene.crystalBall.addSwirlImpulse(dAng * 3.0, 1.0);

    const worldPt = this.scene.ndcToInteractionWorld(ndcX, ndcY, 1.95);
    this.scene.handTrail.emit(worldPt, 3, 0.1, 0.45);
    this.audio.playSwirlShimmer(Math.min(1, mag * 6), this.mistProgress);

    this.dom.ritualProgress.classList.remove('hidden');
    this.dom.ritualProgress.textContent = `${Math.round(this.mistProgress * 100)}%`;

    if (this.mistProgress >= 1) {
      this._awakenCrystalBall();
    }
  }

  _awakenCrystalBall() {
    if (this.phase !== 'DORMANT') return;
    this.autoAwakening = false;
    this.mistProgress = 1;
    this.phase = 'SELECTING';
    this.scene.setPhase('SELECTING');
    this.scene.crystalBall.setTargetClearance(1);
    this.scene.crystalBall.triggerPulse(1.45);
    this.scene.crystalBall.triggerRipple(
      this.scene.crystalBall.orbGroup.position.clone().add({ x: 0, y: 0.25, z: 1.6 }),
      1.6
    );
    this.scene.cardEffects.triggerShockwave(
      this.scene.crystalBall.orbGroup.position.clone(),
      this.scene.theme.goldColor,
      this.scene.theme.fresnelRimA,
      1.35
    );
    this.scene.tarotSystem.setSpreadMode(this.spreadMode);
    this.scene.tarotSystem.summonRing();
    this.audio.playAwaken();
    this._syncUI();
  }

  _handleCardDrawn(rec, count, total) {
    this.audio.playCardDraw();
    this.scene.crystalBall.triggerPulse(0.65);

    if (count >= total) {
      this.phase = 'DRAWN';
      this.scene.setPhase('DRAWN');
      this.dom.canvas.style.cursor = 'pointer';
    }
    this._syncSpreadBar();
    this._syncUI();
  }

  _triggerRevealNext() {
    const rec = this.scene.tarotSystem.revealNextUnrevealed();
    if (!rec) return;
    this.audio.playCardDraw();
  }

  _handleCardRevealed(rec) {
    this.phase = 'REVEALED';
    this.scene.setPhase('REVEALED');
    this.audio.playCardReveal(rec.card.soundProfile);

    this.activeTabIndex = rec.slotIndex;
    this.drawerCollapsed = false;
    this._renderOracleContent(rec);
    this._syncSpreadBar();
    this._syncUI();
  }

  _handleInspectRevealed(rec) {
    this.activeTabIndex = rec.slotIndex;
    this.audio.playCardReveal(rec.card.soundProfile);
    this._renderOracleContent(rec);
    this._syncSpreadBar();
    this._updateDrawerVisibility();
  }

  _renderOracleContent(rec) {
    const card = rec.card;
    const detail = rec.reversed ? card.reversed : card.upright;

    if (this.wishText) {
      this.dom.oracleWishEcho.classList.remove('hidden');
      this.dom.oracleWishEchoText.textContent = `「${this.wishText}」`;
    } else {
      this.dom.oracleWishEcho.classList.add('hidden');
    }

    this.dom.oracleRoman.textContent = card.roman;
    this.dom.oracleElement.textContent = card.element;
    this.dom.oracleOrientation.textContent = rec.reversed ? '逆位 · REVERSED' : '正位 · UPRIGHT';
    this.dom.oracleOrientation.classList.toggle('reversed', rec.reversed);

    this.dom.oracleTitle.textContent = card.nameZh;
    this.dom.oracleSubtitle.textContent = card.nameEn;
    this.dom.oracleEffectName.textContent = card.effectName;

    this.dom.oracleKeywords.innerHTML = detail.keywords
      .map((kw) => `<span class="keyword-pill">${kw}</span>`)
      .join('');

    this.dom.oracleQuote.textContent = detail.oracle;
    this.dom.oracleInsight.textContent = detail.insight;
    this.dom.oracleGuidance.textContent = detail.guidance;

    const isThree = this.spreadMode === 'three';
    if (isThree) {
      this.dom.oracleTabs.classList.remove('hidden');
      this.dom.oracleTabs.innerHTML = this.scene.tarotSystem.drawnEntries
        .map((entry) => {
          const pos = SPREAD_POSITIONS[entry.slotIndex];
          const isAct = entry.slotIndex === rec.slotIndex;
          const label = entry.revealed ? `${pos.zh}·${entry.card.nameZh}` : `${pos.zh}·待揭`;
          return `<button class="oracle-tab ${isAct ? 'active' : ''}" data-slot="${entry.slotIndex}">${label}</button>`;
        })
        .join('');

      this.dom.oracleTabs.querySelectorAll('.oracle-tab').forEach((btn) => {
        btn.addEventListener('click', () => {
          const slot = Number(btn.dataset.slot);
          const target = this.scene.tarotSystem.drawnEntries[slot];
          if (!target) return;
          if (!target.revealed) {
            this.scene.tarotSystem.revealDrawnSlot(slot);
          } else {
            this.scene.tarotSystem.focusRevealedSlot(slot);
          }
        });
      });

      if (this.scene.tarotSystem.allRevealed()) {
        this.dom.oracleSynthesisBox.classList.remove('hidden');
        this.dom.oracleSynthesisText.textContent = buildSpreadSynthesis(
          this.scene.tarotSystem.drawnEntries
        );
      } else {
        this.dom.oracleSynthesisBox.classList.add('hidden');
      }
    } else {
      this.dom.oracleTabs.classList.add('hidden');
      this.dom.oracleSynthesisBox.classList.add('hidden');
    }

    this._updateDrawerVisibility();
    if (this.dom.oracleBody) {
      this.dom.oracleBody.scrollTop = 0;
    }
  }

  _updateDrawerVisibility() {
    const hasRevealed = this.scene.tarotSystem.drawnEntries.some((d) => d.revealed);
    const showDrawer = hasRevealed && !this.drawerCollapsed;
    this.dom.oracleDrawer.classList.toggle('hidden', !showDrawer);
    this.dom.btnReopenOracle.classList.toggle('hidden', !(hasRevealed && this.drawerCollapsed));
    this.scene.setDrawerOpen(showDrawer);
  }

  _syncWishBarVisibility() {
    const showDefault = this.phase === 'DORMANT' && !this.wishText;
    const show = showDefault || this.wishBarPinned;
    this.dom.wishBar.classList.toggle('hidden', !show);
  }

  _syncSpreadBar() {
    const show = this.spreadMode === 'three' && this.phase !== 'DORMANT';
    this.dom.spreadBar.classList.toggle('hidden', !show);
    if (!show) return;

    for (let i = 0; i < 3; i++) {
      const slotEl = this.dom.spreadSlots[i];
      const cardEl = this.dom.spreadSlotCards[i];
      const rec = this.scene.tarotSystem.drawnEntries[i];

      slotEl.classList.toggle('filled', Boolean(rec));
      slotEl.classList.toggle('active', rec && i === this.scene.tarotSystem.activeInspectSlot);

      if (!rec) {
        cardEl.textContent = i === this.scene.tarotSystem.drawnEntries.length ? '请抽取…' : '待抽取';
      } else if (!rec.revealed) {
        cardEl.textContent = '已就位 · 待揭';
      } else {
        cardEl.textContent = `${rec.card.nameZh}${rec.reversed ? '(逆)' : ''}`;
      }
    }
  }

  _syncUI() {
    this.dom.btnModeSingle.classList.toggle('active', this.spreadMode === 'single');
    this.dom.btnModeThree.classList.toggle('active', this.spreadMode === 'three');

    this.dom.btnQuickAwaken.classList.add('hidden');
    this.dom.btnDrawRandom.classList.add('hidden');
    this.dom.btnRevealCard.classList.add('hidden');
    this.dom.btnExportDock.classList.add('hidden');
    this.dom.btnResetDock.classList.add('hidden');

    if (this.phase === 'DORMANT') {
      this.dom.phasePillText.textContent = '迷雾蛰伏 · 画圈唤星';
      this.dom.ritualIcon.textContent = '🌀';
      this.dom.ritualText.textContent = '画圈驱散迷雾唤星，轻点或长按水晶球可触发涟漪与星爆';
      this.dom.ritualProgress.classList.toggle('hidden', this.mistProgress <= 0.01);
      this.dom.ritualProgress.textContent = `${Math.round(this.mistProgress * 100)}%`;
      this.dom.btnQuickAwaken.classList.remove('hidden');
    } else if (this.phase === 'SELECTING') {
      const drawn = this.scene.tarotSystem.drawnEntries.length;
      const total = this.scene.tarotSystem.getRequiredDraws();
      const slotName = this.spreadMode === 'three' ? SPREAD_POSITIONS[drawn]?.zh || '' : '';
      this.dom.phasePillText.textContent =
        this.spreadMode === 'three'
          ? `星环选牌 · 第 ${drawn + 1}/${total} 张（${slotName}）`
          : '星象已现 · 隔空选牌';
      this.dom.ritualIcon.textContent = '🤏';
      this.dom.ritualText.textContent =
        this.spreadMode === 'three'
          ? `拨动星环感应元素灵光，捏合或点击抽取「${slotName}」之牌（${drawn}/${total}）`
          : '左右移动拨动星环，捏合手指或点击抽取你的命运之牌';
      this.dom.ritualProgress.classList.add('hidden');
      this.dom.btnDrawRandom.classList.remove('hidden');
      this.dom.btnResetDock.classList.remove('hidden');
    } else if (this.phase === 'DRAWN') {
      this.dom.phasePillText.textContent = '牌面就位 · 静候翻转';
      this.dom.ritualIcon.textContent = '🖐️';
      this.dom.ritualText.textContent =
        this.spreadMode === 'three'
          ? '三张宿命之牌已就位！张开手掌或轻点牌面，依次翻转揭晓专属异象'
          : '张开手掌或轻点悬浮牌面，翻转揭晓宿命神谕与全息异象';
      this.dom.ritualProgress.classList.add('hidden');
      this.dom.btnRevealCard.textContent =
        this.spreadMode === 'three' ? '✨ 揭晓第一张牌（过去）' : '✨ 翻转揭晓神谕';
      this.dom.btnRevealCard.classList.remove('hidden');
      this.dom.btnResetDock.classList.remove('hidden');
    } else if (this.phase === 'REVEALED') {
      const allDone = this.scene.tarotSystem.allRevealed();
      if (!allDone) {
        const nextSlot = this.scene.tarotSystem.drawnEntries.find((d) => !d.revealed);
        const posLabel = nextSlot ? SPREAD_POSITIONS[nextSlot.slotIndex].zh : '';
        this.dom.phasePillText.textContent = `异象绽放 · 待揭「${posLabel}」`;
        this.dom.ritualIcon.textContent = '✨';
        this.dom.ritualText.textContent = `继续张开手掌或轻点下一张牌，揭晓「${posLabel}」的启示`;
        this.dom.btnRevealCard.textContent = `✨ 揭晓下一张（${posLabel}）`;
        this.dom.btnRevealCard.classList.remove('hidden');
      } else {
        this.dom.phasePillText.textContent =
          this.spreadMode === 'three' ? '三牌圣三角 · 神谕已全数揭晓' : '神谕已降 · 星象回应';
        this.dom.ritualIcon.textContent = '✦';
        this.dom.ritualText.textContent =
          this.spreadMode === 'three'
            ? '移动鼠标倾斜赏鉴全息烫金，拖拽星空绘制星轨，或保存神谕星签'
            : '移动鼠标倾斜赏鉴 3D 全息烫金，滚轮缩放细节，或拖拽星空绘制星轨';
        this.dom.btnExportDock.classList.remove('hidden');
      }
      this.dom.ritualProgress.classList.add('hidden');
      this.dom.btnResetDock.classList.remove('hidden');
    }

    this._syncWishBarVisibility();
    this._syncSpreadBar();
    this._updateDrawerVisibility();
  }

  setSpreadMode(mode) {
    if (this.spreadMode === mode) return;
    this.spreadMode = mode;
    this.scene.tarotSystem.setSpreadMode(mode);
    this.scene.setZoomFactor(1.0);
    this.showToast(mode === 'three' ? '已切换：三张「过去·现在·未来」圣三角牌阵' : '已切换：单张「今日神谕」模式');

    if (this.phase !== 'DORMANT') {
      this.scene.cardEffects.clearActiveEffect();
      this.phase = 'SELECTING';
      this.scene.setPhase('SELECTING');
      this.scene.tarotSystem.summonRing();
      this.audio.playAwaken();
    }
    this._syncUI();
  }

  setTheme(themeId) {
    const theme = THEMES[themeId];
    if (!theme) return;
    this.themeId = themeId;
    this.scene.applyTheme(themeId);
    this.handTracker.setAccentColors(theme.accentHex, theme.secondaryHex);

    this.dom.themeChips.forEach((c) => {
      c.classList.toggle('active', c.dataset.theme === themeId);
    });
    this.showToast(`视觉风格切换：${theme.name}`);
  }

  cycleNextTheme() {
    const idx = THEME_ORDER.indexOf(this.themeId);
    const next = THEME_ORDER[(idx + 1) % THEME_ORDER.length];
    this.setTheme(next);
  }

  resetRitual() {
    this.autoAwakening = false;
    this.mistProgress = 0;
    this.phase = 'DORMANT';
    this.drawerCollapsed = false;
    this.wishText = '';
    this.wishBarPinned = false;
    this.dom.wishInput.value = '';
    this.dom.wishBadge.classList.add('hidden');
    this.scene.setZoomFactor(1.0);
    this.scene.setPhase('DORMANT');
    this.scene.crystalBall.setTargetClearance(0);
    this.scene.crystalBall.triggerPulse(0.6);
    this.scene.tarotSystem.hideAll();
    this.scene.cardEffects.clearActiveEffect();
    this.dom.canvas.style.cursor = 'grab';
    this._syncUI();
    this.showToast('迷雾重聚，可重新注入心愿或画圈唤醒星象');
  }

  toggleZenMode(force) {
    const active = typeof force === 'boolean' ? force : !document.body.classList.contains('zen-mode');
    document.body.classList.toggle('zen-mode', active);
    this.dom.btnZenExit.classList.toggle('hidden', !active);
  }

  showToast(message) {
    this.dom.toast.textContent = message;
    this.dom.toast.classList.remove('hidden');
    if (this._toastTimer) clearTimeout(this._toastTimer);
    this._toastTimer = window.setTimeout(() => {
      this.dom.toast.classList.add('hidden');
    }, 2800);
  }

  // Webcam 2-Hand tracking handlers
  _handleCameraStatus(state, msg) {
    if (state === 'loading') {
      this.dom.btnCameraText.textContent = '唤起手势中…';
      this.showToast(msg);
    } else if (state === 'active') {
      this.dom.btnCamera.classList.add('active');
      this.dom.btnCameraText.textContent = '双手追踪中';
      this.dom.handHud.classList.remove('hidden');
      this.showToast('双手手势已就绪：画圈散雾 · 捏合抽牌 · 张掌翻牌 · 双手缩放 · 食指绘星轨');
    } else if (state === 'error') {
      this.cameraEnabled = false;
      this.dom.btnCamera.classList.remove('active');
      this.dom.btnCameraText.textContent = '开启隔空手势';
      this.dom.handHud.classList.add('hidden');
      this.showToast(msg);
    } else {
      this.dom.btnCamera.classList.remove('active');
      this.dom.btnCameraText.textContent = '开启隔空手势';
      this.dom.handHud.classList.add('hidden');
    }
  }

  _handleHandLost() {
    this.dom.handGestureLabel.textContent = GESTURE_TEXT[HAND_GESTURES.NONE];
    this.scene.handTrail.setCursor(null, false);
    this.scene.crystalBall.setAttractWorldPoint(null, false);
    if (this.handPainting) {
      this.handPainting = false;
      this.scene.cosmic.endConstellationStroke();
    }
  }

  _handleHandFrame(frame) {
    const now = performance.now();
    this.dom.handGestureLabel.textContent =
      GESTURE_TEXT[frame.displayGesture] || GESTURE_TEXT[HAND_GESTURES.NEUTRAL];

    this.scene.setParallax(frame.ndcX * 0.75, frame.ndcY * 0.65);
    this.scene.tarotSystem.setPointerTilt(frame.ndcX, frame.ndcY);

    const worldPt = this.scene.ndcToInteractionWorld(frame.ndcX, frame.ndcY, 2.05);
    this.scene.handTrail.setCursor(worldPt, true, frame.gesture === HAND_GESTURES.PINCH);
    if (Math.hypot(frame.vx, frame.vy) > 0.25) {
      this.scene.handTrail.emit(worldPt, 2, 0.09, 0.4);
    }

    // 1. Two-Hand Zoom 🙌 (works across all phases!)
    if (frame.gesture === HAND_GESTURES.TWO_HAND_ZOOM) {
      const targetZoom = 0.72 + Math.max(0, Math.min(1, (frame.twoHandSpan - 0.16) / 0.56)) * 0.72;
      this.scene.setZoomFactor(targetZoom);
      return;
    }

    // 2. Two-Hand Prayer 🙏 -> Wish Meteor Infusion + Meteor Shower Resonance!
    if (
      frame.gesture === HAND_GESTURES.TWO_HAND_PRAY &&
      frame.holdTime > 0.35 &&
      now - this.lastPrayWishTs > 3600
    ) {
      this.lastPrayWishTs = now;
      const wish = this.dom.wishInput.value.trim() || this.wishText || '双手合十 · 祈愿星光回应';
      this.infuseWish(wish);
      this.scene.cosmic.triggerMeteorShower(18);
      return;
    }

    // 3. Peace Sign ✌️ -> Cycle Visual Themes!
    if (
      frame.gesture === HAND_GESTURES.PEACE &&
      frame.holdTime > 0.42 &&
      now - this.lastPeaceThemeTs > 1800
    ) {
      this.lastPeaceThemeTs = now;
      this.cycleNextTheme();
      return;
    }

    // 4. Index Finger Point ☝️ -> 3D Constellation Starlight Brush!
    if (frame.gesture === HAND_GESTURES.POINT) {
      this.handPainting = true;
      const brushPt = this.scene.ndcToInteractionWorld(frame.indexNdcX, frame.indexNdcY, 1.65);
      this.scene.cosmic.addConstellationPoint(brushPt);
      this.audio.playConstellationStar();
      return;
    } else if (this.handPainting) {
      this.handPainting = false;
      this.scene.cosmic.endConstellationStroke();
    }

    // Magnetic crystal attraction while palm hovers over orb
    const orbHit = this.scene.pickCrystalBallAtNdc(frame.ndcX, frame.ndcY);
    this.scene.crystalBall.setAttractWorldPoint(orbHit, Boolean(orbHit));

    if (this.phase === 'DORMANT') {
      if (frame.swirlDelta !== 0) {
        this._applySwirlMotion(frame.swirlDelta, frame.ndcX, frame.ndcY, 0.11);
      } else if (frame.gesture === HAND_GESTURES.FIST && frame.holdTime > 0.55) {
        this.scene.crystalBall.setChargeLevel(Math.min(1, (frame.holdTime - 0.55) * 1.4));
        if (frame.holdTime > 1.25 && now - this.lastResetGestureTs > 2200) {
          this.lastResetGestureTs = now;
          this._triggerStarburst();
        }
      } else {
        this.scene.crystalBall.setChargeLevel(0);
      }
    } else if (this.phase === 'SELECTING') {
      if (Math.abs(frame.vx) > 0.22) {
        this.scene.tarotSystem.spinOrbit(frame.vx * frame.dt * 1.45);
      }
      const frontIdx = this.scene.tarotSystem.getFrontmostOrbitCardIndex(this.scene.camera);
      this.scene.tarotSystem.setHoveredCard(frontIdx);

      if (
        frame.gesture === HAND_GESTURES.PINCH &&
        frame.holdTime > 0.24 &&
        now - this.lastPinchDrawTs > 1100
      ) {
        this.lastPinchDrawTs = now;
        if (frontIdx >= 0) {
          this.scene.tarotSystem.drawCard(frontIdx);
        }
      }
    } else if (this.phase === 'DRAWN' || (this.phase === 'REVEALED' && !this.scene.tarotSystem.allRevealed())) {
      if (
        frame.gesture === HAND_GESTURES.OPEN_PALM &&
        frame.holdTime > 0.34 &&
        now - this.lastFlipGestureTs > 1400
      ) {
        this.lastFlipGestureTs = now;
        this._triggerRevealNext();
      }
    } else if (this.phase === 'REVEALED' && this.scene.tarotSystem.allRevealed()) {
      // Quick horizontal Wave 👋 switches focused card in 3-card spread!
      if (
        frame.waveDir !== 0 &&
        this.spreadMode === 'three' &&
        now - this.lastWaveSwitchTs > 850
      ) {
        this.lastWaveSwitchTs = now;
        this.scene.tarotSystem.cycleRevealedSlot(frame.waveDir);
        this.showToast('👋 隔空切换聚焦牌面');
      } else if (
        frame.gesture === HAND_GESTURES.FIST &&
        frame.holdTime > 0.95 &&
        now - this.lastResetGestureTs > 2200
      ) {
        this.lastResetGestureTs = now;
        this.resetRitual();
      }
    }
  }

  _startLoop() {
    const tick = () => {
      // Long-press charge animation on the crystal orb for Starburst release
      if (this.pointerOnOrb && this.pointerDown) {
        const heldSec = (performance.now() - this.orbPressStartTs) / 1000;
        if (heldSec > 0.22) {
          this.orbChargeProgress = Math.min(1, (heldSec - 0.22) / 0.85);
          this.scene.crystalBall.setChargeLevel(this.orbChargeProgress);
        }
      }

      if (this.autoAwakening && this.phase === 'DORMANT') {
        const t = performance.now() * 0.0045;
        const nx = Math.cos(t) * 0.36;
        const ny = Math.sin(t) * 0.34 + 0.04;
        this._applySwirlMotion(0.11, nx, ny, 0.088);
      }

      this.scene.render();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__magicApp = new MagicCrystalApp();
});
