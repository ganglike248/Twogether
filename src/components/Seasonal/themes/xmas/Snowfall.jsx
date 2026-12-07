// src/components/Seasonal/themes/xmas/Snowfall.jsx
// 화면 전체에 내리는 눈(캔버스). 멀리·중간·가까이 세 겹, 바람에 흔들림, 가까운 눈은 결정 모양.
// 누르기를 막지 않고(pointer-events:none), 화면이 가려지면 멈춤. '동작 줄이기' 설정이면 그리지 않음.
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import './Xmas.css';

// 밝은 배경에서도 보이도록 흰 눈 둘레에 옅은 푸른 그림자를 둠
const CORE = 'rgba(255, 255, 255, 1)';
const EDGE = 'rgba(214, 228, 245, 0.9)';
const HALO = 'rgba(120, 150, 190, 0.55)';

const makeDot = (size, blur) => {
  const c = document.createElement('canvas');
  const pad = blur + 3;
  c.width = c.height = size + pad * 2;
  const g = c.getContext('2d');
  const r = size / 2;
  const mid = c.width / 2;
  g.shadowColor = HALO;
  g.shadowBlur = blur;
  const grad = g.createRadialGradient(mid, mid, 0, mid, mid, r);
  grad.addColorStop(0, CORE);
  grad.addColorStop(0.65, CORE);
  grad.addColorStop(1, EDGE);
  g.fillStyle = grad;
  g.beginPath();
  g.arc(mid, mid, r, 0, Math.PI * 2);
  g.fill();
  return c;
};

// 여섯 갈래 눈 결정
const makeCrystal = (size) => {
  const c = document.createElement('canvas');
  const pad = 5;
  c.width = c.height = size + pad * 2;
  const g = c.getContext('2d');
  const mid = c.width / 2;
  const r = size / 2;
  g.translate(mid, mid);
  g.strokeStyle = CORE;
  g.lineCap = 'round';
  g.lineWidth = Math.max(1.4, size / 13);
  g.shadowColor = HALO;
  g.shadowBlur = 3;
  for (let i = 0; i < 6; i += 1) {
    g.rotate(Math.PI / 3);
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, -r);
    g.moveTo(0, -r * 0.55);
    g.lineTo(-r * 0.26, -r * 0.8);
    g.moveTo(0, -r * 0.55);
    g.lineTo(r * 0.26, -r * 0.8);
    g.stroke();
  }
  return c;
};

// 겹별 설정: 크기(px)·떨어지는 속도(px/초)·흔들림 폭·불투명도·비율
const LAYERS = [
  { size: [2, 3.5], speed: [16, 28], sway: 8, alpha: [0.55, 0.8], share: 0.5, blur: 2 },
  { size: [4, 6.5], speed: [28, 46], sway: 16, alpha: [0.75, 0.95], share: 0.36, blur: 3 },
  { size: [13, 20], speed: [40, 60], sway: 26, alpha: [0.8, 1], share: 0.14, blur: 0, crystal: true },
];

const rand = (a, b) => a + Math.random() * (b - a);

const Snowfall = () => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    // 미리 그려 둔 눈송이(매 프레임 그림자 계산을 피함)
    const sprites = LAYERS.map((l) => {
      const make = l.crystal ? (s) => makeCrystal(s) : (s) => makeDot(s * 2, l.blur);
      return [l.size[0], (l.size[0] + l.size[1]) / 2, l.size[1]].map(make);
    });

    let w = 0;
    let h = 0;
    let flakes = [];

    const spawn = (layerIdx, anywhere) => {
      const l = LAYERS[layerIdx];
      const variant = Math.floor(Math.random() * 3);
      const size = [l.size[0], (l.size[0] + l.size[1]) / 2, l.size[1]][variant];
      return {
        layerIdx, variant, size,
        x: rand(-20, w + 20),
        y: anywhere ? rand(-20, h) : rand(-60, -10),
        vy: rand(l.speed[0], l.speed[1]),
        sway: rand(l.sway * 0.4, l.sway),
        phase: rand(0, Math.PI * 2),
        freq: rand(0.4, 1.1),
        alpha: rand(l.alpha[0], l.alpha[1]),
        rot: rand(0, Math.PI * 2),
        vr: l.crystal ? rand(-0.5, 0.5) : 0,
      };
    };

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // 화면 넓이에 비례(휴대폰 약 60개, 최대 130개)
      const total = Math.max(40, Math.min(130, Math.round((w * h) / 5200)));
      flakes = [];
      LAYERS.forEach((l, i) => {
        const n = Math.max(i === 2 ? 5 : 8, Math.round(total * l.share));
        for (let k = 0; k < n; k += 1) flakes.push(spawn(i, true));
      });
    };

    let raf = 0;
    let last = 0;
    let t = 0;

    const frame = (now) => {
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;
      t += dt;
      // 바람: 천천히 방향이 바뀜
      const wind = Math.sin(t * 0.13) * 12 + Math.sin(t * 0.41) * 5;
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < flakes.length; i += 1) {
        const f = flakes[i];
        const depth = 0.5 + f.layerIdx * 0.35;
        f.y += f.vy * dt;
        f.x += wind * depth * dt;
        f.rot += f.vr * dt;
        const x = f.x + Math.sin(t * f.freq + f.phase) * f.sway;
        if (f.y > h + 24) { flakes[i] = spawn(f.layerIdx, false); continue; }
        if (f.x < -40) f.x = w + 30;
        else if (f.x > w + 40) f.x = -30;
        const sprite = sprites[f.layerIdx][f.variant];
        // 바닥 가까이에서 스르르 사라짐
        const fade = Math.min(1, (h - f.y) / 90 + 0.25);
        ctx.globalAlpha = f.alpha * Math.max(0, Math.min(1, fade));
        if (f.vr) {
          ctx.save();
          ctx.translate(x, f.y);
          ctx.rotate(f.rot);
          ctx.drawImage(sprite, -f.size / 2 - 5, -f.size / 2 - 5, f.size + 10, f.size + 10);
          ctx.restore();
        } else {
          const half = sprite.width / 4;
          ctx.drawImage(sprite, x - half, f.y - half, half * 2, half * 2);
        }
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    };

    const start = () => { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };
    const onVisibility = () => (document.hidden ? stop() : start());

    resize();
    start();
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      stop();
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return createPortal(<canvas ref={canvasRef} className="xmas-snow" aria-hidden="true" />, document.body);
};

export default Snowfall;
