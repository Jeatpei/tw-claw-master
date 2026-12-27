// Real 2D rigid-body + pendulum-swing claw physics engine for Taiwan Claw Machine Master
// Logical canvas size: 480 x 540

export const WORLD = {
  W: 480,
  H: 540,
  LEFT_WALL: 26,
  RIGHT_WALL: 454,
  FLOOR_Y: 492,
  CHUTE_FLOOR_Y: 516,
  CHUTE_RIGHT_X: 148,
  BARRIER_X: 148,
  BARRIER_TOP_Y: 382,
  BARRIER_HALF_W: 6,
  RAIL_Y: 58,
  GANTRY_MIN_X: 82,
  GANTRY_MAX_X: 416,
  REST_CABLE_LEN: 52,
  MAX_CABLE_LEN: 386,
  GRAVITY: 980,
  PLAY_TIME_SEC: 25
};

export class ClawEngine {
  constructor(machine, callbacks = {}) {
    this.machine = machine;
    this.cb = callbacks;
    this.prizes = [];
    this.particles = [];
    this.floatingTexts = [];
    this.nextUid = 1;

    // Gantry & pendulum claw state
    this.gantryX = 270;
    this.gantryVx = 0;
    this.prevGantryVx = 0;
    this.cableLen = WORLD.REST_CABLE_LEN;
    this.swingAngle = 0;
    this.swingVel = 0;
    this.clawOpen = 0.85; // 1 = wide open, 0.14 = closed
    this.clawX = this.gantryX;
    this.clawY = WORLD.RAIL_Y + this.cableLen;

    // Gameplay phase: IDLE | READY | DESCENDING | CLOSING | ASCENDING | RETURNING | DROPPING
    this.phase = 'IDLE';
    this.phaseTimer = 0;
    this.playTimer = WORLD.PLAY_TIME_SEC;
    this.moveDir = 0; // -1 left, 0 stop, 1 right
    this.usedDoubleTap = false;
    this.swingAtDrop = 0;

    // Grab & slip tracking
    this.grabbed = null;
    this.grabOffsetX = 0;
    this.grabOffsetY = 26;
    this.gripStrength = 0;
    this.willSlip = false;
    this.slipTargetCableLen = 0;
    this.isGuaranteeActive = false;
    this.sandboxMode = false;
    this.roundWonCount = 0;

    // Decorative cabinet topper (user-selected lucky mascot)
    this.topperPrizeId = null;

    this.populateMachine(machine);
  }

  setMachine(machine) {
    this.machine = machine;
    this.cancelActiveRound();
    this.populateMachine(machine);
  }

  cancelActiveRound() {
    this.phase = 'IDLE';
    this.grabbed = null;
    this.moveDir = 0;
    this.gantryVx = 0;
    this.cableLen = WORLD.REST_CABLE_LEN;
    this.swingAngle = 0;
    this.swingVel = 0;
    this.clawOpen = 0.85;
    this.gantryX = 270;
    this.updateClawTip();
  }

  populateMachine(machine, mode = 'standard') {
    this.prizes = [];
    const pool = machine.prizes;
    // Build a realistic two-tier Taiwanese arcade mound with a tempting "槍位" near the barrier!
    const spots = [
      // Bottom row (5 prizes from barrier to right wall)
      { x: 184, y: 462 },
      { x: 242, y: 462 },
      { x: 300, y: 462 },
      { x: 358, y: 462 },
      { x: 416, y: 462 },
      // Second layer (4 prizes nestled between)
      { x: 212, y: 410 },
      { x: 272, y: 412 },
      { x: 332, y: 412 },
      { x: 392, y: 412 },
      // Top inviting "槍位" & crown prize!
      { x: mode === 'gunspot' ? 174 : 244, y: mode === 'gunspot' ? 356 : 362 },
      { x: 306, y: 364 }
    ];

    spots.forEach((pt, idx) => {
      const template = pool[idx % pool.length];
      this.prizes.push({
        uid: this.nextUid++,
        ...template,
        x: pt.x + (Math.random() * 8 - 4),
        y: pt.y,
        vx: 0,
        vy: 0,
        angle: (Math.random() - 0.5) * 0.25,
        angVel: 0,
        won: false,
        inChute: false,
        shinePhase: Math.random() * Math.PI * 2
      });
    });

    // Settle pile gently for 45 virtual steps so it starts naturally stacked
    for (let i = 0; i < 45; i++) {
      this.stepPrizes(1 / 60);
    }
    for (const p of this.prizes) {
      p.vx *= 0.1;
      p.vy *= 0.1;
      p.angVel *= 0.1;
    }
  }

