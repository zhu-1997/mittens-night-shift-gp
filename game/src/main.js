import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createWorld, updateWorld, useItem, startRace } from './world.js';
import { render } from './render.js';
import { installShots } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const audio = createAudio();
const world = createWorld();

const input = createInput(canvas, (action) => {
  if (action === 'useItem' || action === 'pointer') {
    if (world.state === 'title') {
      // start handled in update loop via consumePointer; also unlock audio
      audio.unlock();
    } else if (world.state === 'finished') {
      // restart handled in update loop via pointer/keys
      audio.unlock();
    } else {
      if (world.player && world.player.item) {
        useItem(world, world.player, audio);
      }
      audio.unlock();
    }
  }
  if (action === 'confirm') {
    if (world.state === 'title' || world.state === 'finished') {
      // handled by key state in world for simplicity
    }
  }
  if (action === 'restart') {
    startRace(world);
    audio.unlock();
    audio.sfx('start');
  }
  if (action === 'toggleMute') {
    audio.toggleMute();
  }
});

// expose for screenshot harness
window.render_game_to_text = () => {
  const p = world.player;
  const karts = [...world.karts].sort((a, b) => a.place - b.place).map((k) => ({
    name: k.name,
    isPlayer: k.isPlayer,
    x: Math.round(k.x),
    y: Math.round(k.y),
    lap: k.lap,
    place: k.place,
    finished: k.finished,
    item: k.item,
    speed: Math.round(k.speed),
  }));
  return JSON.stringify({
    mode: world.state,
    coordinateSystem: 'origin top-left, +x right, +y down, units pixels',
    countdownMs: Math.max(0, Math.round(world.countdown)),
    player: p ? {
      lap: p.lap,
      totalLaps: 3,
      place: p.place,
      item: p.item,
      x: Math.round(p.x),
      y: Math.round(p.y),
      speed: Math.round(p.speed),
      finished: p.finished,
    } : null,
    karts,
    activeBoxes: world.boxes.filter((b) => b.active).length,
    hazards: world.hazards.length,
    message: world.message,
  });
};

window.advanceTime = (ms) => {
  const steps = Math.max(1, Math.round(ms / (1000 / 60)));
  for (let i = 0; i < steps; i++) {
    updateWorld(world, 1 / 60, input, audio);
  }
  render(ctx, world);
};

installShots(world, { render: () => render(ctx, world), input, audio });

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  // restart on R/Up from finished handled partly here
  if (world.state === 'finished' && (input.move.up)) {
    startRace(world);
    audio.unlock();
    audio.sfx('start');
  }
  updateWorld(world, dt, input, audio);
  render(ctx, world);
  requestAnimationFrame(frame);
}

render(ctx, world);
requestAnimationFrame(frame);
