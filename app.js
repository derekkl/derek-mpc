'use strict';

const TRACKS = [
  { name: 'KICK',    color: '#e94560' },
  { name: 'SNARE',   color: '#f5a623' },
  { name: 'HI-HAT',  color: '#7ed321' },
  { name: 'OPEN HAT',color: '#4a90e2' },
  { name: 'CLAP',    color: '#bd10e0' },
  { name: 'TOM',     color: '#ff6b6b' },
  { name: 'RIM',     color: '#50e3c2' },
  { name: 'COWBELL', color: '#f8e71c' },
];

const NUM_STEPS = 16;

// State
let audioCtx = null;
let isPlaying = false;
let currentStep = 0;
let nextStepTime = 0;
let timerID = null;

// grid[track][step] = true/false
const grid = TRACKS.map(() => Array(NUM_STEPS).fill(false));

// --- DOM ---

function buildUI() {
  const seq = document.getElementById('sequencer');

  // Step numbers row
  const nums = document.createElement('div');
  nums.className = 'step-numbers';
  const blank = document.createElement('div');
  blank.className = 'step-num';
  nums.appendChild(blank);
  for (let s = 0; s < NUM_STEPS; s++) {
    const n = document.createElement('div');
    n.className = 'step-num';
    n.textContent = s + 1;
    nums.appendChild(n);
  }
  seq.appendChild(nums);

  // Track rows
  TRACKS.forEach((track, t) => {
    const row = document.createElement('div');
    row.className = 'track';

    const label = document.createElement('div');
    label.className = 'track-label';
    label.textContent = track.name;
    row.appendChild(label);

    for (let s = 0; s < NUM_STEPS; s++) {
      const btn = document.createElement('button');
      btn.className = 'step';
      btn.dataset.track = t;
      btn.dataset.step = s;
      btn.addEventListener('click', () => {
        grid[t][s] = !grid[t][s];
        btn.classList.toggle('active', grid[t][s]);
        if (grid[t][s]) btn.style.background = track.color;
        else btn.style.background = '';
      });
      row.appendChild(btn);
    }

    seq.appendChild(row);
  });
}

function getStepEl(track, step) {
  return document.querySelector(`.step[data-track="${track}"][data-step="${step}"]`);
}

function highlightStep(step) {
  // Remove previous
  document.querySelectorAll('.step.playing').forEach(el => el.classList.remove('playing'));
  // Highlight current column
  for (let t = 0; t < TRACKS.length; t++) {
    getStepEl(t, step)?.classList.add('playing');
  }
}

// --- Audio synthesis ---

function getCtx() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  return audioCtx;
}

function playKick(time) {
  const ctx = getCtx();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain); gain.connect(ctx.destination);
  osc.frequency.setValueAtTime(150, time);
  osc.frequency.exponentialRampToValueAtTime(0.001, time + 0.5);
  gain.gain.setValueAtTime(1, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.5);
  osc.start(time); osc.stop(time + 0.5);
}

function playSnare(time) {
  const ctx = getCtx();
  // Noise burst
  const bufSize = ctx.sampleRate * 0.2;
  const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
  const noise = ctx.createBufferSource();
  noise.buffer = buf;
  const noiseGain = ctx.createGain();
  noise.connect(noiseGain); noiseGain.connect(ctx.destination);
  noiseGain.gain.setValueAtTime(0.8, time);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, time + 0.2);
  noise.start(time); noise.stop(time + 0.2);
  // Tone
  const osc = ctx.createOscillator();
  const oscGain = ctx.createGain();
  osc.connect(oscGain); oscGain.connect(ctx.destination);
  osc.frequency.setValueAtTime(180, time);
  oscGain.gain.setValueAtTime(0.5, time);
  oscGain.gain.exponentialRampToValueAtTime(0.001, time + 0.1);
  osc.start(time); osc.stop(time + 0.1);
}

function playHiHat(time, open = false) {
  const ctx = getCtx();
  const duration = open ? 0.4 : 0.05;
  const bufSize = ctx.sampleRate * duration;
  const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
  const noise = ctx.createBufferSource();
  noise.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.value = 7000;
  const gain = ctx.createGain();
  noise.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
  gain.gain.setValueAtTime(0.4, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
  noise.start(time); noise.stop(time + duration);
}

function playClap(time) {
  const ctx = getCtx();
  [0, 0.01, 0.02].forEach(offset => {
    const bufSize = ctx.sampleRate * 0.15;
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1200;
    const gain = ctx.createGain();
    noise.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
    gain.gain.setValueAtTime(0.6, time + offset);
    gain.gain.exponentialRampToValueAtTime(0.001, time + offset + 0.15);
    noise.start(time + offset); noise.stop(time + offset + 0.15);
  });
}

function playTom(time) {
  const ctx = getCtx();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain); gain.connect(ctx.destination);
  osc.frequency.setValueAtTime(100, time);
  osc.frequency.exponentialRampToValueAtTime(50, time + 0.3);
  gain.gain.setValueAtTime(0.8, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.3);
  osc.start(time); osc.stop(time + 0.3);
}

function playRim(time) {
  const ctx = getCtx();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.connect(gain); gain.connect(ctx.destination);
  osc.frequency.setValueAtTime(400, time);
  gain.gain.setValueAtTime(0.5, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.06);
  osc.start(time); osc.stop(time + 0.06);
}

function playCowbell(time) {
  const ctx = getCtx();
  [562, 845].forEach(freq => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.connect(gain); gain.connect(ctx.destination);
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.3, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.4);
    osc.start(time); osc.stop(time + 0.4);
  });
}

const PLAYERS = [playKick, playSnare, (t) => playHiHat(t, false), (t) => playHiHat(t, true), playClap, playTom, playRim, playCowbell];

// --- Scheduler ---

function scheduleStep(step, time) {
  highlightStep(step);
  for (let t = 0; t < TRACKS.length; t++) {
    if (grid[t][step]) PLAYERS[t](time);
  }
}

function scheduler() {
  const ctx = getCtx();
  const bpm = parseInt(document.getElementById('bpm').value) || 120;
  const swing = parseInt(document.getElementById('swing').value) / 100;
  const stepDuration = 60 / bpm / 4; // 16th notes

  while (nextStepTime < ctx.currentTime + 0.1) {
    // Apply swing to odd steps
    const swingOffset = (currentStep % 2 === 1) ? stepDuration * swing * 0.5 : 0;
    scheduleStep(currentStep, nextStepTime + swingOffset);
    nextStepTime += stepDuration;
    currentStep = (currentStep + 1) % NUM_STEPS;
  }

  timerID = setTimeout(scheduler, 25);
}

function start() {
  if (isPlaying) return;
  getCtx().resume();
  isPlaying = true;
  currentStep = 0;
  nextStepTime = getCtx().currentTime;
  scheduler();
  document.getElementById('btn-play').classList.add('playing');
}

function stop() {
  isPlaying = false;
  clearTimeout(timerID);
  document.querySelectorAll('.step.playing').forEach(el => el.classList.remove('playing'));
  document.getElementById('btn-play').classList.remove('playing');
}

function clearGrid() {
  stop();
  for (let t = 0; t < TRACKS.length; t++) {
    for (let s = 0; s < NUM_STEPS; s++) {
      grid[t][s] = false;
      const el = getStepEl(t, s);
      if (el) { el.classList.remove('active'); el.style.background = ''; }
    }
  }
}

// --- Init ---

buildUI();
document.getElementById('btn-play').addEventListener('click', start);
document.getElementById('btn-stop').addEventListener('click', stop);
document.getElementById('btn-clear').addEventListener('click', clearGrid);