  startRound(isGuaranteeActive = false, sandboxMode = false) {
    if (this.phase !== 'IDLE') return false;
    this.isGuaranteeActive = isGuaranteeActive || sandboxMode;
    this.sandboxMode = sandboxMode;
    this.phase = 'READY';
    this.playTimer = WORLD.PLAY_TIME_SEC;
    this.usedDoubleTap = false;
    this.swingAtDrop = 0;
    this.roundWonCount = 0;
    this.clawOpen = 0.95;
    this.grabbed = null;
    // Start slightly right of chute so player moves smoothly
    if (this.gantryX < 156) this.gantryX = 180;
    return true;
  }

  setMoveDir(dir) {
    this.moveDir = dir;
  }

  triggerAction() {
    if (this.phase === 'READY') {
      this.beginDrop();
      return 'DROP';
    }
    if (this.phase === 'DESCENDING' && this.cableLen > 92) {
      // 二段收爪 (頓點)
      this.usedDoubleTap = true;
      this.phase = 'CLOSING';
      this.phaseTimer = 0;
      this.spawnFloatText(this.clawX, this.clawY - 12, '⚡ 二段頓點收爪！', '#38bdf8');
      this.cb.onDoubleTap?.();
      return 'DOUBLE_TAP';
    }
    return 'NONE';
  }

  beginDrop() {
    this.phase = 'DESCENDING';
    this.phaseTimer = 0;
    this.moveDir = 0;
    this.swingAtDrop = Math.abs(this.swingAngle);
    this.clawOpen = 1.0;
    if (this.swingAtDrop > 0.22) {
      const deg = Math.round((this.swingAtDrop * 180) / Math.PI);
      this.spawnFloatText(this.clawX, this.clawY + 10, `🔥 甩爪 ${deg}°！`, '#ff9626');
      this.cb.onWhoosh?.();
    }
    this.cb.onDrop?.();
  }

  getSwingDegrees() {
    return Math.round((Math.abs(this.swingAngle) * 180) / Math.PI);
  }

  updateClawTip() {
    const rawX = this.gantryX + Math.sin(this.swingAngle) * this.cableLen;
    const rawY = WORLD.RAIL_Y + Math.cos(this.swingAngle) * this.cableLen;
    this.clawX = Math.max(WORLD.LEFT_WALL + 26, Math.min(WORLD.RIGHT_WALL - 26, rawX));
    this.clawY = Math.min(WORLD.FLOOR_Y - 30, rawY);
  }

  spawnFloatText(x, y, text, color = '#fde047') {
    this.floatingTexts.push({ x, y, text, color, life: 1.35, maxLife: 1.35 });
  }

