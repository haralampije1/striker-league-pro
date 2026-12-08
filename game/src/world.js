// World - Game state management
import { CONFIG } from './config.js';
import { createRandom } from './random.js';
import { Ball, Team } from './entities.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const STEP = 1 / 60;

export function createWorld(random) {
  const pitch = {
    margin: CONFIG.pitch.margin,
    width: CONFIG.pitch.width,
    height: CONFIG.pitch.height,
    goalWidth: CONFIG.pitch.goalWidth,
    goalDepth: CONFIG.pitch.goalDepth,
  };

  const centerX = pitch.margin + pitch.width / 2;
  const centerY = pitch.margin + pitch.height / 2;

  const homeTeam = new Team('home', pitch);
  const awayTeam = new Team('away', pitch);
  const ball = new Ball(centerX, centerY);

  const state = {
    homeTeam,
    awayTeam,
    ball,
    pitch,
    score: { home: 0, away: 0 },
    timeLeft: CONFIG.match.duration,
    half: 1,
    controlledPlayer: homeTeam.getControlled(),
  };

  function reset() {
    ball.reset(centerX, centerY);
    homeTeam.reset(pitch);
    awayTeam.reset(pitch);
    state.score.home = 0;
    state.score.away = 0;
    state.timeLeft = CONFIG.match.duration;
    state.half = 1;
    state.controlledPlayer = homeTeam.getControlled();
  }

  function step(dt, inputDir, isTitleScreen) {
    let events = 0;

    if (!isTitleScreen) {
      const allPlayers = [...homeTeam.players, ...awayTeam.players];

      // Update teams
      homeTeam.update(dt, ball, pitch, allPlayers);
      awayTeam.update(dt, ball, pitch, allPlayers);

      // Update ball
      const goalResult = ball.update(dt, pitch);

      if (goalResult === 'home_goal') {
        state.score.home++;
        events |= EVENT_HIT;
        resetBall();
      } else if (goalResult === 'away_goal') {
        state.score.away++;
        events |= EVENT_HIT;
        resetBall();
      }

      // Update time
      state.timeLeft = Math.max(0, state.timeLeft - dt);
      if (state.timeLeft <= 0) {
        if (state.half === 1) {
          switchHalf();
        } else {
          events |= EVENT_OVER;
        }
      }
    } else {
      // Title screen - just animate ball gently
      ball.x += Math.sin(Date.now() / 1000) * 0.5;
      ball.y += Math.cos(Date.now() / 1000) * 0.3;
    }

    state.controlledPlayer = homeTeam.getControlled();
    return events;
  }

  function resetBall() {
    ball.reset(centerX, centerY);
    homeTeam.reset(pitch);
    awayTeam.reset(pitch);
  }

  function switchHalf() {
    state.half = 2;
    state.timeLeft = CONFIG.match.duration;
    resetBall();
  }

  return { state, reset, step };
}