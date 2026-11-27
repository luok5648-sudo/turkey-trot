// The run itself: the turkey, the farmer behind it, and everything in its way.
// The turkey runs on its own; the player only jumps and ducks. The world scrolls
// from the farmyard to the barn to the kitchen, and the forest at 1500 m is freedom.
import { FIELD, FARMER, GOAL_DISTANCE, LIVES, PX_PER_METRE, SCORE, SPAWN, STAGES, TURKEY } from './config.js';
import { createSeededRandom, pickWeighted } from './random.js';

export const KIND_FENCE = 'fence';
export const KIND_HAY = 'hay';
export const KIND_OVEN = 'oven';
export const KIND_KNIFE = 'knife';
export const KIND_MUD = 'mud';
export const KIND_CORN = 'corn';
export const KIND_GOLDEN_CORN = 'golden';
export const KIND_HEART = 'heart';

export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_GOLDEN = 4;
export const EVENT_HEART = 8;
export const EVENT_CAUGHT = 16;
export const EVENT_ESCAPED = 32;
export const EVENT_STAGE = 64;
export const EVENT_MUD = 128;

const OBSTACLE_SIZE = {
  [KIND_FENCE]: { width: 26, height: 55 },
  [KIND_HAY]: { width: 76, height: 68 },
  [KIND_OVEN]: { width: 96, height: 112 },
  [KIND_MUD]: { width: 130, height: 14 },
  // The knife hangs from a branch: its width is only the pivot marker; the blade
  // swings on a 300 px rope and its hitbox is a circle (see knifeBlade).
  [KIND_KNIFE]: { width: 24, height: 0 },
  [KIND_CORN]: { width: 30, height: 36 },
  [KIND_GOLDEN_CORN]: { width: 30, height: 36 },
  [KIND_HEART]: { width: 30, height: 30 },
};

function stageIndexFor(distance) {
  let index = 0;
  for (let i = 0; i < STAGES.length; i += 1) {
    if (distance >= STAGES[i].from) index = i;
  }
  return index;
}

function difficultyFor(distance) {
  return Math.min(1, distance / GOAL_DISTANCE);
}