  spawnSparkles(x, y, color = '#fde047', count = 14) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 190;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 60,
        size: 3 + Math.random() * 4,
        color,
        life: 0.7 + Math.random() * 0.45,
        maxLife: 1.15
      });
    }
  }

  evaluateGrab() {
    const pocketX = this.clawX;
    const pocketY = this.clawY + 26;
    let best = null;
    let bestDist = Infinity;

    for (const p of this.prizes) {
      if (p.won || p.inChute) continue;
      const dx = p.x - pocketX;
      const dy = p.y - pocketY;
      const dist = Math.hypot(dx, dy);
      if (dist < p.r + 36 && dist < bestDist) {
        best = p;
        bestDist = dist;
      }
    }

    if (!best) {
      this.grabbed = null;
      this.spawnFloatText(pocketX, pocketY - 12, '差一點點！', '#cbd5e1');
      return;
    }

    const dx = Math.abs(best.x - pocketX);
    const align = Math.max(0, 1 - dx / (best.r + 22));
    const swingBonus = this.swingAtDrop > 0.2 ? 0.14 : 0;
    const doubleTapBonus = this.usedDoubleTap ? 0.2 : 0;
    const randFactor = (Math.random() - 0.35) * 0.12;

    const rawGrip = this.isGuaranteeActive
      ? 1.0
      : this.machine.baseGrip + align * 0.42 + swingBonus + doubleTapBonus - best.weight * 0.26 + randFactor;

    this.gripStrength = Math.max(0.15, Math.min(1.0, rawGrip));

    if (this.isGuaranteeActive) {
      this.grabbed = best;
      this.grabOffsetX = Math.max(-10, Math.min(10, (best.x - pocketX) * 0.35));
      this.grabOffsetY = 24;
      this.willSlip = false;
      this.spawnSparkles(best.x, best.y, '#fbbf24', 18);
      this.spawnFloatText(best.x, best.y - 30, '🌟 保夾強力鎖爪！', '#fde047');
      return;
    }

    if (this.gripStrength >= 0.74) {
      // Solid grab all the way to the chute!
      this.grabbed = best;
      this.grabOffsetX = Math.max(-12, Math.min(12, (best.x - pocketX) * 0.4));
      this.grabOffsetY = 25;
      this.willSlip = false;
      this.spawnSparkles(best.x, best.y, '#46f0d2', 12);
      this.spawnFloatText(best.x, best.y - 26, '💪 咬死啦！穩住！', '#46f0d2');
    } else if (this.gripStrength >= 0.43) {
      // Lift and slip partway up — with swing momentum this can flick right into the chute!
      this.grabbed = best;
      this.grabOffsetX = Math.max(-14, Math.min(14, (best.x - pocketX) * 0.55));
      this.grabOffsetY = 27;
      this.willSlip = true;
      // Higher grip = climbs higher before slipping (closer to top / return trip)
      const ratio = (this.gripStrength - 0.43) / 0.31; // 0..1
      this.slipTargetCableLen = Math.max(WORLD.REST_CABLE_LEN + 26, this.cableLen - (125 + ratio * 180));
      this.spawnFloatText(best.x, best.y - 26, '🙌 夾起來了！看會不會甩進去！', '#facc15');
    } else {
      // Nudge / hook / roll toward the chute (槍位操作!)
      this.grabbed = null;
      const pullLeft = this.swingAngle < -0.08 ? -160 : -95;
      best.vx += pullLeft - (best.x - pocketX) * 1.4;
      best.vy -= 145;
      best.angVel -= 3.8;
      this.spawnFloatText(best.x, best.y - 26, '🔄 摸摸爪推向槍位！', '#f472b6');
      this.cb.onSlip?.();
    }
  }

  releaseGrabbed(isSlip = false) {
    if (!this.grabbed) return;
    const p = this.grabbed;
    // Inherit gantry + pendulum tangential velocity so 甩爪 really flings prizes!
    const tanVx = Math.cos(this.swingAngle) * this.swingVel * Math.min(this.cableLen, 220);
    const swingThrow = isSlip && this.swingAtDrop > 0.2 ? -135 : 0;
    p.vx = this.gantryVx * 0.85 + tanVx * 0.65 + swingThrow;
    p.vy = isSlip ? -35 : 20;
    p.angVel = (Math.random() - 0.5) * 4 + (p.vx < -40 ? -3.5 : 0);
    this.grabbed = null;
    if (isSlip) {
      this.clawOpen = 0.62;
      this.spawnFloatText(p.x, p.y - 24, '😱 滑掉啦！滾進洞！', '#fb7185');
      this.cb.onSlip?.();
    }
  }

  step(dt) {
    const clampedDt = Math.min(0.033, Math.max(0.001, dt));

    // 1. Update gantry & pendulum mechanics
    this.prevGantryVx = this.gantryVx;
    const maxSpeed = 235;
    const accel = 1650;

    if (this.phase === 'READY') {
      this.playTimer = Math.max(0, this.playTimer - clampedDt);
      if (this.moveDir !== 0) {
        this.gantryVx += this.moveDir * accel * clampedDt;
        this.gantryVx = Math.max(-maxSpeed, Math.min(maxSpeed, this.gantryVx));
      } else {
        // Quick braking creates crisp pendulum whip!
        const brake = 2100 * clampedDt;
        if (Math.abs(this.gantryVx) <= brake) this.gantryVx = 0;
        else this.gantryVx -= Math.sign(this.gantryVx) * brake;
      }

      this.gantryX += this.gantryVx * clampedDt;
      if (this.gantryX < WORLD.GANTRY_MIN_X) {
        this.gantryX = WORLD.GANTRY_MIN_X;
        this.gantryVx = 0;
      } else if (this.gantryX > WORLD.GANTRY_MAX_X) {
        this.gantryX = WORLD.GANTRY_MAX_X;
        this.gantryVx = 0;
      }

      if (this.playTimer <= 0) {
        this.beginDrop();
      }
    } else if (this.phase === 'RETURNING') {
      const targetX = 86;
      const dx = targetX - this.gantryX;
      if (Math.abs(dx) < 3) {
        this.gantryX = targetX;
        this.gantryVx = 0;
        this.phase = 'DROPPING';
        this.phaseTimer = 0;
      } else {
        const desiredVx = Math.sign(dx) * Math.min(185, Math.abs(dx) * 6);
        this.gantryVx += (desiredVx - this.gantryVx) * Math.min(1, clampedDt * 12);
        this.gantryX += this.gantryVx * clampedDt;
      }
    } else {
      // Smoothly damp gantryX velocity in other phases
      this.gantryVx *= Math.max(0, 1 - clampedDt * 10);
      this.gantryX = Math.max(WORLD.GANTRY_MIN_X, Math.min(WORLD.GANTRY_MAX_X, this.gantryX + this.gantryVx * clampedDt));
    }

    // Real damped pendulum equation driven by gantry horizontal acceleration!
    const gantryAccel = (this.gantryVx - this.prevGantryVx) / clampedDt;
    const effLen = Math.max(82, Math.min(220, this.cableLen + 44));
    const restore = -(WORLD.GRAVITY * 0.92 / effLen) * Math.sin(this.swingAngle);
    const drive = -(gantryAccel / 92);
    const damping = this.phase === 'READY' ? 0.52 : 1.45;
    const angAcc = restore + drive - damping * this.swingVel;
    this.swingVel += angAcc * clampedDt;
    this.swingAngle += this.swingVel * clampedDt;
    if (this.swingAngle > 0.62) {
      this.swingAngle = 0.62;
      this.swingVel *= -0.35;
    } else if (this.swingAngle < -0.62) {
      this.swingAngle = -0.62;
      this.swingVel *= -0.35;
    }

    // 2. Phase state machine
    if (this.phase === 'DESCENDING') {
      this.cableLen += 275 * clampedDt;
      this.updateClawTip();

      // Check contact with floor, barrier top, or any prize
      let hit = this.cableLen >= WORLD.MAX_CABLE_LEN || this.clawY >= WORLD.FLOOR_Y - 38;
      if (!hit && Math.abs(this.clawX - WORLD.BARRIER_X) < 18 && this.clawY + 26 >= WORLD.BARRIER_TOP_Y) {
        hit = true;
      }
      if (!hit) {
        for (const p of this.prizes) {
          if (p.won || p.inChute) continue;
          const d = Math.hypot(p.x - this.clawX, p.y - (this.clawY + 20));
          if (d < p.r + 12) {
            hit = true;
            break;
          }
        }
      }
      if (hit) {
        this.phase = 'CLOSING';
        this.phaseTimer = 0;
      }
    } else if (this.phase === 'CLOSING') {
      this.phaseTimer += clampedDt;
      const t = Math.min(1, this.phaseTimer / 0.28);
      this.clawOpen = 1.0 - t * 0.84;
      if (this.phaseTimer >= 0.28) {
        this.cb.onGrab?.();
        this.evaluateGrab();
        this.phase = 'ASCENDING';
        this.phaseTimer = 0;
      }
    } else if (this.phase === 'ASCENDING') {
      const liftSpeed = this.grabbed ? 195 : 255;
      this.cableLen = Math.max(WORLD.REST_CABLE_LEN, this.cableLen - liftSpeed * clampedDt);
      this.updateClawTip();

      // Check slip condition partway up
      if (this.grabbed && this.willSlip && this.cableLen <= this.slipTargetCableLen) {
        this.willSlip = false;
        // If player swung hard leftward near the chute, give an extra nudge when slipping!
        if (this.swingAtDrop > 0.18 && this.clawX < 250) {
          this.swingVel -= 1.8;
        }
        this.releaseGrabbed(true);
      }

      if (this.cableLen <= WORLD.REST_CABLE_LEN + 0.5) {
        this.cableLen = WORLD.REST_CABLE_LEN;
        this.phase = 'RETURNING';
        this.phaseTimer = 0;
      }
    } else if (this.phase === 'DROPPING') {
      this.phaseTimer += clampedDt;
      const t = Math.min(1, this.phaseTimer / 0.24);
      this.clawOpen = 0.16 + t * 0.78;
      if (this.phaseTimer >= 0.12 && this.grabbed) {
        this.releaseGrabbed(false);
      }
      if (this.phaseTimer >= 0.65) {
        // Wait briefly for any falling prize to finish tumbling into the chute
        const anyFast = this.prizes.some((p) => !p.won && (Math.hypot(p.vx, p.vy) > 45 || p.inChute));
        if (!anyFast || this.phaseTimer >= 2.2) {
          this.phase = 'IDLE';
          this.phaseTimer = 0;
          this.cb.onRoundEnd?.({ wonCount: this.roundWonCount });
        }
      }
    }

    this.updateClawTip();

    // Keep grabbed prize locked smoothly inside claw prongs
    if (this.grabbed) {
      const targetX = this.clawX + this.grabOffsetX;
      const targetY = this.clawY + this.grabOffsetY;
      this.grabbed.x += (targetX - this.grabbed.x) * Math.min(1, clampedDt * 24);
      this.grabbed.y += (targetY - this.grabbed.y) * Math.min(1, clampedDt * 24);
      this.grabbed.vx = 0;
      this.grabbed.vy = 0;
      this.grabbed.angle += (this.swingAngle * 0.8 - this.grabbed.angle) * Math.min(1, clampedDt * 12);
      this.grabbed.angVel = 0;
    }

    // 3. Step prizes (6 substeps for crisp zero-tunneling collisions!)
    this.stepPrizes(clampedDt);

    // 4. Particles & floating texts
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.vy += 380 * clampedDt;
      pt.x += pt.vx * clampedDt;
      pt.y += pt.vy * clampedDt;
      pt.life -= clampedDt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y -= 32 * clampedDt;
      ft.life -= clampedDt;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }
  }

  stepPrizes(dt) {
    const SUBSTEPS = 6;
    const sdt = dt / SUBSTEPS;

    for (let s = 0; s < SUBSTEPS; s++) {
      for (const p of this.prizes) {
        if (p.won || p === this.grabbed) continue;
        p.vy += WORLD.GRAVITY * sdt;
        p.x += p.vx * sdt;
        p.y += p.vy * sdt;
        p.angle += p.angVel * sdt;
        p.angVel *= Math.pow(0.92, sdt * 60);

        // Air damping
        p.vx *= Math.pow(0.994, sdt * 60);

        // Cabinet left & right glass walls
        if (p.x - p.r < WORLD.LEFT_WALL) {
          p.x = WORLD.LEFT_WALL + p.r;
          p.vx = Math.abs(p.vx) * 0.35;
        }
        if (p.x + p.r > WORLD.RIGHT_WALL) {
          p.x = WORLD.RIGHT_WALL - p.r;
          p.vx = -Math.abs(p.vx) * 0.35;
        }

        // Acrylic Chute Barrier (x = BARRIER_X, y >= BARRIER_TOP_Y)
        const bx = WORLD.BARRIER_X;
        const bTop = WORLD.BARRIER_TOP_Y;
        const bHalf = WORLD.BARRIER_HALF_W;

        if (p.y > bTop) {
          // Side collision against vertical acrylic wall
          if (p.x > bx && p.x - p.r < bx + bHalf) {
            p.x = bx + bHalf + p.r;
            if (p.vx < -60) this.cb.onBump?.(Math.min(1, Math.abs(p.vx) / 300));
            p.vx = Math.abs(p.vx) * 0.32;
          } else if (p.x <= bx && p.x + p.r > bx - bHalf) {
            p.x = bx - bHalf - p.r;
            p.vx = -Math.abs(p.vx) * 0.25;
          }
        } else {
          // Rounded top cap of the acrylic barrier (smoothly rolls prizes over into the chute!)
          const dx = p.x - bx;
          const dy = p.y - bTop;
          const dist = Math.hypot(dx, dy);
          const minDist = p.r + bHalf;
          if (dist < minDist && dist > 0.0001) {
            const nx = dx / dist;
            const ny = dy / dist;
            p.x += nx * (minDist - dist);
            p.y += ny * (minDist - dist);
            const vn = p.vx * nx + p.vy * ny;
            if (vn < 0) {
              p.vx -= 1.25 * vn * nx;
              p.vy -= 1.25 * vn * ny;
              // Gently roll off top cap so prizes never balance eternally on the knife edge
              if (Math.abs(nx) < 0.25) {
                p.vx += (p.x <= bx + 4 ? -32 : 24) * sdt * 60;
              }
            }
          }
        }

        // Floor or Chute check
        if (p.x < WORLD.CHUTE_RIGHT_X - 4 && p.y > bTop + 14) {
          p.inChute = true;
        }

        if (!p.inChute && p.x >= WORLD.CHUTE_RIGHT_X - 4) {
          if (p.y + p.r > WORLD.FLOOR_Y) {
            p.y = WORLD.FLOOR_Y - p.r;
            if (p.vy > 110) this.cb.onBump?.(Math.min(1, p.vy / 420));
            p.vy = -p.vy * (p.shape === 'round' ? 0.24 : 0.14);
            p.vx *= 0.84;
            p.angVel += p.vx * 0.002;
          }
        } else if (p.inChute) {
          if (p.y > WORLD.CHUTE_FLOOR_Y - 38) {
            // WON! Infrared chute sensor triggered!
            p.won = true;
            this.roundWonCount += 1;
            const winBonus = this.roundWonCount > 1 ? 'double' : this.swingAtDrop > 0.22 ? 'swing' : this.isGuaranteeActive ? 'guarantee' : 'normal';
            this.spawnSparkles(86, 440, '#fde047', 26);
            this.spawnSparkles(86, 440, '#ff4f8b', 18);
            const label =
              winBonus === 'double'
                ? '🎊 雙殺！一夾出兩隻！'
                : winBonus === 'swing'
                  ? '🔥 甩爪神技出洞！'
                  : winBonus === 'guarantee'
                    ? '🌟 保夾必中出洞！'
                    : '🎉 出洞啦！';
            this.spawnFloatText(104, 370, label, '#fde047');
            this.cb.onPrizeWon?.(p, winBonus);
          }
        }
      }

      // Prize-to-prize separation & momentum transfer
      for (let i = 0; i < this.prizes.length; i++) {
        const a = this.prizes[i];
        if (a.won || a === this.grabbed) continue;
        for (let j = i + 1; j < this.prizes.length; j++) {
          const b = this.prizes[j];
          if (b.won || b === this.grabbed) continue;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy);
          const minDist = a.r + b.r - 2;
          if (dist < minDist && dist > 0.0001) {
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = minDist - dist;
            const totalW = a.weight + b.weight;
            const aShare = b.weight / totalW;
            const bShare = a.weight / totalW;
            a.x -= nx * overlap * aShare;
            a.y -= ny * overlap * aShare;
            b.x += nx * overlap * bShare;
            b.y += ny * overlap * bShare;

            const rvx = b.vx - a.vx;
            const rvy = b.vy - a.vy;
            const vn = rvx * nx + rvy * ny;
            if (vn < 0) {
              const e = 0.18;
              const jImp = (-(1 + e) * vn) / (1 / a.weight + 1 / b.weight);
              a.vx -= (jImp / a.weight) * nx;
              a.vy -= (jImp / a.weight) * ny;
              b.vx += (jImp / b.weight) * nx;
              b.vy += (jImp / b.weight) * ny;
              // Tangential friction
              const tx = -ny;
              const ty = nx;
              const vt = rvx * tx + rvy * ty;
              const fImp = vt * 0.08;
              a.vx += fImp * tx;
              a.vy += fImp * ty;
              b.vx -= fImp * tx;
              b.vy -= fImp * ty;
            }
          }
        }
      }
    }

    // Prune won prizes from playfield
    if (this.prizes.some((p) => p.won)) {
      this.prizes = this.prizes.filter((p) => !p.won);
    }
  }
}
