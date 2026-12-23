import { TRACK, RACE, KART, AI, RACERS, ITEM_TYPES, TAU } from './config.js';
import { clamp, normalizeAngle, makeRng, pick } from './random.js';

export function createWorld() {
  const rng = makeRng(20261223);
  const world = {
    rng,
    time: 0,
    state: 'title', // title | countdown | racing | finished
    countdown: RACE.countdownMs,
    cameraShake: 0,
    message: 'Welcome to the night shift!',
    messageTimer: 2,
    karts: [],
    boxes: [],
    hazards: [],
    particles: [],
    finishOrder: [],
    player: null,
  };

  world.karts = RACERS.map((def, i) => createKart(def, i));
  world.player = world.karts[0];
  world.boxes = createBoxes();
  resetRace(world, { keepTitle: true });
  return world;
}

function createKart(def, index) {
  const lane = TRACK.lanes[index] ?? 0;
  const pos = pointOnTrack(-Math.PI / 2, lane);
  return {
    ...def,
    index,
    laneOffset: lane,
    x: pos.x,
    y: pos.y,
    heading: trackHeading(-Math.PI / 2),
    speed: 0,
    vx: 0,
    vy: 0,
    lap: 1,
    checkpoint: 0,
    progress: progressFromAngle(-Math.PI / 2),
    totalProgress: 0,
    finished: false,
    finishTime: null,
    place: 0,
    item: null,
    shieldMs: 0,
    boostMs: 0,
    slowMs: 0,
    spinMs: 0,
    hitFlashMs: 0,
    aiTargetJitter: 0,
    lastLapCrossMs: -99999,
    nameTag: def.name,
  };
}

function createBoxes() {
  const angles = [0.2, 1.0, 2.2, 3.2, 4.2, 5.2];
  return angles.map((a, i) => {
    const lane = TRACK.lanes[i % TRACK.lanes.length];
    const p = pointOnTrack(a - Math.PI / 2, lane * 0.7);
    return {
      id: i,
      x: p.x,
      y: p.y,
      angle: a - Math.PI / 2,
      lane: lane * 0.7,
      active: true,
      respawn: 0,
      bob: i * 0.7,
    };
  });
}

export function resetRace(world, opts = {}) {
  world.time = 0;
  world.state = opts.keepTitle ? 'title' : 'countdown';
  world.countdown = RACE.countdownMs;
  world.cameraShake = 0;
  world.message = opts.keepTitle ? 'Welcome to the night shift!' : '3... 2... 1...';
  world.messageTimer = opts.keepTitle ? 99 : 2.8;
  world.finishOrder = [];
  world.hazards = [];
  world.particles = [];
  world.boxes = createBoxes();
  world.karts.forEach((k, i) => {
    const lane = TRACK.lanes[i] ?? 0;
    const startAngle = -Math.PI / 2 - 0.06 - i * 0.055;
    const pos = pointOnTrack(startAngle, lane);
    Object.assign(k, {
      laneOffset: lane,
      x: pos.x,
      y: pos.y,
      heading: trackHeading(-Math.PI / 2),
      speed: 0,
      vx: 0,
      vy: 0,
      lap: 1,
      checkpoint: 0,
      progress: progressFromAngle(startAngle),
      totalProgress: 0,
      finished: false,
      finishTime: null,
      place: 0,
      item: null,
      shieldMs: 0,
      boostMs: 0,
      slowMs: 0,
      spinMs: 0,
      hitFlashMs: 0,
      aiTargetJitter: (i * 0.37) % 1,
      lastLapCrossMs: -99999,
    });
  });
}

export function startRace(world) {
  resetRace(world, { keepTitle: false });
  world.state = 'countdown';
}

export function pointOnTrack(angle, laneOffset = 0) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const x = TRACK.cx + c * (TRACK.rx + laneOffset);
  const y = TRACK.cy + s * (TRACK.ry + laneOffset * 0.62);
  return { x, y, angle, c, s };
}

export function trackHeading(angle) {
  const dx = -Math.sin(angle) * TRACK.rx;
  const dy = Math.cos(angle) * TRACK.ry;
  return Math.atan2(dy, dx);
}

export function progressFromAngle(angle) {
  let a = angle - (-Math.PI / 2);
  a = ((a % TAU) + TAU) % TAU;
  return a / TAU;
}

