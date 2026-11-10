"use client";

import { useEffect, useRef } from 'react';

const TAU = Math.PI * 2;
const LIMIT = 180;
const COLORS = { slash: '#f1d7a0', heavy: '#ffc07d', wind: '#b9e2dd', burn: '#f3a15e', block: '#a4d7b8', heal: '#c0e2a0', enemy: '#df9a81', victory: '#f3d69b', reward: '#e8ce94', defeat: '#9baea0', draw: '#d7c28c' };
const random = (a, b) => a + Math.random() * (b - a);
const easeOut = p => 1 - (1 - p) ** 3;
const finitePoint = (point, fallback) => ({ x: Number.isFinite(point?.x) ? point.x : fallback.x, y: Number.isFinite(point?.y) ? point.y : fallback.y });

function buildEffect(event, width, height, reduced) {
  const kind = event.kind || 'slash';
  const color = event.color || COLORS[kind] || COLORS.slash;
  const source = finitePoint(event.source, { x: width * .28, y: height * .4 });
  const target = finitePoint(event.target, { x: width * .72, y: height * .4 });
  const origin = ['block', 'heal', 'victory', 'reward', 'defeat', 'draw'].includes(kind) ? (event.target ? target : source) : target;
  const particles = [];
  const add = (type, values = {}) => particles.push({ type, x: origin.x, y: origin.y, color, life: 700, delay: 0, ...values });
  const scale = Math.min(1.15, Math.max(.65, width / 1200));
  const sparks = (count, force, delay = 0) => {
    for (let i = 0; i < count; i += 1) {
      const a = random(0, TAU);
      const speed = random(force * .35, force) * scale;
      add('spark', { vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 24, gravity: 100, size: random(1, 2.4), life: random(350, 750), delay });
    }
  };
  if (reduced) {
    add('ring', { radius: 46 * scale, life: 320, reduced: true });
    for (let i = 0; i < 5; i += 1) add('mote', { x: origin.x + random(-28, 28), y: origin.y + random(-30, 30), vy: -12, vx: 0, size: 1.5, life: 320, reduced: true });
    return particles;
  }
  if (['slash', 'heavy', 'wind', 'burn', 'enemy'].includes(kind)) {
    const angle = Math.atan2(target.y - source.y, target.x - source.x);
    add('projectile', { x: source.x, y: source.y, tx: target.x, ty: target.y, life: kind === 'wind' ? 210 : 150, angle, width: kind === 'heavy' ? 6 : 3 });
    add('star', { radius: (kind === 'heavy' ? 52 : 32) * scale, life: 270, delay: 85, angle });
    if (kind === 'wind') {
      for (let i = 0; i < 3; i += 1) add('arc', { radius: (67 + i * 17) * scale, rotation: -.4 + i * .9, life: 510, delay: 45 + i * 45, width: 2.3, wind: true });
      sparks(23, 200, 105);
    } else if (kind === 'burn') {
      for (let i = 0; i < 32; i += 1) add('mote', { x: origin.x + random(-45, 45) * scale, y: origin.y + random(-20, 45) * scale, vx: random(-22, 22), vy: random(-140, -45), size: random(1.7, 4.5), life: random(450, 1050), delay: random(20, 190), flame: true });
      add('ring', { radius: 95 * scale, life: 600, delay: 90, flatten: .55 });
      sparks(18, 150, 80);
    } else {
      const heavy = kind === 'heavy';
      add('arc', { radius: (heavy ? 115 : 84) * scale, rotation: -.7, life: 420, delay: 65, width: heavy ? 4.5 : 3 });
      add('arc', { radius: (heavy ? 91 : 65) * scale, rotation: -.63, life: 370, delay: 105, width: 1.4 });
      sparks(heavy ? 42 : 25, heavy ? 340 : 220, 80);
      if (heavy) {
        add('ring', { radius: 148 * scale, life: 670, delay: 100, flatten: .5, width: 2 });
        add('ring', { radius: 110 * scale, life: 470, delay: 160, flatten: .72 });
      }
    }
  } else if (kind === 'block') {
    add('ward', { radius: 92 * scale, life: 920 });
    add('ring', { radius: 114 * scale, life: 650, delay: 60 });
    for (let i = 0; i < 17; i += 1) {
      const a = i / 17 * TAU;
      add('mote', { x: origin.x + Math.cos(a) * 74 * scale, y: origin.y + Math.sin(a) * 74 * scale, vx: Math.cos(a) * 9, vy: -20, life: random(500, 950), delay: i * 12, size: random(1, 2.5) });
    }
  } else if (kind === 'heal') {
    add('ward', { radius: 70 * scale, life: 850, healing: true });
    for (let i = 0; i < 28; i += 1) add('mote', { x: origin.x + random(-63, 63) * scale, y: origin.y + random(0, 75) * scale, vx: random(-10, 10), vy: random(-100, -45), life: random(650, 1150), delay: random(0, 200), size: random(1.2, 3.2), star: i % 4 === 0 });
  } else if (kind === 'victory' || kind === 'reward') {
    const count = kind === 'victory' ? 65 : 28;
    add('ring', { radius: (kind === 'victory' ? 160 : 95) * scale, life: 1000, flatten: .65 });
    for (let i = 0; i < count; i += 1) {
      const a = random(-Math.PI, 0);
      const force = random(70, kind === 'victory' ? 280 : 170) * scale;
      add(i % 3 ? 'petal' : 'mote', { vx: Math.cos(a) * force, vy: Math.sin(a) * force, gravity: 90, rotation: random(0, TAU), spin: random(-5, 5), size: random(1.5, 4.5), life: random(1100, 1900), delay: random(0, 280) });
    }
  } else if (kind === 'draw') {
    add('arc', { radius: 44 * scale, rotation: -1.2, life: 420, width: 1.6 });
    for (let i = 0; i < 12; i += 1) add('mote', { x: origin.x + random(-25, 25), y: origin.y + 20, vx: random(-15, 15), vy: random(-85, -35), life: 650, delay: i * 18, size: 1.6 });
  } else {
    for (let i = 0; i < 18; i += 1) add('mote', { x: origin.x + random(-70, 70), y: origin.y + random(-40, 40), vx: random(-18, 18), vy: random(15, 45), life: random(600, 1100), size: random(1, 2.4) });
  }
  return particles;
}

