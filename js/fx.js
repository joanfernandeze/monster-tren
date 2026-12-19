// Sistema de partículas sencillo: chispas, trozos, confeti, gotas.
import { starPath } from './draw.js';

export function createFx() {
  let parts = [];
  return {
    burst(x, y, opts = {}) {
      const {
        count = 12, colors = ['#ffffff'], speed = 300, gravity = 900, life = 0.8,
        size = 10, shape = 'circle', up = 0, dx = 0,
      } = opts;
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const v = speed * (0.4 + Math.random() * 0.6);
        parts.push({
          x, y,
          vx: Math.cos(a) * v + dx,
          vy: Math.sin(a) * v - up,
          g: gravity, life, max: life,
          size: size * (0.6 + Math.random() * 0.8),
          color: colors[i % colors.length],
          shape,
          rot: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 10,
        });
      }
    },
    confetti(W, count = 80) {
      const colors = ['#e53935', '#fdd835', '#43a047', '#1e88e5', '#8e24aa', '#fb8c00'];
      for (let i = 0; i < count; i++) {
        parts.push({
          x: Math.random() * W, y: -20 - Math.random() * 300,
          vx: (Math.random() - 0.5) * 140, vy: 120 + Math.random() * 160,
          g: 100, life: 3.5, max: 3.5, size: 16,
          color: colors[i % colors.length], shape: 'rect',
          rot: Math.random() * Math.PI * 2, vr: (Math.random() - 0.5) * 12,
        });
      }
    },
    update(dt) {
      for (const p of parts) {
        p.life -= dt;
        p.vy += p.g * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
      }
      parts = parts.filter((p) => p.life > 0);
    },
    draw(ctx, ox = 0, oy = 0) {
      for (const p of parts) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, p.life / (p.max * 0.3));
        ctx.translate(p.x + ox, p.y + oy);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.shape === 'rect') {
          ctx.fillRect(-p.size / 2, -p.size / 3, p.size, (p.size * 2) / 3);
        } else if (p.shape === 'star') {
          starPath(ctx, 0, 0, p.size / 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    },
    clear() {
      parts = [];
    },
    get count() {
      return parts.length;
    },
  };
}