export function nearestTrackInfo(x, y) {
  let best = null;
  for (let i = 0; i < 72; i++) {
    const angle = -Math.PI / 2 + (i / 72) * TAU;
    const p = pointOnTrack(angle, 0);
    const nx = (x - p.x) / TRACK.rx;
    const ny = (y - p.y) / TRACK.ry;
    const d = nx * nx + ny * ny;
    if (!best || d < best.d) best = { d, angle, p };
  }
  let a = best.angle;
  for (let step = 0.12; step > 0.002; step *= 0.5) {
    for (const delta of [-step, 0, step]) {
      const angle = a + delta;
      const p = pointOnTrack(angle, 0);
      const nx = (x - p.x) / TRACK.rx;
      const ny = (y - p.y) / TRACK.ry;
      const d = nx * nx + ny * ny;
      if (d < best.d) { best = { d, angle, p }; a = angle; }
    }
  }
  const p = pointOnTrack(best.angle, 0);
  const normal = Math.atan2((y - p.y) / (TRACK.ry * TRACK.ry), (x - p.x) / (TRACK.rx * TRACK.rx));
  const dx = x - p.x;
  const dy = y - p.y;
  const nlen = Math.hypot(Math.cos(normal) * TRACK.rx, Math.sin(normal) * TRACK.ry) || 1;
  const lateral = (dx * Math.cos(normal) * TRACK.rx + dy * Math.sin(normal) * TRACK.ry) / nlen;
  return { angle: best.angle, progress: progressFromAngle(best.angle), lateral, center: p };
}

export function updateWorld(world, dt, input, audio) {
  world.time += dt;
  world.messageTimer = Math.max(0, world.messageTimer - dt);
  world.cameraShake = Math.max(0, world.cameraShake - dt * 3);

  if (world.state === 'title') {
    updateIdleKarts(world);
    if (input.consumePointer() || input.move.up || input.move.left || input.move.right) {
      startRace(world);
      audio.unlock();
      audio.sfx('start');
    }
    return;
  }

  if (world.state === 'countdown') {
    const before = Math.ceil(world.countdown / 800);
    world.countdown -= dt * 1000;
    const after = Math.ceil(Math.max(0, world.countdown) / 800);
    if (after !== before && after >= 0 && after <= 3) {
      audio.sfx(after === 0 ? 'start' : 'count');
    }
    if (world.countdown <= 0) {
      world.state = 'racing';
      world.message = 'GO! Grab items and own the night shift!';
      world.messageTimer = 2.2;
    }
    updateKarts(world, dt, input, audio, false);
    updateParticles(world, dt);
    return;
  }

  if (world.state === 'racing') {
    updateKarts(world, dt, input, audio, true);
    updateBoxes(world, dt);
    updateHazards(world, dt);
    updateParticles(world, dt);
    resolveItemHits(world, audio);
    updateRanking(world);
    checkFinish(world, audio);
    return;
  }

  if (world.state === 'finished') {
    updateKarts(world, dt, input, audio, false);
    updateParticles(world, dt);
    if (input.consumePointer() || input.move.up) {
      startRace(world);
      audio.unlock();
      audio.sfx('start');
    }
  }
}

function updateIdleKarts(world) {
  for (const k of world.karts) {
    const info = nearestTrackInfo(k.x, k.y);
    k.heading = trackHeading(info.angle);
  }
}

