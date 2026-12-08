// Entities - Ball, Player, Team
import { CONFIG } from './config.js';
import { createRandom } from './random.js';

export class Ball {
  constructor(x, y) {
    this.reset(x, y);
  }
  reset(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.owner = null;
    this.lastTouch = null;
  }
  update(dt, pitch) {
    // Apply friction
    this.vx *= CONFIG.ball.friction;
    this.vy *= CONFIG.ball.friction;

    // Update position
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Pitch boundaries with bounce
    const left = pitch.margin + CONFIG.ball.radius;
    const right = pitch.margin + pitch.width - CONFIG.ball.radius;
    const top = pitch.margin + CONFIG.ball.radius;
    const bottom = pitch.margin + pitch.height - CONFIG.ball.radius;

    let goalResult = null;

    // Check goals (center of goal line)
    const goalTop = pitch.margin + pitch.height / 2 - CONFIG.pitch.goalWidth / 2;
    const goalBottom = pitch.margin + pitch.height / 2 + CONFIG.pitch.goalWidth / 2;

    // Left goal (away scores)
    if (this.x - CONFIG.ball.radius < pitch.margin) {
      if (this.y > goalTop && this.y < goalBottom) {
        goalResult = 'away_goal';
      } else {
        // Bounce off post/goal line
        this.x = left;
        this.vx *= -CONFIG.ball.restitution;
      }
    }
    // Right goal (home scores)
    if (this.x + CONFIG.ball.radius > pitch.margin + pitch.width) {
      if (this.y > goalTop && this.y < goalBottom) {
        goalResult = 'home_goal';
      } else {
        this.x = right;
        this.vx *= -CONFIG.ball.restitution;
      }
    }

    // Top/bottom bounce
    if (this.y < top) { this.y = top; this.vy *= -CONFIG.ball.restitution; }
    if (this.y > bottom) { this.y = bottom; this.vy *= -CONFIG.ball.restitution; }

    // Max speed
    const speed = Math.hypot(this.vx, this.vy);
    if (speed > CONFIG.ball.maxSpeed) {
      this.vx = this.vx / speed * CONFIG.ball.maxSpeed;
      this.vy = this.vy / speed * CONFIG.ball.maxSpeed;
    }

    return goalResult;
  }
  kick(vx, vy, player) {
    this.vx = vx;
    this.vy = vy;
    this.owner = player;
    this.lastTouch = player.team;
  }
}

export class Player {
  constructor(id, team, role, x, y) {
    this.id = id;
    this.team = team;
    this.role = role; // 'GK', 'DF', 'MF', 'FW'
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.angle = 0;
    this.targetAngle = 0;
    this.isControlled = false;
    this.kickCooldown = 0;
    this.tackleCooldown = 0;
    this.stamina = 100;
    this.homeX = x;
    this.homeY = y;
    this.state = 'idle'; // idle, chase, intercept, support, defend, shoot
    this.targetX = x;
    this.targetY = y;
  }

  distanceTo(ball) {
    return Math.hypot(this.x - ball.x, this.y - ball.y);
  }

  angleTo(ball) {
    return Math.atan2(ball.y - this.y, ball.x - this.x);
  }

  update(dt, ball, pitch, allPlayers) {
    // Update cooldowns
    this.kickCooldown = Math.max(0, this.kickCooldown - dt);
    this.tackleCooldown = Math.max(0, this.tackleCooldown - dt);

    // Stamina
    const speed = Math.hypot(this.vx, this.vy);
    if (speed > CONFIG.player.maxSpeed * 0.7) this.stamina = Math.max(0, this.stamina - dt * 15);
    else this.stamina = Math.min(100, this.stamina + dt * 8);

    // AI or human control
    if (this.isControlled) {
      this.updateHuman(dt, ball, pitch);
    } else {
      this.updateAI(dt, ball, pitch, allPlayers);
    }

    // Apply movement
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Keep on pitch
    const margin = pitch.margin + CONFIG.player.radius;
    this.x = Math.max(margin, Math.min(pitch.margin + pitch.width - CONFIG.player.radius, this.x));
    this.y = Math.max(margin, Math.min(pitch.margin + pitch.height - CONFIG.player.radius, this.y));

    // Ball interaction
    if (this.distanceTo(ball) < CONFIG.player.radius + CONFIG.ball.radius + 2 && ball.owner !== this) {
      this.attemptIntercept(ball);
    }
  }