// Every primitive is rasterized onto integer bitmap cells. The bitmap is enlarged
// four times by CSS, so an impact never turns into a smooth vector or blurred glow.
function drawParticle(ctx, p, age, sx, sy) {
  const f = Math.min(1, age / p.life);
  const s = age / 1000;
  const alpha = value => { ctx.globalAlpha = Math.max(0, Math.min(1, Math.ceil(value * 4) / 4)); };
  const block = (x, y, width = 4, height = width) => {
    ctx.fillRect(Math.round(x * sx), Math.round(y * sy), Math.max(1, Math.round(width * sx)), Math.max(1, Math.round(height * sy)));
  };
  const line = (x0, y0, x1, y1, width = 4) => {
    let x = Math.round(x0 * sx), y = Math.round(y0 * sy);
    const endX = Math.round(x1 * sx), endY = Math.round(y1 * sy);
    const dx = Math.abs(endX - x), dy = -Math.abs(endY - y);
    const directionX = x < endX ? 1 : -1, directionY = y < endY ? 1 : -1;
    const size = Math.max(1, Math.round(width * sx));
    let error = dx + dy;
    // A Bresenham stair preserves a one-cell edge at every direction.
    for (let step = 0; step < 1024; step += 1) {
      ctx.fillRect(x, y, size, size);
      if (x === endX && y === endY) break;
      const twice = error * 2;
      if (twice >= dy) { error += dy; x += directionX; }
      if (twice <= dx) { error += dx; y += directionY; }
    }
  };
  const ring = (x, y, radius, flatten = 1, segments = 40, dashed = false) => {
    for (let i = 0; i < segments; i += 1) {
      if (dashed && i % 3 === 0) continue;
      const a = i / segments * TAU, b = (i + 1) / segments * TAU;
      line(x + Math.cos(a) * radius, y + Math.sin(a) * radius * flatten, x + Math.cos(b) * radius, y + Math.sin(b) * radius * flatten);
    }
  };
  alpha(Math.sin(Math.PI * Math.min(1, f * 1.05)) * (p.reduced ? .4 : 1));
  ctx.fillStyle = p.color;
  if (p.type === 'spark' || p.type === 'mote' || p.type === 'petal') {
    const x = p.x + (p.vx || 0) * s;
    const y = p.y + (p.vy || 0) * s + (p.gravity || 0) * s * s * .5;
    if (p.type === 'spark') {
      line(x, y, x - p.vx * .04 * (1 - f), y - p.vy * .04 * (1 - f));
      if (f < .35) { ctx.fillStyle = '#fff1bf'; block(x, y); }
    } else if (p.type === 'petal') {
      const flip = Math.max(1, Math.round(Math.abs(Math.cos(s * 5 + p.rotation)) * 2));
      block(x, y, flip * 4, p.size > 3 ? 8 : 4);
      if (p.size > 3) { ctx.fillStyle = '#9b6a3e'; block(x + flip * 4, y + 4); }
    } else {
      const driftX = x + Math.sin(s * 4 + p.x) * (p.flame ? 8 : 2);
      block(driftX, y, p.size > 3 ? 8 : 4);
      if (p.star) { block(driftX - 4, y, 12, 4); block(driftX, y - 4, 4, 12); ctx.fillStyle = '#f4f3bc'; block(driftX, y); }
      if (p.flame && p.size > 3) { ctx.fillStyle = '#ffe29b'; block(driftX, y + 4); }
    }
  } else if (p.type === 'projectile') {
    const q = easeOut(f);
    const x = p.x + (p.tx - p.x) * q;
    const y = p.y + (p.ty - p.y) * q - Math.sin(f * Math.PI) * 20;
    const tail = .18 * (1 - f * .3);
    const tx = p.x + (p.tx - p.x) * Math.max(0, q - tail);
    const ty = p.y + (p.ty - p.y) * Math.max(0, q - tail);
    alpha(.75); line(tx, ty, x, y, p.width > 4 ? 8 : 4);
    ctx.fillStyle = '#fff1bf'; alpha(1); block(x - 4, y - 4, 8, 8);
    ctx.fillStyle = p.color; alpha(.5); line(tx - 12, ty + 8, x - 12, y + 8);
  } else if (p.type === 'arc') {
    const rotation = p.rotation + (p.wind ? f * 1.4 : f * .2);
    const cosine = Math.cos(rotation), sine = Math.sin(rotation);
    const radius = p.radius * (.65 + easeOut(f) * .35);
    const sweep = Math.min(1, f * 4);
    const point = progress => {
      const one = 1 - progress;
      const x = radius * (-(one ** 3) - 1.8 * one * one * progress + 1.8 * one * progress * progress + sweep * progress ** 3);
      const y = radius * (.35 * one ** 3 - 2.25 * one * one * progress - 2.25 * one * progress * progress + .13 * progress ** 3);
      return { x: p.x + x * cosine - y * sine, y: p.y + x * sine + y * cosine };
    };
    alpha(1 - f);
    for (let i = 0; i < 24; i += 1) {
      const a = point(i / 24), b = point((i + 1) / 24);
      ctx.fillStyle = i > 15 ? '#fff1bf' : p.color;
      line(a.x, a.y, b.x, b.y, p.width > 3 && i > 5 && i < 20 ? 8 : 4);
    }
  } else if (p.type === 'ring') {
    const radius = p.radius * (p.reduced ? .9 : .25 + easeOut(f) * .75);
    alpha((1 - f) * .75);
    ring(p.x, p.y, radius, p.flatten || 1, 44);
    if (!p.reduced && f < .5) { alpha(.25); ring(p.x, p.y, Math.max(4, radius - 8), p.flatten || 1, 36, true); }
  } else if (p.type === 'star') {
    const radius = p.radius * (.2 + easeOut(f));
    alpha((1 - f) ** 2); ctx.fillStyle = '#fff1bf';
    const angle = p.angle - .5;
    for (let i = 0; i < 4; i += 1) {
      const a = angle + i * Math.PI / 2;
      const r = i % 2 ? radius * .6 : radius;
      line(p.x, p.y, p.x + Math.cos(a) * r, p.y + Math.sin(a) * r);
    }
    block(p.x - 4, p.y - 4, 12, 12);
  } else if (p.type === 'ward') {
    const radius = p.radius * (.82 + easeOut(f) * .18);
    const flatten = p.healing ? .55 : 1;
    alpha(Math.sin(f * Math.PI) * .75);
    ring(p.x, p.y, radius, flatten, 40);
    ring(p.x, p.y, radius * .78, flatten, 32, true);
    for (let i = 0; i < 8; i += 1) {
      const a = i / 8 * TAU + Math.floor(f * 4) * .05;
      const x = p.x + Math.cos(a) * radius * .9, y = p.y + Math.sin(a) * radius * .9 * flatten;
      block(x - 4, y, 12, 4); block(x, y - 4, 4, 12);
      if (i % 2 === 0) { ctx.fillStyle = '#eef1b5'; block(x, y); ctx.fillStyle = p.color; }
    }
  }
}