function updateKarts(world, dt, input, audio, allowControl) {
  for (const k of world.karts) {
    k.boostMs = Math.max(0, k.boostMs - dt * 1000);
    k.slowMs = Math.max(0, k.slowMs - dt * 1000);
    k.shieldMs = Math.max(0, k.shieldMs - dt * 1000);
    k.spinMs = Math.max(0, k.spinMs - dt * 1000);
    k.hitFlashMs = Math.max(0, k.hitFlashMs - dt * 1000);

    let steer = 0;
    let throttle = 0;
    let brake = 0;
    let wantsItem = false;

    if (allowControl && !k.finished) {
      if (k.isPlayer) {
        steer = (input.move.right ? 1 : 0) - (input.move.left ? 1 : 0);
        throttle = input.move.up ? 1 : 0;
        brake = input.move.down ? 1 : 0;
      } else {
        const ai = getAiControl(world, k);
        steer = ai.steer;
        throttle = ai.throttle;
        brake = ai.brake;
        wantsItem = ai.useItem;
      }
    } else if (!allowControl && world.state !== 'title' && !k.finished) {
      brake = 1;
    }

    if (wantsItem && k.item) useItem(world, k, audio);

    const maxSpeed = KART.maxSpeed * (k.boostMs > 0 ? 1.35 : 1) * (k.slowMs > 0 ? 0.55 : 1) * (k.spinMs > 0 ? 0.35 : 1);
    const accel = KART.accel * (k.boostMs > 0 ? 1.3 : 1);
    if (throttle) k.speed += accel * dt;
    if (brake) k.speed -= KART.brake * dt;
    if (!throttle && !brake) {
      if (k.speed > 0) k.speed = Math.max(0, k.speed - KART.friction * dt);
      if (k.speed < 0) k.speed = Math.min(0, k.speed + KART.friction * dt);
    }
    k.speed = clamp(k.speed, -KART.reverseMax, maxSpeed);

    const turnFactor = clamp(Math.abs(k.speed) / KART.maxSpeed, 0, 1);
    const turnScale = KART.minTurnFactor + (1 - KART.minTurnFactor) * turnFactor;
    const spin = k.spinMs > 0 ? 2.8 : 1;
    k.heading += steer * KART.turnRate * turnScale * dt * Math.sign(k.speed || 1) * spin;

    k.vx = Math.cos(k.heading) * k.speed;
    k.vy = Math.sin(k.heading) * k.speed;
    k.x += k.vx * dt;
    k.y += k.vy * dt;

    containOnRoad(k);
    handleLapProgress(world, k, audio);
    emitTrail(world, k);
  }

  resolveKartCollisions(world, audio);
}

function getAiControl(world, k) {
  const info = nearestTrackInfo(k.x, k.y);
  const lookAhead = AI.lookAhead + (k.index * 8);
  const targetAngle = info.angle + (lookAhead / ((TRACK.rx + TRACK.ry) * 0.5));
  const targetLane = k.laneOffset * 0.9 + Math.sin(world.time * 0.7 + k.index) * 6;
  const target = pointOnTrack(targetAngle, targetLane);
  // occasional dodge toward nearby box
  let boxPullX = 0;
  let boxPullY = 0;
  if (!k.item) {
    for (const b of world.boxes) {
      if (!b.active) continue;
      const dx = b.x - k.x;
      const dy = b.y - k.y;
      const d = Math.hypot(dx, dy);
      if (d < 180) { boxPullX += (dx / d) * 0.25; boxPullY += (dy / d) * 0.25; }
    }
  }
  const desired = Math.atan2(target.y + boxPullY * 60 - k.y, target.x + boxPullX * 60 - k.x);
  let steer = normalizeAngle(desired - k.heading) * AI.steerGain;
  steer = clamp(steer, -1, 1);
  const skill = AI.skill[k.index - 1] ?? 0.85;
  const targetSpeed = AI.baseSpeed * skill * (k.slowMs > 0 ? 0.55 : 1) * (k.spinMs > 0 ? 0.4 : 1);
  const throttle = k.speed < targetSpeed - 10 ? 1 : 0;
  const brake = k.speed > targetSpeed + 30 ? 1 : 0;
  const useItem = k.item && world.rng() < 0.01 && (k.item !== ITEM_TYPES.SLOW || isAheadOfPlayer(world, k));
  // add a tiny wobble so they don't look robotic
  steer += Math.sin(world.time * 1.3 + k.index * 1.7) * AI.wobble;
  return { steer: clamp(steer, -1, 1), throttle, brake, useItem };
}

function isAheadOfPlayer(world, k) {
  const p = world.player;
  if (!p) return false;
  return k.totalProgress > p.totalProgress + 0.03;
}

function containOnRoad(k) {
  const info = nearestTrackInfo(k.x, k.y);
  const limit = TRACK.roadWidth * 0.52;
  if (Math.abs(info.lateral) > limit) {
    const push = (Math.abs(info.lateral) - limit) * 0.18;
    const angle = info.angle;
    const nx = Math.cos(angle);
    const ny = Math.sin(angle);
    const sign = info.lateral > 0 ? -1 : 1;
    k.x += nx * push * sign * 2.2;
    k.y += ny * push * sign * 1.4;
    k.speed *= 0.96;
    k.hitFlashMs = Math.max(k.hitFlashMs, 60);
  }
}

