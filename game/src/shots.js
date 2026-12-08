// Shot staging for screenshots
import { CONFIG } from './config.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';

export function stageShot(name, world) {
  const { state } = world;
  const { homeTeam, awayTeam, ball } = state;

  switch (name) {
    case 'start': {
      // Kickoff formation
      ball.x = CONFIG.pitch.margin + CONFIG.pitch.width / 2;
      ball.y = CONFIG.pitch.margin + CONFIG.pitch.height / 2;
      ball.vx = 0; ball.vy = 0;
      for (const p of homeTeam.players) p.reset(CONFIG.pitch);
      for (const p of awayTeam.players) p.reset(CONFIG.pitch);
      state.timeLeft = CONFIG.match.duration;
      state.half = 1;
      state.controlledPlayer = homeTeam.getControlled();
      return { screen: 1, best: Math.max(homeTeam.score, awayTeam.score) };
    }
    case 'play': {
      // Mid-game action
      ball.x = CONFIG.pitch.margin + CONFIG.pitch.width * 0.6;
      ball.y = CONFIG.pitch.margin + CONFIG.pitch.height / 2 + 50;
      ball.vx = -80; ball.vy = 30;
      homeTeam.score = 1; awayTeam.score = 0;
      state.timeLeft = 90;
      state.half = 2;
      state.controlledPlayer = homeTeam.getControlled();
      return { screen: 1, best: Math.max(homeTeam.score, awayTeam.score) };
    }
    case 'end': {
      // Game over
      homeTeam.score = 2; awayTeam.score = 1;
      state.timeLeft = 0;
      state.half = 2;
      return { screen: 3, best: Math.max(homeTeam.score, awayTeam.score) };
    }
  }
  return { screen: 1, best: 0 };
}