export function createWorld(random) {
  const rng = random ?? createSeededRandom((Math.random() * 4294967296) >>> 0);

  // One state object for the world's life: reset() refills it in place, so
  // world.state never goes stale for the renderer or the screenshot stager.
  const state = freshState();

  function freshState() {
    return {
      time: 0,
      distance: 0,
      score: 0,
      combo: 0,
      lives: LIVES,
      speed: 300,
      stageIndex: 0,
      over: null,
      farmerGap: FARMER.startGap,
      slowUntil: 0,
      spawnInPx: 420,
      leafTimer: 0,
      dustTimer: 0,
      turkey: {
        y: FIELD.groundY,
        vy: 0,
        grounded: true,
        ducking: false,
        invincibleUntil: 0,
        jumpBufferUntil: 0,
        runPhase: 0,
      },
      obstacles: [],
      particles: [],
    };
  }

  function reset() {
    Object.assign(state, freshState());
  }

  function obstacleTable() {
    const stage = state.stageIndex;
    const table = [
      [KIND_FENCE, 3],
      [KIND_HAY, 3],
      [KIND_CORN, 2],
      [KIND_MUD, 1],
    ];
    if (stage >= 1) table.push([KIND_KNIFE, 2], [KIND_GOLDEN_CORN, 1]);
    if (stage >= 2) table.push([KIND_OVEN, 2], [KIND_KNIFE, 1]);
    return table;
  }

  function addObstacle(kind, x) {
    const size = OBSTACLE_SIZE[kind];
    const obstacle = {
      kind,
      x,
      y: FIELD.groundY - size.height,
      width: size.width,
      height: size.height,
      active: true,
      passed: false,
      phase: rng() * Math.PI * 2,
      swing: 1.6 + difficultyFor(state.distance) * 1.2,
    };
    if (kind === KIND_KNIFE) obstacle.pivotY = 100;
    if (kind === KIND_MUD) obstacle.y = FIELD.groundY - size.height;
    state.obstacles.push(obstacle);
    return obstacle;
  }

  /** Lay one pattern just off the right edge: an obstacle, sometimes with corn above it. */
  function spawnPattern() {
    const x = FIELD.width + 40;
    const kind = pickWeighted(rng, obstacleTable());
    if (kind === KIND_CORN || kind === KIND_GOLDEN_CORN || kind === KIND_HEART) {
      addObstacle(kind, x);
      return;
    }
    addObstacle(kind, x);
    // A corn cob arcs over low obstacles, rewarding a well-timed jump.
    if ((kind === KIND_FENCE || kind === KIND_HAY) && rng() < 0.55) {
      const corn = addObstacle(KIND_CORN, x + 10);
      corn.y = FIELD.groundY - 150;
    }
    if (rng() < 0.06) addObstacle(KIND_HEART, x + 180);
  }

  function knifeBlade(obstacle) {
    const length = 300;
    const angle = Math.sin(state.time * obstacle.swing + obstacle.phase) * 0.55;
    return {
      x: obstacle.x + obstacle.width / 2 + Math.sin(angle) * length,
      y: obstacle.pivotY + Math.cos(angle) * length,
      radius: 26,
    };
  }

  function turkeyBox() {
    const turkey = state.turkey;
    const height = turkey.ducking ? TURKEY.duckHeight : TURKEY.height;
    return { x: TURKEY.x, y: turkey.y - height, width: TURKEY.width, height };
  }

  function boxesOverlap(a, b) {
    return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
  }

  function circleHitsBox(circle, box) {
    const nearestX = Math.max(box.x, Math.min(circle.x, box.x + box.width));
    const nearestY = Math.max(box.y, Math.min(circle.y, box.y + box.height));
    const dx = circle.x - nearestX;
    const dy = circle.y - nearestY;
    return dx * dx + dy * dy < circle.radius * circle.radius;
  }

  function burstFeathers(x, y) {
    for (let i = 0; i < 14; i += 1) {
      state.particles.push({
        kind: 'feather',
        x,
        y,
        vx: (rng() - 0.5) * 260,
        vy: -rng() * 260 - 40,
        life: 0.9,
        maxLife: 0.9,
        size: 5 + rng() * 5,
      });
    }
  }

  function addLeaf() {
    state.particles.push({
      kind: 'leaf',
      x: FIELD.width + 10,
      y: rng() * 220,
      vx: -(40 + rng() * 60),
      vy: 30 + rng() * 40,
      life: 6,
      maxLife: 6,
      size: 7 + rng() * 6,
      spin: rng() * Math.PI * 2,
    });
  }

  function addEmber(oven) {
    state.particles.push({
      kind: 'ember',
      x: oven.x + 12 + rng() * (oven.width - 24),
      y: oven.y + 26,
      vx: (rng() - 0.5) * 20,
      vy: -50 - rng() * 60,
      life: 0.7,
      maxLife: 0.7,
      size: 2 + rng() * 3,
    });
  }

  function stepParticles(dt) {
    for (const particle of state.particles) {
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      if (particle.kind === 'feather') particle.vy += 500 * dt;
      if (particle.kind === 'leaf') particle.spin += dt * 2;
      particle.life -= dt;
    }
    state.particles = state.particles.filter((p) => p.life > 0 && p.x > -30);
  }

  function resolveHit() {
    state.lives -= 1;
    state.combo = 0;
    state.farmerGap = Math.max(0, state.farmerGap - FARMER.hitCloser);
    state.turkey.invincibleUntil = state.time + 1.2;
    const box = turkeyBox();
    burstFeathers(box.x + box.width / 2, box.y + box.height / 2);
    if (state.lives <= 0 || state.farmerGap <= 0) {
      state.over = 'caught';
      return EVENT_HIT | EVENT_CAUGHT;
    }
    return EVENT_HIT;
  }

  /**
   * Advance the world one fixed step. `control` is { jump: edge, duck: held }.
   * `demo` is the title screen's attract mode: the world scrolls and the leaves
   * fall, but nothing can hit the turkey. Returns a bitmask of events (EVENT_*).
   */
  function step(dt, control, demo = false) {
    if (state.over) return 0;
    let events = 0;
    state.time += dt;
    const turkey = state.turkey;
    const difficulty = difficultyFor(state.distance);

    // The turkey's legs: jump, gravity, land, duck. A jump pressed just before
    // landing is buffered, so a second obstacle right behind the first is still fair.
    if (control.jump) {
      if (turkey.grounded) {
        turkey.vy = TURKEY.jumpVelocity;
        turkey.grounded = false;
        turkey.ducking = false;
      } else {
        turkey.jumpBufferUntil = state.time + 0.25;
      }
    }
    turkey.ducking = Boolean(control.duck) && turkey.grounded;
    if (!turkey.grounded) {
      turkey.vy += TURKEY.gravity * dt;
      turkey.y += turkey.vy * dt;
      if (turkey.y >= FIELD.groundY) {
        turkey.y = FIELD.groundY;
        turkey.vy = 0;
        turkey.grounded = true;
        if (state.time < turkey.jumpBufferUntil) {
          turkey.vy = TURKEY.jumpVelocity;
          turkey.grounded = false;
          turkey.ducking = false;
        }
      }
    }
    turkey.runPhase += state.speed * dt * 0.055;

    // Speed grows with distance; mud holds the turkey back for a second.
    const slowed = state.time < state.slowUntil;
    state.speed = Math.min(540, 300 + state.distance * 0.12) * (slowed ? 0.55 : 1);

    // Clean running wins the farmer gap back: a hit stings, it does not sentence.
    if (state.time >= turkey.invincibleUntil && state.farmerGap < FARMER.maxGap) {
      state.farmerGap = Math.min(FARMER.maxGap, state.farmerGap + FARMER.recoverPerSec * dt);
    }
    const scroll = state.speed * dt;
    state.distance += scroll / PX_PER_METRE;
    state.score += (scroll / PX_PER_METRE) * SCORE.perMetre;

    const stageIndex = stageIndexFor(state.distance);
    if (stageIndex !== state.stageIndex) {
      state.stageIndex = stageIndex;
      events |= EVENT_STAGE;
    }

    // New patterns arrive off-screen right, never closer in time than a jump allows.
    state.spawnInPx -= scroll;
    if (state.spawnInPx <= 0) {
      spawnPattern();
      const gap = SPAWN.maxGapPx - (SPAWN.maxGapPx - SPAWN.minGapPx) * difficulty;
      state.spawnInPx = Math.max(gap * (0.85 + rng() * 0.3), state.speed * SPAWN.minTimeGapSec);
    }

    // Ambient leaves, running dust, oven embers.
    state.leafTimer -= dt;
    if (state.leafTimer <= 0) {
      addLeaf();
      state.leafTimer = 0.35 + rng() * 0.4;
    }
    if (turkey.grounded) {
      state.dustTimer -= dt;
      if (state.dustTimer <= 0) {
        state.particles.push({
          kind: 'dust', x: TURKEY.x + 8, y: FIELD.groundY - 2,
          vx: -60, vy: -25, life: 0.4, maxLife: 0.4, size: 4 + rng() * 3,
        });
        state.dustTimer = 0.14;
      }
    }
    for (const obstacle of state.obstacles) {
      if (obstacle.kind === KIND_OVEN && rng() < 0.3) addEmber(obstacle);
    }

    // Move everything left; drop what has passed.
    for (const obstacle of state.obstacles) obstacle.x -= scroll;
    state.obstacles = state.obstacles.filter((o) => o.x + o.width > -160);

    // Collisions, once per obstacle, skipped while invincible (and in demo mode).
    const box = turkeyBox();
    const invincible = state.time < turkey.invincibleUntil;
    for (const obstacle of state.obstacles) {
      if (demo) break;
      if (!obstacle.active) continue;
      const isPickup = obstacle.kind === KIND_CORN || obstacle.kind === KIND_GOLDEN_CORN || obstacle.kind === KIND_HEART;
      if (obstacle.kind === KIND_KNIFE) {
        if (!invincible && circleHitsBox(knifeBlade(obstacle), box)) {
          obstacle.active = false;
          events |= resolveHit();
        }
        continue;
      }
      if (!boxesOverlap(box, obstacle)) continue;
      if (isPickup) {
        obstacle.active = false;
        if (obstacle.kind === KIND_HEART) {
          state.lives = Math.min(LIVES, state.lives + 1);
          events |= EVENT_HEART;
        } else {
          state.combo = Math.min(3, state.combo + 1);
          const points = (obstacle.kind === KIND_GOLDEN_CORN ? SCORE.goldenCorn : SCORE.corn) * state.combo;
          state.score += points;
          events |= obstacle.kind === KIND_GOLDEN_CORN ? EVENT_GOLDEN : EVENT_CORN;
        }
        continue;
      }
      if (invincible) continue;
      if (obstacle.kind === KIND_MUD) {
        obstacle.active = false;
        state.slowUntil = state.time + 1;
        state.farmerGap = Math.max(0, state.farmerGap - FARMER.mudCloser);
        state.combo = 0;
        events |= EVENT_MUD;
        if (state.farmerGap <= 0) {
          state.over = 'caught';
          events |= EVENT_CAUGHT;
        }
        continue;
      }
      obstacle.active = false;
      events |= resolveHit();
      if (state.over) break;
    }
    state.obstacles = state.obstacles.filter((o) => o.active);

    if (!demo && !state.over && state.distance >= GOAL_DISTANCE) {
      state.over = 'escaped';
      events |= EVENT_ESCAPED;
    }

    stepParticles(dt);
    return events;
  }

  return {
    state,
    reset,
    step,
    knifeBlade,
    stageIndexFor,
  };
}