  updateHuman(dt, ball, pitch) {
    const input = window.gameInput;
    if (!input) return;

    const dir = input.direction();
    const accel = input.isDown(32) ? CONFIG.player.acceleration * 1.5 : CONFIG.player.acceleration; // sprint

    if (dir.x !== 0 || dir.y !== 0) {
      this.targetAngle = Math.atan2(dir.y, dir.x);
      this.vx += Math.cos(this.targetAngle) * accel * dt;
      this.vy += Math.sin(this.targetAngle) * accel * dt;
    }

    // Turn towards target angle smoothly
    let diff = this.targetAngle - this.angle;
    while (diff > Math.PI) diff -= 2 * Math.PI;
    while (diff < -Math.PI) diff += 2 * Math.PI;
    this.angle += Math.max(-CONFIG.player.turnSpeed * dt, Math.min(CONFIG.player.turnSpeed * dt, diff));

    // Kick
    if (input.isPressed(16) && this.kickCooldown <= 0 && this.distanceTo(ball) < CONFIG.player.radius + CONFIG.ball.radius + 8) {
      this.kickBall(ball, CONFIG.player.kickPower);
    }
    // Pass
    if (input.isPressed(32) && this.kickCooldown <= 0 && this.distanceTo(ball) < CONFIG.player.radius + CONFIG.ball.radius + 8) {
      this.kickBall(ball, CONFIG.player.kickPower * 0.7);
    }
    // Switch
    if (input.isPressed(128)) {
      window.requestPlayerSwitch(this.team);
    }
    // Tackle
    if (input.isPressed(64) && this.tackleCooldown <= 0) {
      this.attemptTackle(ball);
    }
  }

  updateAI(dt, ball, pitch, allPlayers) {
    const cfg = CONFIG.ai;
    const isHome = this.team === 'home';
    const goalX = isHome ? pitch.margin + pitch.width : pitch.margin;
    const ourGoalX = isHome ? pitch.margin : pitch.margin + pitch.width;

    // Determine role-based behavior
    const distToBall = this.distanceTo(ball);
    const ballAngle = this.angleTo(ball);

    // State machine
    if (ball.owner && ball.owner.team === this.team) {
      this.state = this.role === 'GK' ? 'defend' : 'support';
    } else if (ball.owner && ball.owner.team !== this.team) {
      this.state = 'defend';
    } else if (distToBall < cfg.defendDistance) {
      this.state = 'chase';
    } else {
      this.state = this.role === 'FW' ? 'attack' : (this.role === 'MF' ? 'support' : 'defend');
    }

    // Set target based on state
    switch (this.state) {
      case 'chase':
      case 'intercept':
        this.targetX = ball.x;
        this.targetY = ball.y;
        break;
      case 'support':
        if (ball.owner && ball.owner.team === this.team) {
          // Support the ball carrier
          const carrier = ball.owner;
          const angle = Math.atan2(carrier.y - ball.y, carrier.x - ball.x);
          this.targetX = carrier.x + Math.cos(angle) * cfg.supportDistance;
          this.targetY = carrier.y + Math.sin(angle) * cfg.supportDistance;
        } else {
          this.targetX = this.homeX;
          this.targetY = this.homeY;
        }
        break;
      case 'attack':
        this.targetX = goalX - (isHome ? 80 : -80);
        this.targetY = pitch.margin + pitch.height / 2 + (Math.random() - 0.5) * 100;
        break;
      case 'defend':
        this.targetX = ourGoalX + (isHome ? 100 : -100);
        this.targetY = pitch.margin + pitch.height / 2;
        break;
      default:
        this.targetX = this.homeX;
        this.targetY = this.homeY;
    }

    // Add noise to target
    this.targetX += (Math.random() - 0.5) * cfg.positionNoise;
    this.targetY += (Math.random() - 0.5) * cfg.positionNoise;

    // Move towards target
    const dx = this.targetX - this.x;
    const dy = this.targetY - this.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 5) {
      this.targetAngle = Math.atan2(dy, dx);
      const speed = this.role === 'FW' ? 1.1 : 1.0;
      this.vx += Math.cos(this.targetAngle) * CONFIG.player.acceleration * speed * dt;
      this.vy += Math.sin(this.targetAngle) * CONFIG.player.acceleration * speed * dt;
    }

    // Turn towards movement
    if (this.vx !== 0 || this.vy !== 0) {
      const moveAngle = Math.atan2(this.vy, this.vx);
      let diff = moveAngle - this.angle;
      while (diff > Math.PI) diff -= 2 * Math.PI;
      while (diff < -Math.PI) diff += 2 * Math.PI;
      this.angle += Math.max(-CONFIG.player.turnSpeed * dt, Math.min(CONFIG.player.turnSpeed * dt, diff));
    }

    // Shooting logic
    if (this.state === 'attack' && ball.owner === this && this.kickCooldown <= 0) {
      const distToGoal = Math.abs(goalX - this.x);
      const angleToGoal = Math.abs(Math.atan2(pitch.margin + pitch.height / 2 - this.y, goalX - this.x));
      if (distToGoal < 250 && angleToGoal < 0.8 && Math.random() < cfg.shootThreshold) {
        this.kickBall(ball, CONFIG.player.kickPower * (1.2 + Math.random() * 0.3));
      }
    }

