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

function drawParticle(ctx, p, age) {
  const f = Math.min(1, age / p.life);
  const s = age / 1000;
  const fade = Math.sin(Math.PI * Math.min(1, f * 1.05));
  ctx.globalAlpha = Math.max(0, fade) * (p.reduced ? .45 : .9);
  ctx.strokeStyle = p.color;
  ctx.fillStyle = p.color;
  ctx.lineCap = 'round';
  if (p.type === 'spark' || p.type === 'mote' || p.type === 'petal') {
    const x = p.x + (p.vx || 0) * s;
    const y = p.y + (p.vy || 0) * s + (p.gravity || 0) * s * s * .5;
    const size = p.size * (1 - f * .5);
    if (p.type === 'spark') {
      ctx.lineWidth = Math.max(.6, size * (1 - f));
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - p.vx * .04 * (1 - f), y - p.vy * .04 * (1 - f)); ctx.stroke();
    } else if (p.type === 'petal') {
      ctx.save(); ctx.translate(x, y); ctx.rotate(p.rotation + p.spin * s); ctx.scale(1, Math.max(.15, Math.abs(Math.cos(s * 4 + p.rotation))));
      ctx.beginPath(); ctx.moveTo(-size, 0); ctx.quadraticCurveTo(0, -size, size, 0); ctx.quadraticCurveTo(0, size, -size, 0); ctx.fill(); ctx.restore();
    } else {
      ctx.beginPath(); ctx.arc(x + Math.sin(s * 4 + p.x) * (p.flame ? 7 : 2), y, Math.max(.3, size), 0, TAU); ctx.fill();
      if (p.star) { ctx.lineWidth = .8; ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.lineTo(x + 4, y); ctx.moveTo(x, y - 4); ctx.lineTo(x, y + 4); ctx.stroke(); }
    }
  } else if (p.type === 'projectile') {
    const q = easeOut(f);
    const x = p.x + (p.tx - p.x) * q;
    const y = p.y + (p.ty - p.y) * q - Math.sin(f * Math.PI) * 22;
    const tail = .18 * (1 - f * .3);
    const tx = p.x + (p.tx - p.x) * Math.max(0, q - tail);
    const ty = p.y + (p.ty - p.y) * Math.max(0, q - tail);
    const gradient = ctx.createLinearGradient(tx, ty, x, y);
    gradient.addColorStop(0, 'transparent'); gradient.addColorStop(.7, p.color); gradient.addColorStop(1, '#fff8dc');
    ctx.strokeStyle = gradient; ctx.lineWidth = p.width; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(x, y); ctx.stroke();
    ctx.lineWidth = 1; ctx.globalAlpha *= .45; ctx.beginPath(); ctx.moveTo(tx - 10, ty + 5); ctx.lineTo(x - 8, y + 5); ctx.stroke();
  } else if (p.type === 'arc') {
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rotation + (p.wind ? f * 1.4 : f * .2));
    const r = p.radius * (.65 + easeOut(f) * .35);
    const sweep = Math.min(1, f * 4);
    const arc = () => { ctx.beginPath(); ctx.moveTo(-r, r * .35); ctx.bezierCurveTo(-r * .6, -r * .75, r * .6, -r * .75, r * sweep, r * .13); };
    ctx.globalAlpha = (1 - f) * .19; ctx.lineWidth = p.width * 5; arc(); ctx.stroke();
    ctx.globalAlpha = (1 - f) * .9; ctx.lineWidth = p.width * (1 - f * .6); arc(); ctx.stroke();
    ctx.strokeStyle = '#fff8e5'; ctx.globalAlpha = (1 - f) * .8; ctx.lineWidth = .8; arc(); ctx.stroke(); ctx.restore();
  } else if (p.type === 'ring') {
    const r = p.radius * (p.reduced ? .9 : .25 + easeOut(f) * .75);
    ctx.globalAlpha = (1 - f) * .6;
    ctx.lineWidth = p.width || 1.2;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * (p.flatten || 1), 0, 0, TAU); ctx.stroke();
    if (!p.reduced) { ctx.globalAlpha *= .35; ctx.lineWidth = 5; ctx.stroke(); }
  } else if (p.type === 'star') {
    const r = p.radius * (.2 + easeOut(f));
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle - .5); ctx.globalAlpha = (1 - f) ** 2; ctx.fillStyle = '#fff1d0';
    ctx.beginPath(); ctx.moveTo(-r, 0); ctx.lineTo(-3, -3); ctx.lineTo(0, -r * .6); ctx.lineTo(3, -3); ctx.lineTo(r, 0); ctx.lineTo(3, 3); ctx.lineTo(0, r * .6); ctx.lineTo(-3, 3); ctx.closePath(); ctx.fill(); ctx.restore();
  } else if (p.type === 'ward') {
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(1, p.healing ? .55 : 1); ctx.rotate(f * .45);
    const r = p.radius * (.82 + easeOut(f) * .18);
    ctx.globalAlpha = Math.sin(f * Math.PI) * .62; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, r * .86, 0, TAU); ctx.stroke();
    ctx.setLineDash([3, 8]); ctx.beginPath(); ctx.arc(0, 0, r * .73, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    const glyphs = ['๑', '๒', '๓', '๔', '๕', '๖', '๗', '๘'];
    ctx.font = `${Math.max(10, r * .16)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let i = 0; i < 8; i += 1) { const a = i * TAU / 8; ctx.save(); ctx.translate(Math.cos(a) * r * .92, Math.sin(a) * r * .92); ctx.rotate(a + Math.PI / 2); ctx.fillText(glyphs[i], 0, 0); ctx.restore(); }
    ctx.restore();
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
      const dpr = Math.min(2, globalThis.devicePixelRatio || 1);
      engine.width = innerWidth; engine.height = innerHeight;
      canvas.width = Math.round(engine.width * dpr); canvas.height = Math.round(engine.height * dpr);
      canvas.style.width = `${engine.width}px`; canvas.style.height = `${engine.height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function frame(now) {
      if (!engine.alive) return;
      ctx.clearRect(0, 0, engine.width, engine.height);
      ctx.globalCompositeOperation = 'lighter';
      engine.particles = engine.particles.filter(p => now - p.born - p.delay < p.life);
      for (const particle of engine.particles) {
        const age = now - particle.born - particle.delay;
        if (age >= 0) drawParticle(ctx, particle, age);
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
      ctx.clearRect(0, 0, engine.width, engine.height);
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

  return <canvas ref={canvasRef} className="combat-fx-canvas" aria-hidden="true" />;
}
