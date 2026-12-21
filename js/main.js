import { EPOCHS, TOTAL_DURATION, getEpochAtTime } from './epochs.js';
import { CosmicSimulation } from './simulation.js';
import { CosmicAudio } from './audio.js';

const container = document.getElementById('canvas-container');
const flashOverlay = document.getElementById('flash-overlay');

const epochIndexEl = document.getElementById('epoch-index');
const epochTimeEl = document.getElementById('epoch-time');
const epochTitleEl = document.getElementById('epoch-title');
const epochDescEl = document.getElementById('epoch-description');

const telemetryAgeEl = document.getElementById('telemetry-age');
const telemetryTempEl = document.getElementById('telemetry-temp');
const telemetryScaleEl = document.getElementById('telemetry-scale');

const centerPrompt = document.getElementById('center-prompt');
const btnStartJourney = document.getElementById('btn-start-journey');
const btnPlayPause = document.getElementById('btn-play-pause');
const iconPlay = document.getElementById('icon-play');
const iconPause = document.getElementById('icon-pause');
const btnRestart = document.getElementById('btn-restart');
const btnCameraMode = document.getElementById('btn-camera-mode');
const cameraModeLabel = document.getElementById('camera-mode-label');
const btnSpeed = document.getElementById('btn-speed');
const btnAudio = document.getElementById('btn-audio');
const iconAudioOff = document.getElementById('icon-audio-off');
const iconAudioOn = document.getElementById('icon-audio-on');
const audioEq = document.getElementById('audio-eq');
const audioLabel = document.getElementById('audio-label');
const volumeSlider = document.getElementById('volume-slider');
const audioUnlockBanner = document.getElementById('audio-unlock-banner');

const scrubber = document.getElementById('timeline-scrubber');
const progressFill = document.getElementById('progress-fill');
const timeCurrentEl = document.getElementById('time-current');
const timeTotalEl = document.getElementById('time-total');
const chapterMarkersEl = document.getElementById('chapter-markers');

// Initialize 3D Simulation & Audio
const sim = new CosmicSimulation(container, flashOverlay);
const audio = new CosmicAudio();

// Playback State (auto-starts like a video)
let currentTime = 0;
let isPlaying = true;
const speeds = [0.5, 1.0, 2.0, 4.0];
let speedIdx = 1;
let lastEpochId = null;

function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

timeTotalEl.textContent = formatTime(TOTAL_DURATION);
scrubber.max = String(TOTAL_DURATION);

function syncAudioUI() {
  const active = audio.enabled && audio.volume > 0;
  const audibleNow = audio.isAudible() && isPlaying;

  btnAudio.classList.toggle('active', active);
  iconAudioOff.classList.toggle('hidden', active);
  iconAudioOn.classList.toggle('hidden', !active);
  audioEq.classList.toggle('hidden', !active);
  audioEq.classList.toggle('paused', !audibleNow);
  audioLabel.textContent = active ? 'FX On' : 'Muted';

  // Show subtle unlock banner only if user wants sound ON, playback is running, and browser hasn't unlocked audio yet
  const needsGesture = audio.enabled && !audio.unlocked;
  audioUnlockBanner.classList.toggle('hidden', !needsGesture);
}

audio.onStateChange = syncAudioUI;

// Attempt immediate unlock & auto-unlock on first user gesture anywhere
audio.unlock().then(syncAudioUI);
function handleFirstGesture(e) {
  if (e && e.target && e.target.closest && e.target.closest('#btn-audio')) return;
  if (!audio.unlocked && audio.enabled) {
    audio.unlock().then(() => {
      syncAudioUI();
      if (audio.unlocked) {
        window.removeEventListener('pointerdown', handleFirstGesture);
        window.removeEventListener('keydown', handleFirstGesture);
      }
    });
  }
}
window.addEventListener('pointerdown', handleFirstGesture, { passive: true });
window.addEventListener('keydown', handleFirstGesture, { passive: true });

// Build clickable chapter markers on the timeline
const chapterDots = EPOCHS.map((ep) => {
  const dot = document.createElement('button');
  dot.type = 'button';
  dot.className = 'chapter-dot';
  dot.style.left = `${(ep.start / TOTAL_DURATION) * 100}%`;
  dot.dataset.title = `${ep.index}. ${ep.shortTitle}`;
  dot.setAttribute('aria-label', `Jump to ${ep.title}`);
  dot.addEventListener('click', () => {
    currentTime = ep.start;
    lastEpochId = null;
    if (!isPlaying) setPlaying(true);
    updateUI();
    audio.unlock().then(() => {
      audio.onEpochEnter(ep.id, true);
    });
  });
  chapterMarkersEl.appendChild(dot);
  return { ep, dot };
});

function setPlaying(playing) {
  isPlaying = playing;
  iconPlay.classList.toggle('hidden', playing);
  iconPause.classList.toggle('hidden', !playing);
  if (playing) {
    centerPrompt.classList.add('fade-out');
  }
  syncAudioUI();
}