function handleLapProgress(world, k, audio) {
  const info = nearestTrackInfo(k.x, k.y);
  const prev = k.progress;
  k.progress = info.progress;
  k.totalProgress = (k.lap - 1) + k.progress;
  // crossed start line forward
  if (prev > 0.82 && k.progress < 0.18 && world.time * 1000 - k.lastLapCrossMs > 3000) {
    k.lastLapCrossMs = world.time * 1000;
    if (world.state === 'racing' && !k.finished) {
      if (k.lap >= RACE.totalLaps) {
        k.finished = true;
        k.finishTime = world.time;
        k.lap = RACE.totalLaps;
        k.totalProgress = RACE.totalLaps;
        world.finishOrder.push(k.id);
        k.place = world.finishOrder.length;
        if (k.isPlayer) {
          audio.sfx('finish');
          world.message = `Finish! You placed P${k.place}. Click or press R to race again.`;
          world.messageTimer = 99;
        } else {
          audio.sfx('lap');
        }
      } else {
        k.lap += 1;
        if (k.isPlayer) {
          audio.sfx('lap');
          world.message = `Lap ${k.lap}/${RACE.totalLaps}! Keep pushing!`;
          world.messageTimer = 1.5;
        }
      }
    }
  }
}

function emitTrail(world, k) {
  if (Math.abs(k.speed) < 40) return;
  if (world.particles.length > 180) return;
  if (Math.random() < 0.25) {
    world.particles.push({
      x: k.x - Math.cos(k.heading) * 14 + (Math.random() - 0.5) * 6,
      y: k.y - Math.sin(k.heading) * 14 + (Math.random() - 0.5) * 6,
      vx: (Math.random() - 0.5) * 10,
      vy: (Math.random() - 0.5) * 10,
      life: 0.5,
      maxLife: 0.5,
      size: 3 + Math.random() * 3,
      color: k.boostMs > 0 ? '#ffd36f' : 'rgba(255,255,255,0.35)',
    });
  }
}

