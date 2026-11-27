// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot, so the frame is what a short game really looks like and the same
// seed always gives the same frame.
import { FIELD, STEP, TURKEY } from './config.js';
import { createSeededRandom } from './random.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

/**
 * Steer the turkey: jump for anything jumpable in the way, duck under a low
 * swinging knife. `skill` 1 plays well; `skill` 0 jumps late and never ducks,
 * so it is caught out once the knives speed up, as a hurried player is.
 */
export function autopilot(state, world, skill, rng) {
  const turkey = state.turkey;
  const box = { x: TURKEY.x, y: turkey.y - TURKEY.height, width: TURKEY.width, height: TURKEY.height };
  let nearest = null;
  let nearestDistance = Infinity;
  for (const obstacle of state.obstacles) {
    if (!obstacle.active) continue;
    const distance = obstacle.x - (TURKEY.x + TURKEY.width);
    if (distance >= -40 && distance < nearestDistance) {
      nearest = obstacle;
      nearestDistance = distance;
    }
  }
  if (!nearest) return { jump: false, duck: false };
  const timeToReach = nearestDistance / Math.max(1, state.speed);
  const jumpLead = skill >= 1 ? 0.4 : 0.05;
  const duckLead = 0.45;

  if (nearest.kind === 'knife') {
    const blade = world.knifeBlade(nearest);
    const bladeLow = blade.y > FIELD.groundY - 110;
    const bladeNear = Math.abs(blade.x - (TURKEY.x + TURKEY.width / 2)) < 130;
    if (skill >= 1 && bladeLow && bladeNear) return { jump: false, duck: true };
    return { jump: false, duck: false };
  }
  if (nearest.kind === 'mud' || nearest.kind === 'corn' || nearest.kind === 'golden' || nearest.kind === 'heart') {
    // Mud is jumped over when it is close; pickups are simply run into.
    if (nearest.kind === 'mud' && turkey.grounded && timeToReach < 0.3) return { jump: true, duck: false };
    return { jump: false, duck: false };
  }
  if (turkey.grounded && timeToReach < jumpLead) return { jump: true, duck: false };
  return { jump: false, duck: false };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start)
 * and return the screen to draw over it.
 */
export function stageShot(name, world, seed) {
  world.reset();
  const state = world.state;
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      world.step(STEP, { jump: false, duck: false }, true);
    }
    return { screen: 'title' };
  }
  const rng = createSeededRandom((seed >>> 0) ^ 0x9e3779b9);
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const skill = name === 'end' ? 0 : 1;
  for (let index = 0; index < limit / STEP; index += 1) {
    if (state.over) break;
    const control = autopilot(state, world, skill, rng);
    world.step(STEP, control);
  }
  if (state.over === 'escaped') return { screen: 'escaped' };
  if (state.over === 'caught') return { screen: 'caught' };
  return { screen: 'play' };
}