function setAutoCamera(enabled) {
  sim.autoCamera = enabled;
  btnCameraMode.classList.toggle('active', enabled);
  cameraModeLabel.textContent = enabled ? 'Auto Cam' : 'Free Orbit';
}

// Switch to Free Orbit if user drags the 3D scene
sim.onUserCameraInteract = () => {
  if (sim.autoCamera) {
    setAutoCamera(false);
  }
};

function updateUI() {
  const pct = (currentTime / TOTAL_DURATION) * 100;
  progressFill.style.width = `${pct}%`;
  scrubber.value = currentTime.toFixed(2);
  timeCurrentEl.textContent = formatTime(currentTime);

  const epoch = getEpochAtTime(currentTime);
  if (epoch.id !== lastEpochId) {
    lastEpochId = epoch.id;
    epochIndexEl.textContent = `EPOCH 0${epoch.index} / 0${EPOCHS.length}`;
    epochTitleEl.textContent = epoch.title;
    epochDescEl.textContent = epoch.description;
    telemetryAgeEl.textContent = epoch.cosmicAge;
    telemetryTempEl.textContent = epoch.temperature;
    telemetryScaleEl.textContent = epoch.scale;

    chapterDots.forEach(({ ep, dot }) => {
      dot.classList.toggle('active', ep.id === epoch.id);
    });
  }
  epochTimeEl.textContent = `t = ${currentTime.toFixed(1)} s`;
}

// Event Listeners
audioUnlockBanner.addEventListener('click', () => {
  audio.unlock().then(() => {
    audio.playUiClick(740);
    syncAudioUI();
  });
});

btnStartJourney.addEventListener('click', () => {
  audio.unlock().then(() => audio.playUiClick(620));
  if (currentTime >= TOTAL_DURATION - 0.2) {
    currentTime = 0;
  }
  setPlaying(true);
});

btnPlayPause.addEventListener('click', () => {
  audio.unlock().then(() => audio.playUiClick(isPlaying ? 420 : 580));
  if (!isPlaying && currentTime >= TOTAL_DURATION - 0.2) {
    currentTime = 0;
  }
  setPlaying(!isPlaying);
});

btnRestart.addEventListener('click', () => {
  audio.unlock().then(() => audio.playUiClick(520));
  currentTime = 0;
  lastEpochId = null;
  setAutoCamera(true);
  setPlaying(true);
  updateUI();
});

btnCameraMode.addEventListener('click', () => {
  audio.unlock().then(() => audio.playUiClick(640));
  setAutoCamera(!sim.autoCamera);
});

btnSpeed.addEventListener('click', () => {
  audio.unlock().then(() => audio.playUiClick(700));
  speedIdx = (speedIdx + 1) % speeds.length;
  btnSpeed.textContent = `${speeds[speedIdx].toFixed(1)}x`;
});

btnAudio.addEventListener('click', () => {
  if (!audio.unlocked && audio.enabled) {
    audio.unlock().then(() => {
      audio.playUiClick(660);
      syncAudioUI();
    });
    return;
  }
  audio.toggle();
  syncAudioUI();
});

volumeSlider.addEventListener('input', (e) => {
  const val = parseFloat(e.target.value);
  audio.unlock().then(() => {
    audio.setVolume(val);
    syncAudioUI();
  });
});

scrubber.addEventListener('input', (e) => {
  audio.unlock();
  currentTime = parseFloat(e.target.value);
  updateUI();
});

// Keyboard shortcuts
window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  if (e.code === 'Space') {
    e.preventDefault();
    btnPlayPause.click();
  } else if (e.code === 'ArrowRight') {
    audio.unlock().then(() => audio.playUiClick(680));
    currentTime = Math.min(TOTAL_DURATION, currentTime + 3);
    updateUI();
  } else if (e.code === 'ArrowLeft') {
    audio.unlock().then(() => audio.playUiClick(480));
    currentTime = Math.max(0, currentTime - 3);
    updateUI();
  } else if (e.key === 'r' || e.key === 'R') {
    btnRestart.click();
  } else if (e.key === 'c' || e.key === 'C') {
    btnCameraMode.click();
  } else if (e.key === 'm' || e.key === 'M') {
    btnAudio.click();
  }
});

// Start playing immediately on load
setPlaying(true);
updateUI();
syncAudioUI();

// Animation Loop
let lastFrame = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;

  if (isPlaying) {
    currentTime += dt * speeds[speedIdx];
    if (currentTime >= TOTAL_DURATION) {
      currentTime = TOTAL_DURATION;
      setPlaying(false);
      btnStartJourney.querySelector('span').textContent = 'Replay Journey';
      centerPrompt.classList.remove('fade-out');
    }
    updateUI();
  }

  sim.update(currentTime);
  audio.update(currentTime, isPlaying, lastEpochId, dt);
}

requestAnimationFrame(animate);
