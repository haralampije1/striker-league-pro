// Striker League Pro - Main game loop
import { CONFIG } from './config.js';
import { createInput } from './input.js';
import { audio } from './audio.js';
import { createWorld, STEP, EVENT_HIT, EVENT_OVER } from './world.js';
import { Renderer, SCREEN_MENU, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_GAMEOVER } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld();
const renderer = new Renderer(canvas);

// Expose for entities
window.gameInput = null;
window.gameAudio = audio;

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem('strikerLeagueBest') ?? '0', 10) || 0;
  } catch { return 0; }
}

function saveBest(value) {
  try { window.localStorage.setItem('strikerLeagueBest', String(value)); } catch {}
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  window.gameInput = input;

  let screen = SCREEN_MENU;
  let menuSelection = 0;
  const menuOptions = ['Start Match', 'Audio: On', 'Quit'];

  let accumulator = 0;
  let last = performance.now();
  let best = readBest();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce(`Kickoff! ${CONFIG.match.duration / 60} min halves.`);
    audio.play('whistle');
  }

  function endGame() {
    screen = SCREEN_GAMEOVER;
    const { homeTeam, awayTeam } = world.state;
    if (homeTeam.score > best) {
      best = homeTeam.score;
      saveBest(best);
    }
    announce(`Final: ${homeTeam.score} - ${awayTeam.score}. Best: ${best}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & 512 && (screen === SCREEN_MENU || screen === SCREEN_GAMEOVER)) startGame();
    else if (actions & 256 && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (256 | 512) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function step() {
    const events = world.step(STEP, input.direction(), false);
    if (events & EVENT_OVER) endGame();
    else if (events & EVENT_HIT) {
      const { homeTeam, awayTeam } = world.state;
      announce(`GOAL! ${homeTeam.score} - ${awayTeam.score}`);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    input.update();

    handleActions();

    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }

    renderer.draw(world.state, screen, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Striker League Pro. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();