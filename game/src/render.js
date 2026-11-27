// Everything the player sees: the autumn farm, the turkey, the farmer, the HUD
// and the title / pause / end screens. All art is drawn with canvas shapes, so
// the game needs no image files and works offline.
import { FIELD, FARMER, GOAL_DISTANCE, STAGES, TURKEY } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_CAUGHT = 'caught';
export const SCREEN_ESCAPED = 'escaped';

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  let lastStageIndex = -1;
  let bannerText = '';
  let bannerUntil = 0;
  let started = false;

  function drawBackground(state) {
    const stage = STAGES[state.stageIndex];
    const sky = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    sky.addColorStop(0, stage.skyTop);
    sky.addColorStop(1, stage.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);

    // Low autumn sun and drifting clouds.
    ctx.fillStyle = stage.sun;
    ctx.beginPath();
    ctx.arc(820, 90, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 3; i += 1) {
      const cx = ((state.time * 12 + i * 340) % (FIELD.width + 240)) - 120;
      const cy = 60 + i * 42;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 52, 18, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 36, cy + 6, 38, 14, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant silhouettes: farmhouse, barn, kitchen roofs, one per stage.
    ctx.fillStyle = stage.silhouette;
    ctx.globalAlpha = 0.55;
    const base = FIELD.groundY;
    if (state.stageIndex === 0) {
      ctx.fillRect(620, base - 110, 150, 110);
      ctx.beginPath();
      ctx.moveTo(610, base - 110);
      ctx.lineTo(695, base - 160);
      ctx.lineTo(780, base - 110);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(120, base - 70, 90, 70);
    } else if (state.stageIndex === 1) {
      ctx.fillRect(560, base - 140, 190, 140);
      ctx.beginPath();
      ctx.moveTo(545, base - 140);
      ctx.lineTo(655, base - 200);
      ctx.lineTo(765, base - 140);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(640, base - 90, 34, 90);
    } else {
      ctx.fillRect(600, base - 120, 170, 120);
      ctx.fillRect(640, base - 170, 26, 60);
      ctx.beginPath();
      ctx.moveTo(590, base - 120);
      ctx.lineTo(685, base - 165);
      ctx.lineTo(780, base - 120);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Bare autumn trees.
    ctx.strokeStyle = stage.silhouette;
    ctx.lineWidth = 5;
    for (const tx of [240, 880]) {
      ctx.beginPath();
      ctx.moveTo(tx, base);
      ctx.lineTo(tx, base - 90);
      ctx.moveTo(tx, base - 60);
      ctx.lineTo(tx - 26, base - 110);
      ctx.moveTo(tx, base - 70);
      ctx.lineTo(tx + 24, base - 118);
      ctx.stroke();
    }

    // Ground.
    ctx.fillStyle = stage.ground;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = stage.groundTop;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 10);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let x = 0; x < FIELD.width; x += 90) {
      ctx.fillRect(x, FIELD.groundY + 26, 46, 4);
    }
  }

  function drawTurkey(state, x, feetY, options = {}) {
    const turkey = state.turkey;
    const ducking = options.ducking ?? turkey.ducking;
    const jumping = options.jumping ?? !turkey.grounded;
    const phase = options.phase ?? turkey.runPhase;
    const blink = state.time < turkey.invincibleUntil && Math.floor(state.time * 12) % 2 === 0;
    if (blink && !options.always) return;
    const bodyY = feetY - (ducking ? TURKEY.duckHeight : TURKEY.height) + 26;

    ctx.save();
    ctx.translate(x, bodyY);

    // Tail fan: five feathers, fanned behind the body.
    for (let i = -2; i <= 2; i += 1) {
      ctx.save();
      ctx.translate(-24, 2);
      ctx.rotate(-0.5 + (i + 2) * 0.28);
      ctx.fillStyle = i % 2 === 0 ? '#8a5a2b' : '#a06a33';
      ctx.beginPath();
      ctx.ellipse(-16, 0, 20, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8b34b';
      ctx.beginPath();
      ctx.ellipse(-30, 0, 6, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Body.
    ctx.fillStyle = '#7a4a22';
    ctx.beginPath();
    ctx.ellipse(0, 0, 30, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#935c2e';
    ctx.beginPath();
    ctx.ellipse(4, -4, 24, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wing, flapping when jumping.
    const flap = jumping ? -0.9 : Math.sin(phase * 2) * 0.25 - 0.2;
    ctx.save();
    ctx.translate(-2, -2);
    ctx.rotate(flap);
    ctx.fillStyle = '#5d3a1a';
    ctx.beginPath();
    ctx.ellipse(-6, 0, 18, 9, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Head, beak, wattle, eye.
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.arc(26, -26, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8862e';
    ctx.beginPath();
    ctx.moveTo(36, -28);
    ctx.lineTo(50, -23);
    ctx.lineTo(36, -19);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d23c2e';
    ctx.beginPath();
    ctx.ellipse(30, -14, 4, 8, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d1d1d';
    ctx.beginPath();
    ctx.arc(29, -29, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Legs: alternating run, tucked when jumping, hidden when ducking.
    ctx.strokeStyle = '#e8862e';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    if (!ducking) {
      const swing = jumping ? 0 : Math.sin(phase) * 10;
      ctx.beginPath();
      ctx.moveTo(-8, 20);
      ctx.lineTo(-8 + swing, feetY - bodyY);
      ctx.moveTo(8, 20);
      ctx.lineTo(8 - swing, feetY - bodyY);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawFarmer(state) {
    const turkey = state.turkey;
    const gap = state.farmerGap;
    const x = TURKEY.x - gap - FARMER.width;
    if (x + FARMER.width < -10) return;
    const feetY = FIELD.groundY;
    const phase = turkey.runPhase * 1.15;

    ctx.save();
    ctx.translate(x, feetY - FARMER.height);
    // Legs.
    ctx.strokeStyle = '#2e4a7a';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    const swing = Math.sin(phase) * 12;
    ctx.beginPath();
    ctx.moveTo(22, 62);
    ctx.lineTo(22 + swing, 96);
    ctx.moveTo(40, 62);
    ctx.lineTo(40 - swing, 96);
    ctx.stroke();
    // Overalls over a red shirt.
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(12, 22, 44, 42);
    ctx.fillStyle = '#2e4a7a';
    ctx.fillRect(14, 40, 40, 26);
    ctx.fillRect(18, 22, 8, 22);
    ctx.fillRect(42, 22, 8, 22);
    // Head and straw hat.
    ctx.fillStyle = '#f0c08a';
    ctx.beginPath();
    ctx.arc(34, 12, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8c96a';
    ctx.beginPath();
    ctx.ellipse(34, 4, 26, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(22, -8, 24, 12);
    // Angry eyes and moustache.
    ctx.fillStyle = '#1d1d1d';
    ctx.fillRect(28, 8, 4, 3);
    ctx.fillRect(40, 8, 4, 3);
    ctx.fillStyle = '#7a4a22';
    ctx.fillRect(30, 18, 14, 3);
    // Pitchfork, raised and ready.
    ctx.strokeStyle = '#8a6b3d';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(58, 90);
    ctx.lineTo(66, 6);
    ctx.stroke();
    ctx.strokeStyle = '#cfd6dd';
    ctx.lineWidth = 3;
    for (const dx of [-5, 0, 5]) {
      ctx.beginPath();
      ctx.moveTo(66 + dx, 6);
      ctx.lineTo(66 + dx, -8);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawFence(o) {
    ctx.fillStyle = '#8a6b3d';
    ctx.fillRect(o.x, o.y, 6, o.height);
    ctx.fillRect(o.x + o.width - 6, o.y, 6, o.height);
    ctx.fillRect(o.x - 4, o.y + 8, o.width + 8, 8);
    ctx.fillRect(o.x - 4, o.y + 28, o.width + 8, 8);
  }

  function drawHay(o) {
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.ellipse(o.x + o.width / 2, o.y + o.height / 2, o.width / 2, o.height / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b9822e';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.ellipse(o.x + o.width / 2, o.y + o.height / 2, o.width / 2 - 8, o.height / 2 - 8 - Math.abs(i) * 6, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawOven(o, state) {
    // A hot oven, door open, fire inside: jump it, never land on it.
    ctx.fillStyle = 'rgba(255,120,40,0.35)';
    ctx.beginPath();
    ctx.ellipse(o.x + o.width / 2, o.y + 30, 66, 40, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a3a3a';
    roundRect(ctx, o.x, o.y, o.width, o.height, 8);
    ctx.fill();
    ctx.fillStyle = '#ff7a26';
    roundRect(ctx, o.x + 14, o.y + 34, o.width - 28, 52, 6);
    ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.moveTo(o.x + 26, o.y + 78);
    ctx.quadraticCurveTo(o.x + 34, o.y + 44, o.x + 48, o.y + 66);
    ctx.quadraticCurveTo(o.x + 58, o.y + 46, o.x + 70, o.y + 78);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#222';
    ctx.fillRect(o.x + 10, o.y + 8, o.width - 20, 10);
    ctx.fillStyle = '#cfd6dd';
    ctx.beginPath();
    ctx.arc(o.x + 22, o.y + 13, 4, 0, Math.PI * 2);
    ctx.arc(o.x + 38, o.y + 13, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawKnife(o, state, world) {
    const blade = world.knifeBlade(o);
    const pivotX = o.x + o.width / 2;
    const pivotY = o.pivotY;
    ctx.strokeStyle = '#6b4a2a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY - 100);
    ctx.lineTo(blade.x, blade.y);
    ctx.stroke();
    ctx.save();
    ctx.translate(blade.x, blade.y);
    ctx.rotate(Math.atan2(blade.y - pivotY, blade.x - pivotX) + Math.PI / 2);
    ctx.fillStyle = '#d7dde3';
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(10, 26);
    ctx.lineTo(0, 34);
    ctx.lineTo(-10, 26);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5d3a1a';
    ctx.fillRect(-6, 26, 12, 16);
    ctx.restore();
    // The branch it hangs from.
    ctx.strokeStyle = '#5d3a1a';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(pivotX - 70, pivotY - 100);
    ctx.lineTo(pivotX + 70, pivotY - 100);
    ctx.stroke();
  }

  function drawMud(o) {
    ctx.fillStyle = '#5d4126';
    ctx.beginPath();
    ctx.ellipse(o.x + o.width / 2, o.y + o.height / 2, o.width / 2, o.height / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.ellipse(o.x + o.width / 2 - 18, o.y + 4, 18, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawCorn(o, golden) {
    ctx.save();
    ctx.translate(o.x + o.width / 2, o.y + o.height / 2);
    if (golden) {
      ctx.fillStyle = 'rgba(255,210,62,0.4)';
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = golden ? '#ffd23e' : '#f2c230';
    ctx.beginPath();
    ctx.ellipse(0, 0, 11, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = golden ? '#d9a400' : '#c99a1e';
    ctx.lineWidth = 1.5;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i * 6, -14);
      ctx.lineTo(i * 6, 14);
      ctx.stroke();
    }
    ctx.fillStyle = '#5da244';
    ctx.beginPath();
    ctx.moveTo(-8, 10);
    ctx.lineTo(-16, 20);
    ctx.lineTo(-4, 18);
    ctx.closePath();
    ctx.moveTo(8, 10);
    ctx.lineTo(16, 20);
    ctx.lineTo(4, 18);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawHeart(o) {
    ctx.save();
    ctx.translate(o.x + o.width / 2, o.y + o.height / 2);
    ctx.fillStyle = '#e23b3b';
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.bezierCurveTo(-16, -4, -10, -14, 0, -6);
    ctx.bezierCurveTo(10, -14, 16, -4, 0, 10);
    ctx.fill();
    ctx.restore();
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      if (p.kind === 'leaf') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.spin);
        ctx.fillStyle = `rgba(214,120,40,${alpha})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (p.kind === 'dust') {
        ctx.fillStyle = `rgba(210,190,160,${alpha * 0.7})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'ember') {
        ctx.fillStyle = `rgba(255,${Math.floor(120 + 100 * alpha)},40,${alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'feather') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.life * 6);
        ctx.fillStyle = `rgba(122,74,34,${alpha})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  function drawObstacles(state, world) {
    for (const o of state.obstacles) {
      if (!o.active) continue;
      if (o.kind === 'fence') drawFence(o);
      else if (o.kind === 'hay') drawHay(o);
      else if (o.kind === 'oven') drawOven(o, state);
      else if (o.kind === 'knife') drawKnife(o, state, world);
      else if (o.kind === 'mud') drawMud(o);
      else if (o.kind === 'corn') drawCorn(o, false);
      else if (o.kind === 'golden') drawCorn(o, true);
      else if (o.kind === 'heart') drawHeart(o);
    }
  }

  function drawHud(state, best, muted) {
    // Top bar.
    ctx.fillStyle = 'rgba(20,12,6,0.55)';
    roundRect(ctx, 12, 10, 300, 64, 10);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`SCORE ${Math.floor(state.score)}`, 24, 32);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = '#ffd98a';
    ctx.fillText(`BEST ${best}`, 24, 58);
    if (state.combo > 1) {
      ctx.fillStyle = '#ffd23e';
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.fillText(`COMBO x${state.combo}`, 190, 58);
    }

    // Distance bar: farmyard -> barn -> kitchen -> forest flag.
    const barX = 340;
    const barW = 380;
    ctx.fillStyle = 'rgba(20,12,6,0.55)';
    roundRect(ctx, barX - 10, 10, barW + 20, 64, 10);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(STAGES[state.stageIndex].name.toUpperCase(), barX, 30);
    ctx.fillStyle = '#3a2a18';
    roundRect(ctx, barX, 42, barW, 12, 6);
    ctx.fill();
    ctx.fillStyle = '#7bc043';
    const progress = Math.min(1, state.distance / GOAL_DISTANCE);
    roundRect(ctx, barX, 42, Math.max(12, barW * progress), 12, 6);
    ctx.fill();
    ctx.fillStyle = '#fff';
    for (const stage of STAGES) {
      const x = barX + (stage.from / GOAL_DISTANCE) * barW;
      ctx.fillRect(x, 40, 2, 16);
    }
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('🌲', barX + barW - 4, 30);
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = '#ffe9b0';
    ctx.fillText(`${Math.floor(state.distance)} m / ${GOAL_DISTANCE} m`, barX + 150, 30);

    // Hearts and the farmer's closing gap.
    ctx.fillStyle = 'rgba(20,12,6,0.55)';
    roundRect(ctx, 748, 10, 200, 64, 10);
    ctx.fill();
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillText('♥'.repeat(state.lives) + '♡'.repeat(Math.max(0, 3 - state.lives)), 760, 32);
    ctx.fillStyle = '#ffb3a0';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('FARMER', 760, 58);
    ctx.fillStyle = '#3a2a18';
    roundRect(ctx, 822, 52, 110, 10, 5);
    ctx.fill();
    ctx.fillStyle = state.farmerGap < 45 ? '#e23b3b' : '#ffb347';
    roundRect(ctx, 822, 52, Math.max(6, 110 * (state.farmerGap / FARMER.maxGap)), 10, 5);
    ctx.fill();

    if (muted) {
      ctx.fillStyle = '#fff';
      ctx.font = '15px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('🔇 M muted', FIELD.width - 16, FIELD.height - 14);
      ctx.textAlign = 'left';
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = '15px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('M mute · P pause', FIELD.width - 16, FIELD.height - 14);
      ctx.textAlign = 'left';
    }

    if (state.time < bannerUntil && bannerText) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, (bannerUntil - state.time) / 0.5);
      ctx.fillStyle = 'rgba(20,12,6,0.6)';
      roundRect(ctx, FIELD.width / 2 - 210, 110, 420, 56, 12);
      ctx.fill();
      ctx.fillStyle = '#ffd98a';
      ctx.font = 'bold 30px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(bannerText, FIELD.width / 2, 140);
      ctx.restore();
      ctx.textAlign = 'left';
    }
  }

  function drawTitleOverlay(state, best) {
    ctx.fillStyle = 'rgba(30,16,6,0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillText('TURKEY TROT', FIELD.width / 2, 130);
    ctx.fillStyle = '#ffd98a';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('The Great Thanksgiving Escape', FIELD.width / 2, 172);
    ctx.fillStyle = '#fff';
    ctx.font = '19px system-ui, sans-serif';
    ctx.fillText('The farmer is coming. The oven is hot. The knives are out.', FIELD.width / 2, 214);
    ctx.fillText('Run 1500 m to the forest — jump the fences, duck the knives,', FIELD.width / 2, 242);
    ctx.fillText('grab the corn, and do not let the farmer catch you.', FIELD.width / 2, 268);
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillStyle = '#ffe9b0';
    ctx.fillText('SPACE / ↑ / CLICK — jump      ↓ / S — duck      P — pause', FIELD.width / 2, 316);
    if (Math.floor(state.time * 2) % 2 === 0) {
      ctx.fillStyle = '#ffd23e';
      ctx.font = 'bold 26px system-ui, sans-serif';
      ctx.fillText('▶ PRESS SPACE OR CLICK TO RUN', FIELD.width / 2, 368);
    }
    if (best > 0) {
      ctx.fillStyle = '#fff';
      ctx.font = '18px system-ui, sans-serif';
      ctx.fillText(`Best score: ${best}`, FIELD.width / 2, 408);
    }
    ctx.textAlign = 'left';
  }

  function drawEndOverlay(state, best, escaped) {
    ctx.fillStyle = 'rgba(30,16,6,0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    if (escaped) {
      ctx.fillStyle = '#7bc043';
      ctx.font = 'bold 60px system-ui, sans-serif';
      ctx.fillText('ESCAPED!', FIELD.width / 2, 170);
      ctx.fillStyle = '#fff';
      ctx.font = '22px system-ui, sans-serif';
      ctx.fillText('You made it to the forest. No Thanksgiving dinner today!', FIELD.width / 2, 216);
    } else {
      ctx.fillStyle = '#ff6b4a';
      ctx.font = 'bold 60px system-ui, sans-serif';
      ctx.fillText('CAUGHT!', FIELD.width / 2, 170);
      ctx.fillStyle = '#fff';
      ctx.font = '22px system-ui, sans-serif';
      ctx.fillText('The farmer got you. Dinner is served… better luck next run!', FIELD.width / 2, 216);
    }
    ctx.fillStyle = '#ffd98a';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillText(`Score ${Math.floor(state.score)}   ·   ${Math.floor(state.distance)} m`, FIELD.width / 2, 272);
    ctx.fillStyle = '#fff';
    ctx.font = '19px system-ui, sans-serif';
    ctx.fillText(`Best score: ${best}`, FIELD.width / 2, 308);
    if (Math.floor(state.time * 2) % 2 === 0) {
      ctx.fillStyle = '#ffd23e';
      ctx.font = 'bold 24px system-ui, sans-serif';
      ctx.fillText('▶ PRESS SPACE OR CLICK TO RUN AGAIN', FIELD.width / 2, 360);
    }
    ctx.textAlign = 'left';
  }

  function drawPausedOverlay() {
    ctx.fillStyle = 'rgba(30,16,6,0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.fillText('PAUSED', FIELD.width / 2, 250);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('Press P or click to keep running', FIELD.width / 2, 296);
    ctx.textAlign = 'left';
  }

  function draw(state, screen, best, muted, world) {
    // The first paint adopts the world's stage silently: a staged screenshot
    // (already mid-run) must not flash a stage banner over the title or end text.
    if (!started) {
      started = true;
      lastStageIndex = state.stageIndex;
    } else if (state.stageIndex !== lastStageIndex) {
      lastStageIndex = state.stageIndex;
      bannerText = `Stage ${state.stageIndex + 1} — ${STAGES[state.stageIndex].name}`;
      bannerUntil = state.time + 2.2;
    }
    drawBackground(state);
    drawParticles(state);
    if (screen === SCREEN_TITLE) {
      drawTurkey(state, FIELD.width / 2, FIELD.groundY, { always: true, phase: state.time * 2 });
      drawTitleOverlay(state, best);
      return;
    }
    drawObstacles(state, world);
    drawFarmer(state);
    drawTurkey(state, TURKEY.x, state.turkey.y);
    drawHud(state, best, muted);
    if (screen === SCREEN_PAUSED) drawPausedOverlay();
    else if (screen === SCREEN_CAUGHT) drawEndOverlay(state, best, false);
    else if (screen === SCREEN_ESCAPED) drawEndOverlay(state, best, true);
  }

  return { draw };
}