function resolveKartCollisions(world, audio) {
  const karts = world.karts;
  for (let i = 0; i < karts.length; i++) {
    for (let j = i + 1; j < karts.length; j++) {
      const a = karts[i];
      const b = karts[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 1;
      const minD = 30;
      if (d < minD) {
        const overlap = (minD - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * overlap;
        a.y -= ny * overlap;
        b.x += nx * overlap;
        b.y += ny * overlap;
        const swap = (a.speed - b.speed) * 0.3;
        a.speed -= swap;
        b.speed += swap;
        a.hitFlashMs = 120;
        b.hitFlashMs = 120;
        if (Math.abs(swap) > 20) {
          world.cameraShake = Math.max(world.cameraShake, 0.15);
          if (a.isPlayer || b.isPlayer) audio.sfx('hit');
        }
      }
    }
  }
}

function updateBoxes(world, dt) {
  for (const box of world.boxes) {
    box.bob += dt * 3;
    if (!box.active) {
      box.respawn -= dt;
      if (box.respawn <= 0) box.active = true;
    }
  }
}

function updateHazards(world, dt) {
  for (const h of world.hazards) h.life -= dt;
  world.hazards = world.hazards.filter((h) => h.life > 0);
}

function resolveItemHits(world, audio) {
  for (const k of world.karts) {
    if (k.finished) continue;
    // pickup boxes
    for (const box of world.boxes) {
      if (!box.active) continue;
      const d = Math.hypot(k.x - box.x, k.y - box.y);
      if (d < 26) {
        box.active = false;
        box.respawn = 3.5;
        if (!k.item) {
          k.item = randomItem(world.rng);
          if (k.isPlayer) {
            world.message = `Picked up ${labelForItem(k.item)}! Press Space or click to use it.`;
            world.messageTimer = 1.8;
            audio.sfx('pickup');
          }
        } else if (k.isPlayer) {
          world.message = `Box bumped! You already have ${labelForItem(k.item)}.`;
          world.messageTimer = 1.0;
        }
        spawnBurst(world, box.x, box.y, '#fff6a8');
      }
    }

    // hazards
    for (const h of world.hazards) {
      const d = Math.hypot(k.x - h.x, k.y - h.y);
      if (d < 24) {
        if (k.shieldMs > 0) {
          k.shieldMs = 0;
          h.life = 0;
          spawnBurst(world, k.x, k.y, '#8fe7ff');
          if (k.isPlayer) { world.message = 'Umbrella Shield blocked a basket!'; world.messageTimer = 1.4; }
        } else {
          h.life = 0;
          k.slowMs = 1400;
          k.spinMs = 450;
          k.speed *= 0.4;
          k.hitFlashMs = 300;
          spawnBurst(world, k.x, k.y, '#b7ff8a');
          if (k.isPlayer || h.owner === world.player?.id) audio.sfx('hit');
          if (k.isPlayer) { world.message = 'Shopping basket! You spun out!'; world.messageTimer = 1.3; }
        }
      }
    }
  }
}

function randomItem(rng) {
  const roll = rng();
  if (roll < 0.34) return ITEM_TYPES.BOOST;
  if (roll < 0.62) return ITEM_TYPES.TURBO;
  if (roll < 0.82) return ITEM_TYPES.SHIELD;
  return ITEM_TYPES.SLOW;
}

function labelForItem(item) {
  if (item === ITEM_TYPES.BOOST) return 'Onigiri Boost';
  if (item === ITEM_TYPES.TURBO) return 'Hot Coffee Turbo';
  if (item === ITEM_TYPES.SHIELD) return 'Umbrella Shield';
  if (item === ITEM_TYPES.SLOW) return 'Basket Slow';
  return 'item';
}

export function useItem(world, k, audio) {
  if (!k.item || k.finished) return;
  const item = k.item;
  k.item = null;
  if (item === ITEM_TYPES.BOOST) {
    k.boostMs = 1200;
    k.speed = Math.max(k.speed, KART.maxSpeed * 1.05);
    spawnBurst(world, k.x, k.y, '#fff1a8');
    audio.sfx('boost');
    if (k.isPlayer) { world.message = 'Onigiri Boost! Yum speed!'; world.messageTimer = 1.2; }
  } else if (item === ITEM_TYPES.TURBO) {
    k.boostMs = 2000;
    k.speed = Math.max(k.speed, KART.maxSpeed * 1.2);
    spawnBurst(world, k.x, k.y, '#ffca8a');
    audio.sfx('boost');
    if (k.isPlayer) { world.message = 'Hot Coffee Turbo! Hold on!'; world.messageTimer = 1.2; }
  } else if (item === ITEM_TYPES.SHIELD) {
    k.shieldMs = 5000;
    spawnBurst(world, k.x, k.y, '#8fe7ff');
    audio.sfx('pickup');
    if (k.isPlayer) { world.message = 'Umbrella Shield is up!'; world.messageTimer = 1.2; }
  } else if (item === ITEM_TYPES.SLOW) {
    const behindX = k.x - Math.cos(k.heading) * 34;
    const behindY = k.y - Math.sin(k.heading) * 34;
    world.hazards.push({ x: behindX, y: behindY, life: 12, owner: k.id, bob: world.time });
    spawnBurst(world, behindX, behindY, '#b7ff8a');
    audio.sfx('pickup');
    if (k.isPlayer) { world.message = 'Basket dropped behind you!'; world.messageTimer = 1.2; }
  }
}

function spawnBurst(world, x, y, color) {
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU;
    world.particles.push({
      x, y,
      vx: Math.cos(a) * (30 + Math.random() * 50),
      vy: Math.sin(a) * (30 + Math.random() * 50),
      life: 0.5 + Math.random() * 0.3,
      maxLife: 0.8,
      size: 3 + Math.random() * 3,
      color,
    });
  }
}

function updateParticles(world, dt) {
  for (const p of world.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    p.vx *= 0.96;
    p.vy *= 0.96;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
}

function updateRanking(world) {
  const sorted = [...world.karts].sort((a, b) => {
    if (a.finished && b.finished) return a.place - b.place;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.totalProgress - a.totalProgress;
  });
  sorted.forEach((k, i) => { if (!k.finished) k.place = i + 1; });
}

function checkFinish(world, audio) {
  const allDone = world.karts.every((k) => k.finished);
  const playerDone = world.player?.finished;
  if (playerDone && world.state !== 'finished') {
    // let others finish in background briefly, but show finish screen
    world.state = 'finished';
    updateRanking(world);
    const p = world.player;
    world.message = `Night shift complete! You placed P${p.place}. Click or press R/Up to race again.`;
    world.messageTimer = 99;
    // mark unfinished with projected places
    const remaining = world.karts.filter((k) => !k.finished).sort((a,b)=>b.totalProgress-a.totalProgress);
    for (const k of remaining) {
      k.finished = true;
      k.finishTime = world.time;
      world.finishOrder.push(k.id);
      k.place = world.finishOrder.length;
    }
    updateRanking(world);
  }
  if (allDone && world.state !== 'finished') {
    world.state = 'finished';
    world.message = 'Race complete! Click or press R to race again.';
    world.messageTimer = 99;
  }
}

export function getStandings(world) {
  return [...world.karts].sort((a, b) => a.place - b.place);
}