    // Passing logic
    if (ball.owner === this && this.kickCooldown <= 0) {
      const teammates = allPlayers.filter(p => p.team === this.team && p !== this);
      const forwardTeammates = teammates.filter(p => isHome ? p.x > this.x : p.x < this.x);
      if (forwardTeammates.length > 0 && Math.random() < cfg.passThreshold) {
        const target = forwardTeammates[Math.floor(Math.random() * forwardTeammates.length)];
        const tx = target.x + target.vx * 0.5;
        const ty = target.y + target.vy * 0.5;
        const px = tx - this.x;
        const py = ty - this.y;
        const pdist = Math.hypot(px, py);
        if (pdist > 40 && pdist < 200) {
          this.kickBall(ball, CONFIG.player.kickPower * 0.7, px / pdist, py / pdist);
        }
      }
    }

    // Limit speed
    const maxSpd = CONFIG.player.maxSpeed * (this.stamina / 100);
    const spd = Math.hypot(this.vx, this.vy);
    if (spd > maxSpd) {
      this.vx = this.vx / spd * maxSpd;
      this.vy = this.vy / spd * maxSpd;
    }
  }

  kickBall(ball, power, dx = null, dy = null) {
    if (dx === null) {
      dx = Math.cos(this.angle);
      dy = Math.sin(this.angle);
    }
    ball.kick(dx * power, dy * power, this);
    this.kickCooldown = CONFIG.player.kickCooldown;
    window.gameAudio?.play(this.distanceTo(ball) < 30 ? 'kick' : 'pass');
  }

  attemptIntercept(ball) {
    if (ball.owner) return;
    const relVx = ball.vx - this.vx;
    const relVy = ball.vy - this.vy;
    if (Math.hypot(relVx, relVy) < 50) {
      ball.kick(-relVx * 0.5, -relVy * 0.5, this);
    }
  }

  attemptTackle(ball) {
    if (this.distanceTo(ball) < CONFIG.player.tackleRange && !ball.owner) {
      ball.vx *= 0.3;
      ball.vy *= 0.3;
      this.tackleCooldown = CONFIG.player.tackleCooldown;
      window.gameAudio?.play('tackle');
    }
  }

  reset(pitch) {
    this.x = this.homeX;
    this.y = this.homeY;
    this.vx = 0;
    this.vy = 0;
    this.stamina = 100;
  }
}

export class Team {
  constructor(side, pitch) {
    this.side = side; // 'home' or 'away'
    this.name = CONFIG.teams[side].name;
    this.short = CONFIG.teams[side].short;
    this.color = CONFIG.colors[side];
    this.lightColor = CONFIG.colors[side + 'Light'];
    this.darkColor = CONFIG.colors[side + 'Dark'];
    this.score = 0;
    this.players = [];
    this.controlledIndex = 0;
    this.formation = CONFIG.teams[side].formation;
    this.createPlayers(pitch);
  }

  createPlayers(pitch) {
    const isHome = this.side === 'home';
    const gkX = isHome ? pitch.margin + 30 : pitch.margin + pitch.width - 30;
    const gkY = pitch.margin + pitch.height / 2;
    this.players.push(new Player(0, this.side, 'GK', gkX, gkY));

    const [def, mid, fwd] = this.formation.slice(1);
    const positions = this.getFormationPositions(pitch, def, mid, fwd, isHome);
    let idx = 1;
    for (const pos of positions) {
      let role = 'MF';
      if (idx <= def) role = 'DF';
      else if (idx <= def + mid) role = 'MF';
      else role = 'FW';
      this.players.push(new Player(idx++, this.side, role, pos.x, pos.y));
    }
    this.players[1].isControlled = true;
    this.controlledIndex = 1;
  }

  getFormationPositions(pitch, def, mid, fwd, isHome) {
    const positions = [];
    const width = pitch.width;
    const height = pitch.height;
    const margin = pitch.margin;

    // Defenders
    for (let i = 0; i < def; i++) {
      const x = isHome ? margin + 80 + i * 20 : margin + width - 80 - i * 20;
      const y = margin + height / 2 + (i - (def - 1) / 2) * (height / (def + 1));
      positions.push({ x, y });
    }
    // Midfielders
    for (let i = 0; i < mid; i++) {
      const x = isHome ? margin + width * 0.4 : margin + width * 0.6;
      const y = margin + height / 2 + (i - (mid - 1) / 2) * (height / (mid + 1));
      positions.push({ x, y });
    }
    // Forwards
    for (let i = 0; i < fwd; i++) {
      const x = isHome ? margin + width - 100 : margin + 100;
      const y = margin + height / 2 + (i - (fwd - 1) / 2) * (height / (fwd + 1));
      positions.push({ x, y });
    }
    return positions;
  }

  getControlled() {
    return this.players[this.controlledIndex];
  }

  switchControl() {
    this.players[this.controlledIndex].isControlled = false;
    // Find closest to ball (or next in line)
    this.controlledIndex = (this.controlledIndex + 1) % this.players.length;
    if (this.controlledIndex === 0) this.controlledIndex = 1; // Skip GK
    this.players[this.controlledIndex].isControlled = true;
  }

  update(dt, ball, pitch, allPlayers) {
    for (const p of this.players) p.update(dt, ball, pitch, allPlayers);
  }

  reset(pitch) {
    this.createPlayers(pitch);
  }
}