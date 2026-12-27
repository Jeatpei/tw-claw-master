import { WORLD } from './physics.js';
import { PRIZE_BY_ID } from './data.js';

export class ClawRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.time = 0;
  }

  render(engine, dt, state) {
    this.time += dt;
    const ctx = this.ctx;
    const W = WORLD.W;
    const H = WORLD.H;
    const machine = engine.machine;

    ctx.save();
    ctx.clearRect(0, 0, W, H);

    // 1. Cabinet backwall interior gradient + warm arcade depth
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, machine.cabinetBg[0]);
    bgGrad.addColorStop(1, machine.cabinetBg[1]);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle interior arcade grid & warm spotlights
    this.drawInteriorBackdrop(ctx, machine, state);

    // 2. Top rail & gantry beam
    this.drawTopRail(ctx, machine);

    // 3. Laser alignment drop-guide when player is aiming
    if (engine.phase === 'READY') {
      this.drawAimGuide(ctx, engine, machine);
    }

    // 4. Chute interior pocket (left side)
    this.drawChuteBack(ctx, machine);

    // 5. Playfield floor carpet + "槍位" subtle highlight strip
    this.drawFloorDeck(ctx, machine);

    // 6. Prizes (draw non-grabbed first, then claw back prong, then grabbed prize, then claw front prongs)
    for (const p of engine.prizes) {
      if (p === engine.grabbed) continue;
      this.drawPrize(ctx, p);
    }

    // 7. Cable + Mechanical 3-prong claw (with grabbed prize layered nicely inside!)
    this.drawClawAssembly(ctx, engine, machine, state);

    // 8. Front Acrylic Barrier (`擋板`) & Chute Glass Lip
    this.drawBarrierAndChuteFront(ctx, machine);

    // 9. Particles & floating combo texts
    this.drawParticles(ctx, engine);
    this.drawFloatingTexts(ctx, engine);

    // 10. Cabinet Neon Frame, Chase LEDs, Top Marquee Sign & Specular Glass Reflection
    this.drawCabinetFrame(ctx, machine, engine, state);

    ctx.restore();
  }

  drawInteriorBackdrop(ctx, machine, state) {
    const W = WORLD.W;
    // Soft ceiling LED spotlight cones
    for (let i = 0; i < 3; i++) {
      const sx = 110 + i * 130;
      const g = ctx.createRadialGradient(sx, 50, 8, sx, 220, 175);
      g.addColorStop(0, state.guaranteeReady ? 'rgba(251, 191, 36, 0.22)' : 'rgba(255, 255, 255, 0.11)');
      g.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(24, 44, W - 48, 448);
    }

    // Backglass neon pattern (Taiwan arcade retro stripes & floating stars)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
    ctx.lineWidth = 1;
    for (let x = 56; x < W - 26; x += 36) {
      ctx.beginPath();
      ctx.moveTo(x, 48);
      ctx.lineTo(x, WORLD.FLOOR_Y);
      ctx.stroke();
    }
    for (let y = 92; y < WORLD.FLOOR_Y; y += 36) {
      ctx.beginPath();
      ctx.moveTo(26, y);
      ctx.lineTo(W - 26, y);
      ctx.stroke();
    }

    // Subtle glowing watermark poster on back wall
    ctx.save();
    ctx.globalAlpha = 0.14;
    ctx.fillStyle = machine.accent;
    ctx.font = '900 32px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(machine.shortName, 295, 210);
    ctx.font = '700 14px "Noto Sans TC", sans-serif';
    ctx.fillStyle = machine.accent2;
    ctx.fillText('TAIWAN NIGHT MARKET ARCADE', 295, 234);
    ctx.restore();
  }

  drawTopRail(ctx, machine) {
    // Chrome twin rail bars
    const railY = WORLD.RAIL_Y;
    const grad = ctx.createLinearGradient(0, railY - 8, 0, railY + 8);
    grad.addColorStop(0, '#e2e8f0');
    grad.addColorStop(0.5, '#64748b');
    grad.addColorStop(1, '#1e293b');
    ctx.fillStyle = grad;
    ctx.fillRect(26, railY - 5, WORLD.W - 52, 10);

    // Rail end brackets
    ctx.fillStyle = machine.accent;
    ctx.fillRect(26, railY - 9, 12, 18);
    ctx.fillRect(WORLD.W - 38, railY - 9, 12, 18);
  }

  drawAimGuide(ctx, engine, machine) {
    const startX = engine.clawX;
    const startY = engine.clawY + 26;
    const endX = startX + Math.sin(engine.swingAngle) * 280;
    const endY = Math.min(WORLD.FLOOR_Y, startY + Math.cos(engine.swingAngle) * 320);

    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.lineDashOffset = -this.time * 42;
    ctx.strokeStyle = engine.isGuaranteeActive
      ? 'rgba(251, 191, 36, 0.72)'
      : engine.getSwingDegrees() >= 14
        ? 'rgba(255, 150, 38, 0.75)'
        : 'rgba(70, 240, 210, 0.5)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(Math.max(40, Math.min(WORLD.W - 40, endX)), endY);
    ctx.stroke();

    // Target reticle circle on bottom
    const tx = Math.max(40, Math.min(WORLD.W - 40, endX));
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(tx, Math.min(WORLD.FLOOR_Y - 12, endY - 10), 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  drawChuteBack(ctx, machine) {
    // Deep prize drop chute
    const grad = ctx.createLinearGradient(26, WORLD.BARRIER_TOP_Y, 26, WORLD.H - 18);
    grad.addColorStop(0, '#090713');
    grad.addColorStop(1, '#1c1534');
    ctx.fillStyle = grad;
    ctx.fillRect(26, WORLD.BARRIER_TOP_Y + 2, WORLD.CHUTE_RIGHT_X - 26, WORLD.H - WORLD.BARRIER_TOP_Y - 22);

    // Glowing "取物洞口" arrow indicator inside chute
    const pulse = 0.55 + 0.45 * Math.sin(this.time * 5);
    ctx.save();
    ctx.fillStyle = `rgba(70, 240, 210, ${0.28 + pulse * 0.35})`;
    ctx.font = '800 13px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('取物洞口', 86, 444);
    ctx.font = '900 20px sans-serif';
    ctx.fillText('▼', 86, 470 + Math.sin(this.time * 6) * 4);

    // Infrared sensor red dot
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.arc(34, 480, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(251, 113, 133, 0.35)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(36, 480);
    ctx.lineTo(140, 480);
    ctx.stroke();
    ctx.restore();
  }

  drawFloorDeck(ctx, machine) {
    // Plush velvet / neon-trimmed deck surface
    const deckGrad = ctx.createLinearGradient(WORLD.BARRIER_X, WORLD.FLOOR_Y, WORLD.BARRIER_X, WORLD.H - 18);
    deckGrad.addColorStop(0, '#332459');
    deckGrad.addColorStop(1, '#18112e');
    ctx.fillStyle = deckGrad;
    ctx.fillRect(WORLD.BARRIER_X, WORLD.FLOOR_Y, WORLD.RIGHT_WALL - WORLD.BARRIER_X, WORLD.H - WORLD.FLOOR_Y - 18);

    // Top deck neon accent strip
    ctx.fillStyle = machine.accent;
    ctx.fillRect(WORLD.BARRIER_X, WORLD.FLOOR_Y - 2, WORLD.RIGHT_WALL - WORLD.BARRIER_X, 4);

    // "槍位區" subtle golden badge next to barrier
    ctx.save();
    ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
    ctx.fillRect(WORLD.BARRIER_X + 8, WORLD.FLOOR_Y + 5, 76, 18);
    ctx.fillStyle = 'rgba(253, 224, 71, 0.85)';
    ctx.font = '700 11px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🎯 槍位熱區', WORLD.BARRIER_X + 46, WORLD.FLOOR_Y + 18);
    ctx.restore();
  }

  drawPrize(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);

    // Soft drop shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
    ctx.beginPath();
    ctx.ellipse(2, p.r * 0.72, p.r * 0.82, p.r * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();

    // UR / SSR radiant aura shimmer
    if (p.rarity === 'UR' || p.rarity === 'SSR') {
      const glow = 0.25 + 0.15 * Math.sin(this.time * 4 + p.shinePhase);
      ctx.fillStyle = p.rarity === 'UR' ? `rgba(251, 191, 36, ${glow})` : `rgba(192, 132, 252, ${glow})`;
      ctx.beginPath();
      ctx.arc(0, 0, p.r + 6, 0, Math.PI * 2);
      ctx.fill();
    }

    if (p.shape === 'box') {
      this.drawBoxPrize(ctx, p);
    } else if (p.shape === 'cup') {
      this.drawCupPrize(ctx, p);
    } else {
      this.drawPlushPrize(ctx, p);
    }

    ctx.restore();
  }

  drawPlushPrize(ctx, p) {
    const r = p.r;
    // Cute ears on top
    ctx.fillStyle = p.color;
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1.6;
    [-r * 0.56, r * 0.56].forEach((ex) => {
      ctx.beginPath();
      ctx.arc(ex, -r * 0.68, r * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = p.belly;
      ctx.beginPath();
      ctx.arc(ex, -r * 0.68, r * 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = p.color;
    });

    // Main plump body
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.15, 0, 0, r);
    g.addColorStop(0, p.color);
    g.addColorStop(1, this.shadeHex(p.color, -24));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = p.trim;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Belly / chest patch (Formosan black bear gets iconic white V!)
    if (p.id === 'blackbear' || p.id === 'goldbear') {
      ctx.strokeStyle = p.id === 'goldbear' ? '#fffbeb' : '#ffffff';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-9, 6);
      ctx.lineTo(0, 15);
      ctx.lineTo(9, 6);
      ctx.stroke();
    } else {
      ctx.fillStyle = p.belly;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.ellipse(0, r * 0.34, r * 0.52, r * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Center emoji emblem + cute rosy cheeks
    ctx.font = `${Math.round(r * 0.96)}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(p.emoji, 0, -2);

    // Specular plush highlight
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.34, -r * 0.38, r * 0.24, r * 0.13, -0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  drawBoxPrize(ctx, p) {
    const s = p.r * 1.72;
    const h = p.r * 1.68;
    const x = -s / 2;
    const y = -h / 2;

    // Rounded collector box / snack pack
    ctx.fillStyle = p.color;
    this.roundRect(ctx, x, y, s, h, 8);
    ctx.fill();

    // Decorative diagonal ribbon band
    ctx.fillStyle = p.belly;
    ctx.globalAlpha = 0.22;
    ctx.fillRect(x + 3, y + h * 0.58, s - 6, h * 0.28);
    ctx.globalAlpha = 1;

    // Crisp colored border
    ctx.strokeStyle = p.trim;
    ctx.lineWidth = 2.4;
    this.roundRect(ctx, x, y, s, h, 8);
    ctx.stroke();

    // Top crimp seal look
    ctx.fillStyle = p.trim;
    ctx.globalAlpha = 0.65;
    ctx.fillRect(x + 6, y + 3, s - 12, 3);
    ctx.globalAlpha = 1;

    // Center icon
    ctx.font = `${Math.round(p.r * 0.96)}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(p.emoji, 0, -1);

    // Rarity corner pip
    if (p.rarity === 'SSR' || p.rarity === 'UR') {
      ctx.fillStyle = '#fde047';
      ctx.font = '900 9px sans-serif';
      ctx.fillText(p.rarity, 0, h * 0.34);
    }
  }

  drawCupPrize(ctx, p) {
    const r = p.r;
    // Straw on top for boba / spire for crystal globe
    ctx.strokeStyle = p.trim;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(4, -r * 0.72);
    ctx.lineTo(9, -r * 1.12);
    ctx.stroke();

    // Cup body trapezoid
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.moveTo(-r * 0.74, -r * 0.65);
    ctx.lineTo(r * 0.74, -r * 0.65);
    ctx.lineTo(r * 0.56, r * 0.82);
    ctx.lineTo(-r * 0.56, r * 0.82);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = p.trim;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Cup lid rim
    ctx.fillStyle = p.belly;
    this.roundRect(ctx, -r * 0.82, -r * 0.78, r * 1.64, 9, 4);
    ctx.fill();
    ctx.stroke();

    ctx.font = `${Math.round(r * 0.92)}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(p.emoji, 0, 5);
  }

  drawClawAssembly(ctx, engine, machine, state) {
    const gx = engine.gantryX;
    const gy = WORLD.RAIL_Y;
    const cx = engine.clawX;
    const cy = engine.clawY;
    const isGold = engine.isGuaranteeActive || state.guaranteeReady;

    // 1. Gantry carriage motor box on rail
    ctx.save();
    ctx.fillStyle = isGold ? '#f59e0b' : '#334155';
    this.roundRect(ctx, gx - 24, gy - 14, 48, 24, 7);
    ctx.fill();
    ctx.strokeStyle = isGold ? '#fef08a' : machine.accent2;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Carriage LED indicator
    ctx.fillStyle = isGold ? '#fef08a' : engine.phase === 'READY' ? '#4ade80' : '#fb7185';
    ctx.beginPath();
    ctx.arc(gx, gy - 2, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. Steel cable from carriage to claw hub
    ctx.save();
    ctx.strokeStyle = isGold ? '#fde047' : '#cbd5e1';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(gx, gy + 10);
    ctx.lineTo(cx, cy - 10);
    ctx.stroke();
    ctx.restore();

    // 3. Draw grabbed prize nested behind front prongs if holding one!
    if (engine.grabbed) {
      this.drawPrize(ctx, engine.grabbed);
    }

    // 4. Articulated 3-prong claw rotated by pendulum swing angle
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(engine.swingAngle * 0.75);

    if (isGold) {
      ctx.shadowColor = '#fbbf24';
      ctx.shadowBlur = 16;
    }

    // Center mechanical hub
    const hubGrad = ctx.createLinearGradient(-14, -14, 14, 14);
    hubGrad.addColorStop(0, isGold ? '#fef08a' : '#f8fafc');
    hubGrad.addColorStop(0.5, isGold ? '#f59e0b' : '#94a3b8');
    hubGrad.addColorStop(1, isGold ? '#b45309' : '#475569');
    ctx.fillStyle = hubGrad;
    this.roundRect(ctx, -13, -12, 26, 20, 6);
    ctx.fill();
    ctx.strokeStyle = isGold ? '#fffbeb' : '#e2e8f0';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Left & Right articulated prongs
    const spread = 0.24 + engine.clawOpen * 0.52; // radians outward
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(side * 9, 4);
      ctx.rotate(side * -spread);
      // Upper arm
      ctx.strokeStyle = isGold ? '#fde047' : '#e2e8f0';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(side * 15, 19);
      ctx.lineTo(side * 5, 37);
      ctx.stroke();

      // Rubber gripper tip
      ctx.fillStyle = isGold ? '#ef4444' : machine.accent;
      ctx.beginPath();
      ctx.arc(side * 5, 37, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Center subtle back-prong hint
    ctx.strokeStyle = isGold ? 'rgba(253,224,71,0.75)' : 'rgba(148,163,184,0.65)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.lineTo(0, 29);
    ctx.stroke();

    ctx.restore();
  }

  drawBarrierAndChuteFront(ctx, machine) {
    const bx = WORLD.BARRIER_X;
    const topY = WORLD.BARRIER_TOP_Y;
    const botY = WORLD.H - 18;

    // Translucent frosted acrylic panel (`壓克力擋板`)
    const g = ctx.createLinearGradient(bx - 6, topY, bx + 6, topY);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
    g.addColorStop(0.5, 'rgba(148, 232, 255, 0.25)');
    g.addColorStop(1, 'rgba(255, 255, 255, 0.45)');
    ctx.fillStyle = g;
    ctx.fillRect(bx - WORLD.BARRIER_HALF_W, topY, WORLD.BARRIER_HALF_W * 2, botY - topY);

    // Glowing rounded top lip of barrier
    ctx.fillStyle = machine.accent2;
    ctx.beginPath();
    ctx.arc(bx, topY, WORLD.BARRIER_HALF_W, 0, Math.PI * 2);
    ctx.fill();

    // Chute front acrylic window sheen
    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.fillRect(26, topY, WORLD.CHUTE_RIGHT_X - 26, botY - topY);
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(26, topY);
    ctx.lineTo(WORLD.CHUTE_RIGHT_X, topY);
    ctx.stroke();
  }

  drawParticles(ctx, engine) {
    for (const pt of engine.particles) {
      const a = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawFloatingTexts(ctx, engine) {
    for (const ft of engine.floatingTexts) {
      const a = Math.min(1, (ft.life / ft.maxLife) * 1.4);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = '900 15px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(10, 8, 22, 0.9)';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }

  drawCabinetFrame(ctx, machine, engine, state) {
    const W = WORLD.W;
    const H = WORLD.H;
    const isGold = state.guaranteeReady || engine.isGuaranteeActive;

    // Glass diagonal specular reflection
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.035)';
    ctx.beginPath();
    ctx.moveTo(46, 44);
    ctx.lineTo(132, 44);
    ctx.lineTo(68, H - 18);
    ctx.lineTo(26, H - 18);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Side metallic pillars
    const pillarGrad = ctx.createLinearGradient(0, 0, 26, 0);
    pillarGrad.addColorStop(0, '#1e1b4b');
    pillarGrad.addColorStop(0.5, machine.accent);
    pillarGrad.addColorStop(1, '#1e1b4b');
    ctx.fillStyle = pillarGrad;
    ctx.fillRect(0, 0, 26, H);
    ctx.fillRect(W - 26, 0, 26, H);

    // Top marquee box (`機台招牌燈箱`)
    const headerGrad = ctx.createLinearGradient(0, 0, W, 44);
    headerGrad.addColorStop(0, isGold ? '#b45309' : '#261447');
    headerGrad.addColorStop(0.5, isGold ? '#eab308' : machine.accent);
    headerGrad.addColorStop(1, isGold ? '#b45309' : '#261447');
    ctx.fillStyle = headerGrad;
    ctx.fillRect(0, 0, W, 44);

    // Bottom trim bar
    ctx.fillStyle = '#15102b';
    ctx.fillRect(0, H - 18, W, 18);
    ctx.fillStyle = machine.accent;
    ctx.fillRect(26, H - 18, W - 52, 3);

    // Animated chase LED bulbs along side pillars!
    const bulbCount = 11;
    const activeIdx = Math.floor(this.time * 7) % 3;
    for (let i = 0; i < bulbCount; i++) {
      const by = 64 + i * 42;
      const lit = i % 3 === activeIdx;
      const color = isGold
        ? lit
          ? '#fef08a'
          : '#d97706'
        : lit
          ? '#ffffff'
          : machine.accent2;
      [13, W - 13].forEach((bx) => {
        ctx.save();
        ctx.fillStyle = color;
        if (lit) {
          ctx.shadowColor = color;
          ctx.shadowBlur = 10;
        }
        ctx.beginPath();
        ctx.arc(bx, by, lit ? 4.4 : 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    }

    // Marquee title text
    ctx.save();
    ctx.font = '900 15px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = 6;
    const titleStr = isGold ? '🌟 保夾強力鎖爪啟動！本夾必中！ 🌟' : machine.marqueeText;
    ctx.fillText(titleStr, W / 2, 22);
    ctx.restore();

    // Digital countdown / swing angle badge inside top-right glass corner
    if (engine.phase === 'READY') {
      const sec = Math.ceil(engine.playTimer);
      const deg = engine.getSwingDegrees();
      ctx.save();
      ctx.fillStyle = 'rgba(10, 8, 24, 0.78)';
      this.roundRect(ctx, W - 122, 52, 88, 42, 9);
      ctx.fill();
      ctx.strokeStyle = sec <= 5 ? '#fb7185' : machine.accent2;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.fillStyle = sec <= 5 ? '#fb7185' : '#fef08a';
      ctx.font = '900 14px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`⏱ ${String(sec).padStart(2, '0')}s`, W - 78, 68);
      ctx.fillStyle = deg >= 14 ? '#ff9626' : '#94a3b8';
      ctx.font = '800 11px "Noto Sans TC", sans-serif';
      ctx.fillText(`甩幅 ${deg}°`, W - 78, 86);
      ctx.restore();
    }

    // Cabinet Topper Lucky Mascot Medallion (top-left inside glass when player selects one!)
    if (engine.topperPrizeId && PRIZE_BY_ID[engine.topperPrizeId]) {
      const tp = PRIZE_BY_ID[engine.topperPrizeId];
      const bob = Math.sin(this.time * 3.5) * 2.5;
      ctx.save();
      ctx.translate(64, 80 + bob);
      ctx.fillStyle = 'rgba(15, 11, 34, 0.85)';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 23, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = '23px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tp.emoji, 0, -1);
      ctx.fillStyle = '#fde047';
      ctx.font = '900 9px "Noto Sans TC", sans-serif';
      ctx.fillText('★看板', 0, 17);
      ctx.restore();
    }
  }

  roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  shadeHex(hex, amount) {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return hex;
    const num = parseInt(clean, 16);
    const r = Math.max(0, Math.min(255, (num >> 16) + amount));
    const g = Math.max(0, Math.min(255, ((num >> 8) & 0xff) + amount));
    const b = Math.max(0, Math.min(255, (num & 0xff) + amount));
    return `rgb(${r},${g},${b})`;
  }
}
