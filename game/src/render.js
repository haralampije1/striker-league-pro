// Renderer - Canvas 2D with logical resolution scaling
export const SCREEN_MENU = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_GAMEOVER = 3;

const LOGICAL_WIDTH = 960;
const LOGICAL_HEIGHT = 600;

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.logicalWidth = LOGICAL_WIDTH;
    this.logicalHeight = LOGICAL_HEIGHT;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const scaleX = rect.width / this.logicalWidth;
    const scaleY = rect.height / this.logicalHeight;
    this.scale = Math.min(scaleX, scaleY) * 0.98;
    this.canvas.width = this.logicalWidth * this.scale;
    this.canvas.height = this.logicalHeight * this.scale;
    this.ctx.scale(this.scale, this.scale);
    this.offsetX = (rect.width - this.logicalWidth * this.scale) / 2 / this.scale;
    this.offsetY = (rect.height - this.logicalHeight * this.scale) / 2 / this.scale;
  }

  clear() {
    const { ctx } = this;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.logicalWidth, this.logicalHeight);
    ctx.scale(this.scale, this.scale);
  }

  renderPitch(pitch) {
    const { ctx } = this;
    const { margin, width, height, goalWidth, goalDepth, centerCircleRadius, penaltyArea, penaltySpot } = pitch;

    // Grass pattern
    const stripeHeight = 40;
    for (let y = margin; y < margin + height; y += stripeHeight * 2) {
      ctx.fillStyle = y % (stripeHeight * 4) < stripeHeight * 2 ? '#1a5c2e' : '#154a24';
      ctx.fillRect(margin, y, width, stripeHeight);
    }

    // Outer lines
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.strokeRect(margin, margin, width, height);

    // Center line
    ctx.beginPath();
    ctx.moveTo(margin + width / 2, margin);
    ctx.lineTo(margin + width / 2, margin + height);
    ctx.stroke();

    // Center circle
    ctx.beginPath();
    ctx.arc(margin + width / 2, margin + height / 2, centerCircleRadius, 0, Math.PI * 2);
    ctx.stroke();

    // Center spot
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(margin + width / 2, margin + height / 2, 4, 0, Math.PI * 2);
    ctx.fill();

    // Penalty areas
    for (let side = 0; side < 2; side++) {
      const x = side === 0 ? margin : margin + width - penaltyArea.width;
      ctx.strokeRect(x, margin + (height - penaltyArea.height) / 2, penaltyArea.width, penaltyArea.height);

      // Goal area
      const gaWidth = 50, gaHeight = 150;
      const gax = side === 0 ? margin : margin + width - gaWidth;
      ctx.strokeRect(gax, margin + (height - gaHeight) / 2, gaWidth, gaHeight);

      // Penalty spot
      const psX = side === 0 ? margin + penaltySpot : margin + width - penaltySpot;
      ctx.beginPath();
      ctx.arc(psX, margin + height / 2, 4, 0, Math.PI * 2);
      ctx.fill();

      // Penalty arc
      ctx.beginPath();
      const arcX = side === 0 ? margin + penaltySpot : margin + width - penaltySpot;
      ctx.arc(arcX, margin + height / 2, 9.15, -0.5 * Math.PI, 0.5 * Math.PI);
      if (side === 1) ctx.arc(arcX, margin + height / 2, 9.15, 0.5 * Math.PI, 1.5 * Math.PI);
      ctx.stroke();
    }

    // Goals
    ctx.fillStyle = '#ffffff';
    for (let side = 0; side < 2; side++) {
      const gx = side === 0 ? margin - goalDepth : margin + width;
      const gy = margin + (height - goalWidth) / 2;
      ctx.fillRect(gx, gy, goalDepth, goalWidth);

      // Net pattern
      ctx.strokeStyle = 'rgba(255,255,255,0.3)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 6; i++) {
        const nx = gx + (i / 5) * goalDepth;
        ctx.beginPath();
        ctx.moveTo(nx, gy);
        ctx.lineTo(nx, gy + goalWidth);
        ctx.stroke();
      }
      for (let i = 0; i < 4; i++) {
        const ny = gy + (i / 3) * goalWidth;
        ctx.beginPath();
        ctx.moveTo(gx, ny);
        ctx.lineTo(gx + goalDepth, ny);
        ctx.stroke();
      }
    }

    // Corner arcs
    ctx.lineWidth = 3;
    for (let cx of [margin, margin + width]) {
      for (let cy of [margin, margin + height]) {
        ctx.beginPath();
        let sa, ea;
        if (cx === margin && cy === margin) { sa = 0; ea = Math.PI / 2; }
        else if (cx === margin + width && cy === margin) { sa = Math.PI / 2; ea = Math.PI; }
        else if (cx === margin + width && cy === margin + height) { sa = Math.PI; ea = 1.5 * Math.PI; }
        else { sa = 1.5 * Math.PI; ea = 2 * Math.PI; }
        ctx.arc(cx, cy, 10, sa, ea);
        ctx.stroke();
      }
    }
  }

  renderBall(ball, pitch) {
    const { ctx } = this;
    const r = 10;

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath();
    ctx.ellipse(ball.x + 2, ball.y + 4, r * 0.8, r * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ball body
    const grad = ctx.createRadialGradient(ball.x - 2, ball.y - 2, 0, ball.x, ball.y, r);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(1, '#cccccc');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, r, 0, Math.PI * 2);
    ctx.fill();

    // Ball pattern (pentagons)
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      const x1 = ball.x + Math.cos(a) * r * 0.6;
      const y1 = ball.y + Math.sin(a) * r * 0.6;
      const x2 = ball.x + Math.cos(a + Math.PI / 5) * r * 0.6;
      const y2 = ball.y + Math.sin(a + Math.PI / 5) * r * 0.6;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
  }

  renderPlayer(player, pitch, isControlled) {
    const { ctx } = this;
    const r = 16;
    const team = player.team === 'home' ? { main: '#0066ff', light: '#4da6ff', dark: '#0044aa' }
                                       : { main: '#ff3300', light: '#ff6b4d', dark: '#cc2600' };

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(player.x + 2, player.y + 5, r * 0.7, r * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();

    // Body
    const grad = ctx.createRadialGradient(player.x - 3, player.y - 5, 0, player.x, player.y, r);
    grad.addColorStop(0, team.light);
    grad.addColorStop(0.5, team.main);
    grad.addColorStop(1, team.dark);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(player.x, player.y, r, 0, Math.PI * 2);
    ctx.fill();

    // Number
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(player.id), player.x, player.y + 1);

    // Direction indicator
    const dx = Math.cos(player.angle) * (r + 4);
    const dy = Math.sin(player.angle) * (r + 4);
    ctx.strokeStyle = '#ffff00';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(player.x, player.y);
    ctx.lineTo(player.x + dx, player.y + dy);
    ctx.stroke();

    // Controlled indicator
    if (isControlled) {
      ctx.strokeStyle = '#ffff00';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(player.x, player.y, r + 6, 0, Math.PI * 2);
      ctx.stroke();

      // Pulsing ring
      const pulse = (Math.sin(Date.now() / 100) + 1) / 2 * 4;
      ctx.strokeStyle = 'rgba(255,255,0,0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(player.x, player.y, r + 8 + pulse, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Stamina bar
    if (isControlled) {
      const bw = 40, bh = 4;
      const bx = player.x - bw / 2;
      const by = player.y - r - 14;
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = player.stamina > 30 ? '#00ff00' : '#ff3300';
      ctx.fillRect(bx, by, bw * player.stamina / 100, bh);
    }
  }

  renderUI(state, pitch) {
    const { ctx } = this;
    const { homeTeam, awayTeam, timeLeft, half, controlledPlayer } = state;

    // Top bar
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(0, 0, this.logicalWidth, 60);

    // Scores
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(`${homeTeam.score} - ${awayTeam.score}`, this.logicalWidth / 2, 42);

    // Team names
    ctx.font = '14px Arial';
    ctx.fillStyle = homeTeam.color;
    ctx.textAlign = 'left';
    ctx.fillText(homeTeam.short, 30, 25);
    ctx.fillStyle = awayTeam.color;
    ctx.textAlign = 'right';
    ctx.fillText(awayTeam.short, this.logicalWidth - 30, 25);

    // Time
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px Arial';
    ctx.textAlign = 'center';
    const mins = Math.floor(timeLeft / 60);
    const secs = Math.floor(timeLeft % 60);
    ctx.fillText(`${mins}:${secs.toString().padStart(2, '0')}`, this.logicalWidth / 2, 42);

    // Half indicator
    ctx.font = '12px Arial';
    ctx.fillStyle = '#aaaaaa';
    ctx.fillText(`H${half}`, this.logicalWidth / 2, 56);

    // Controlled player indicator
    if (controlledPlayer) {
      ctx.fillStyle = controlledPlayer.team === 'home' ? '#0066ff' : '#ff3300';
      ctx.font = '11px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(`⚽ ${controlledPlayer.id}`, controlledPlayer.x, controlledPlayer.y - 30);
    }
  }

  renderMenu(title, options, selection) {
    const { ctx } = this;
    const w = this.logicalWidth, h = this.logicalHeight;

    // Background gradient
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#0d2a15');
    grad.addColorStop(0.5, '#1a5c2e');
    grad.addColorStop(1, '#0d2a15');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Decorative soccer balls
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    for (let i = 0; i < 8; i++) {
      const x = (i % 4) * w / 4 + w / 8;
      const y = Math.floor(i / 4) * h / 2 + h / 4;
      ctx.beginPath();
      ctx.arc(x, y, 60, 0, Math.PI * 2);
      ctx.fill();
    }

    // Title
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 48px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, w / 2, h / 3);

    // Subtitle
    ctx.font = '16px Arial';
    ctx.fillStyle = '#aaaaaa';
    ctx.fillText('A Striker League Pro Production', w / 2, h / 3 + 50);

    // Options
    ctx.font = 'bold 24px Arial';
    const startY = h / 2;
    for (let i = 0; i < options.length; i++) {
      const y = startY + i * 50;
      if (i === selection) {
        ctx.fillStyle = '#ffff00';
        ctx.fillText('▶ ' + options[i], w / 2, y);
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.fillText('  ' + options[i], w / 2, y);
      }
    }

    // Controls hint
    ctx.font = '13px Arial';
    ctx.fillStyle = '#666666';
    ctx.fillText('↑↓ Navigate  •  Space/Enter Select  •  Gamepad Supported', w / 2, h - 40);
  }

  renderPauseOverlay() {
    const { ctx } = this;
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(0, 0, this.logicalWidth, this.logicalHeight);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 36px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PAUSED', this.logicalWidth / 2, this.logicalHeight / 2 - 20);
    ctx.font = '16px Arial';
    ctx.fillStyle = '#aaaaaa';
    ctx.fillText('Press Space, Enter, or Start to Resume', this.logicalWidth / 2, this.logicalHeight / 2 + 30);
  }

  renderGameOver(winner, homeScore, awayScore) {
    const { ctx } = this;
    const w = this.logicalWidth, h = this.logicalHeight;

    ctx.fillStyle = 'rgba(0,0,0,0.85)';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 48px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (winner === 'home') {
      ctx.fillStyle = '#0066ff';
      ctx.fillText('STRIKERS WIN!', w / 2, h / 2 - 40);
    } else if (winner === 'away') {
      ctx.fillStyle = '#ff3300';
      ctx.fillText('UNITED WINS!', w / 2, h / 2 - 40);
    } else {
      ctx.fillText('DRAW!', w / 2, h / 2 - 40);
    }

    ctx.fillStyle = '#ffffff';
    ctx.font = '28px Arial';
    ctx.fillText(`${homeScore} - ${awayScore}`, w / 2, h / 2 + 20);

    ctx.font = '14px Arial';
    ctx.fillStyle = '#aaaaaa';
    ctx.fillText('Press Space or Click to Return to Menu', w / 2, h / 2 + 70);
  }
}