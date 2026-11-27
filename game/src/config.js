// Tuning for Turkey Trot: one screen of numbers, so a play-tester can retune the
// whole game without touching the world or the renderer.
export const STEP = 1 / 60;
export const FIELD = { width: 960, height: 540, groundY: 470 };
export const GOAL_DISTANCE = 1500; // metres to the forest: reaching it means ESCAPED.
export const PX_PER_METRE = 12;
export const LIVES = 3;
export const BEST_KEY = 'turkey-trot-best';

export const TURKEY = {
  x: 170,
  width: 56,
  height: 62,
  duckHeight: 38,
  jumpVelocity: -1000,
  gravity: 2200,
};

export const FARMER = {
  width: 62,
  height: 96,
  startGap: 110, // pixels behind the turkey; a hit pulls him 55 px closer.
  hitCloser: 45,
  recoverPerSec: 12, // clean running wins the gap back, so one mistake is not a sentence
  mudCloser: 25,
  cornPushBack: 6,
  maxGap: 150,
};

/** The run crosses three stages; each one recolours the scene and raises the heat. */
export const STAGES = [
  {
    name: 'The Farmyard',
    from: 0,
    skyTop: '#f2a541',
    skyBottom: '#fdeec7',
    sun: '#fff3b0',
    ground: '#8a6b3d',
    groundTop: '#b98d4f',
    silhouette: '#7c4a21',
  },
  {
    name: 'The Barn',
    from: 500,
    skyTop: '#c96f3b',
    skyBottom: '#f6d9a0',
    sun: '#ffd98a',
    ground: '#6e4a2f',
    groundTop: '#96683f',
    silhouette: '#542a12',
  },
  {
    name: 'The Kitchen',
    from: 1000,
    skyTop: '#a33d2a',
    skyBottom: '#f2b06e',
    sun: '#ffe1a1',
    ground: '#5d3a28',
    groundTop: '#7d5238',
    silhouette: '#3d1c0e',
  },
];

export const SCORE = { perMetre: 1, corn: 50, goldenCorn: 150 };
export const SPAWN = {
  minGapPx: 300, // tightest gap between obstacles, at top speed
  maxGapPx: 560, // loosest gap, at the start
  minTimeGapSec: 0.9, // never spawn closer in time than a jump allows
};
