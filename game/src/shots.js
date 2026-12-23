import { RACE } from './config.js';
import { startRace, useItem } from './world.js';

export function installShots(world, { render }) {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return;

  const seed = Number(params.get('seed') || '1');
  world.rng = mulberry32(seed || 1);

  if (shot === 'start') {
    import('./world.js').then(({ resetRace }) => {
      resetRace(world, { keepTitle: false });
      world.state = 'countdown';
      world.countdown = 1800;
      world.message = 'Get ready on the grid!';
      world.messageTimer = 99;
      placeGrid(world);
      render();
    });
    return;
  }

  if (shot === 'play' || shot === 'pickup') {
    import('./world.js').then(({ resetRace }) => {
      resetRace(world, { keepTitle: false });
      world.state = 'racing';
      world.countdown = 0;
      world.message = 'Lap 2/3 — Mittens grabbed Coffee Turbo near a ? box!';
      world.messageTimer = 99;
      setupPickupScene(world);
      render();
    });
    return;
  }

  if (shot === 'curve') {
    import('./world.js').then(({ resetRace }) => {
      resetRace(world, { keepTitle: false });
      world.state = 'racing';
      world.countdown = 0;
      world.message = 'Lap 2/3 — tight curve! Basket Slow on the inside!';
      world.messageTimer = 99;
      setupCurveScene(world);
      render();
    });
    return;
  }

  if (shot === 'end' || shot === 'finish') {
    import('./world.js').then(({ resetRace }) => {
      resetRace(world, { keepTitle: false });
      world.state = 'finished';
      world.countdown = 0;
      setupFinish(world);
      render();
    });
  }
}

function placeGrid(world) {
  world.karts.forEach((k, i) => {
    k.speed = 0;
    k.item = i === 0 ? 'coffee' : (i === 2 ? 'umbrella' : null);
    k.lap = 1;
    k.totalProgress = 0;
    k.place = i + 1;
  });
}

function setupPickupScene(world) {
  // Mid-race: player just picked up item near a visible ? box
  const positions = [
    { a: 0.18, lane: -18, lap: 2, item: 'coffee', speed: 275 },
    { a: 0.13, lane: 22, lap: 2, item: null, speed: 250 },
    { a: 0.07, lane: -8, lap: 2, item: 'onigiri', speed: 240 },
    { a: 0.98, lane: 30, lap: 1, item: 'umbrella', speed: 220 },
  ];
  world.karts.forEach((k, i) => {
    const p = positions[i];
    const angle = -Math.PI / 2 + p.a * Math.PI * 2;
    const pos = pointOnTrackAngle(angle, p.lane);
    k.x = pos.x;
    k.y = pos.y;
    k.heading = trackHeadingAngle(angle);
    k.lap = p.lap;
    k.progress = p.a;
    k.totalProgress = (k.lap - 1) + k.progress;
    k.item = p.item;
    k.speed = p.speed;
    k.finished = false;
    k.place = i + 1;
    k.boostMs = i === 0 ? 900 : 0;
    k.shieldMs = i === 3 ? 3000 : 0;
  });
  world.boxes.forEach((b, i) => { b.active = i === 0 || i === 2 || i === 4; b.respawn = b.active ? 0 : 2; });
  world.boxes[0].x = world.karts[0].x + 95;
  world.boxes[0].y = world.karts[0].y - 10;
  world.boxes[0].active = true;
  world.hazards = [{ x: world.karts[2].x - 70, y: world.karts[2].y + 20, life: 10, owner: world.karts[1].id, bob: 0 }];
  world.message = 'Lap 2/3 — Mittens grabbed Coffee Turbo near a ? box!';
}

function setupCurveScene(world) {
  // Curve racing scene showing 4 karts in a turn
  const positions = [
    { a: 0.63, lane: 20, lap: 2, item: 'onigiri', speed: 255 },
    { a: 0.60, lane: -24, lap: 2, item: 'basket', speed: 262 },
    { a: 0.56, lane: 2, lap: 2, item: null, speed: 248 },
    { a: 0.52, lane: -6, lap: 2, item: 'umbrella', speed: 236 },
  ];
  world.karts.forEach((k, i) => {
    const p = positions[i];
    const angle = -Math.PI / 2 + p.a * Math.PI * 2;
    const pos = pointOnTrackAngle(angle, p.lane);
    k.x = pos.x;
    k.y = pos.y;
    k.heading = trackHeadingAngle(angle);
    k.lap = p.lap;
    k.progress = p.a;
    k.totalProgress = (k.lap - 1) + k.progress;
    k.item = p.item;
    k.speed = p.speed;
    k.finished = false;
    k.place = i + 1;
  });
  world.boxes.forEach((b, i) => { b.active = i % 2 === 0; b.respawn = b.active ? 0 : 1.5; });
  world.hazards = [{ x: world.karts[2].x - 55, y: world.karts[2].y - 30, life: 10, owner: world.karts[1].id, bob: 0 }];
  world.message = 'Lap 2/3 — tight curve! Basket Slow on the inside!';
}

function setupFinish(world) {
  const order = [world.karts[0], world.karts[2], world.karts[1], world.karts[3]];
  order.forEach((k, i) => {
    k.finished = true;
    k.place = i + 1;
    k.lap = 3;
    k.totalProgress = 3;
    k.speed = 0;
    k.item = i === 0 ? null : (i === 1 ? 'basket' : null);
  });
  // place karts near finish line for visual
  const spots = [
    { dx: 0, dy: -40 },
    { dx: -70, dy: -10 },
    { dx: 70, dy: 10 },
    { dx: -10, dy: 55 },
  ];
  const finishY = 360 - 255;
  const finishX = 640;
  order.forEach((k, i) => {
    k.x = finishX + spots[i].dx;
    k.y = finishY + 70 + spots[i].dy;
    k.heading = 0;
  });
  world.finishOrder = order.map((k) => k.id);
  world.player = world.karts[0];
  world.message = 'Night shift complete! You placed P1. Click or press R to race again.';
  world.messageTimer = 99;
}

function pointOnTrackAngle(angle, laneOffset = 0) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return {
    x: 640 + c * (470 + laneOffset),
    y: 360 + s * (255 + laneOffset * 0.62),
  };
}
function trackHeadingAngle(angle) {
  const dx = -Math.sin(angle) * 470;
  const dy = Math.cos(angle) * 255;
  return Math.atan2(dy, dx);
}

function mulberry32(a) {
  return function () {
    let t = a += 0x6D2B79F5;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