export default function CombatFX({ event, reducedMotion = false }) {
  const canvasRef = useRef(null);
  const runtime = useRef(null);
  const seenEvent = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { alpha: true });
    if (!canvas || !ctx) return;
    const engine = { particles: [], raf: 0, width: 0, height: 0, alive: true };
    runtime.current = engine;
    function resize() {
      // Deliberately low resolution: one bitmap cell occupies roughly four CSS pixels.
      engine.width = innerWidth; engine.height = innerHeight;
      canvas.width = Math.max(1, Math.ceil(engine.width / 4)); canvas.height = Math.max(1, Math.ceil(engine.height / 4));
      engine.sx = canvas.width / engine.width; engine.sy = canvas.height / engine.height;
      canvas.style.width = `${engine.width}px`; canvas.style.height = `${engine.height}px`;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.imageSmoothingEnabled = false;
    }
    function frame(now) {
      if (!engine.alive) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = 'source-over';
      engine.particles = engine.particles.filter(p => now - p.born - p.delay < p.life);
      for (const particle of engine.particles) {
        const age = now - particle.born - particle.delay;
        if (age >= 0) drawParticle(ctx, particle, age, engine.sx, engine.sy);
      }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      engine.raf = engine.particles.length ? requestAnimationFrame(frame) : 0;
    }
    engine.emit = (next, reduced) => {
      const now = performance.now();
      const particles = buildEffect(next, engine.width, engine.height, reduced).map(p => ({ ...p, born: now }));
      engine.particles = [...engine.particles, ...particles].slice(-LIMIT);
      if (!engine.raf) engine.raf = requestAnimationFrame(frame);
    };
    resize();
    addEventListener('resize', resize, { passive: true });
    return () => {
      engine.alive = false;
      cancelAnimationFrame(engine.raf);
      removeEventListener('resize', resize);
      engine.particles.length = 0;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      runtime.current = null;
      seenEvent.current = null;
    };
  }, []);

  useEffect(() => {
    if (!event || event.id === seenEvent.current || !runtime.current) return;
    seenEvent.current = event.id;
    const reduced = reducedMotion || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
    const impacts = Array.isArray(event.impacts) && event.impacts.length ? event.impacts : [event];
    for (const impact of impacts) runtime.current.emit({ ...event, ...impact }, reduced);
  }, [event, reducedMotion]);

  return <canvas ref={canvasRef} className="combat-fx-canvas pixel-fx-canvas" aria-hidden="true" style={{ imageRendering: 'pixelated' }} />;
}
