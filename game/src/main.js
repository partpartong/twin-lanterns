// Twin Lanterns — a spot-the-difference game across three painted scenes:
// a night market, a harbour at dawn and a tea garden. Click either picture
// where it differs from its twin. Wrong clicks cost time, hints are scarce,
// and the clock is always ticking.

import { SCENES, PANEL_W, PANEL_H } from "./scenes.js";
import {
  foundChime,
  wrongThud,
  hintBell,
  tickWarn,
  sceneFanfare,
  loseFall,
  startAmbience,
  setMuted,
  isMuted,
} from "./audio.js";

const W = 1280;
const H = 720;
const PANEL_Y = 148;
const PANEL_X = [36, 664];
const WRONG_PENALTY = 6; // seconds docked per wrong click
const HINTS_PER_SCENE = 3;

const canvas = document.getElementById("game");
const g = canvas.getContext("2d");
const statusEl = document.getElementById("status");

const params = new URLSearchParams(location.search);
const shotMode = params.get("shot");

const state = {
  screen: "title", // title | play | sceneClear | gameOver | victory
  sceneIndex: 0,
  found: new Set(),
  score: 0,
  combo: 0,
  bestCombo: 0,
  mistakes: 0,
  hintsLeft: HINTS_PER_SCENE,
  timeLeft: 0,
  paused: false,
  hint: null, // {x, y, until}
  flashes: [], // {x, y, panel, kind, born}
  banner: null, // {text, until}
  reticle: { panel: 0, x: PANEL_W / 2, y: PANEL_H / 2, visible: false },
  shakeUntil: 0,
  lastTickSecond: -1,
  startedAt: 0,
};

function scene() {
  return SCENES[state.sceneIndex];
}

function remaining() {
  return scene().differences.length - state.found.size;
}

function announce(text) {
  statusEl.textContent = text;
}

function startScene(index, keepScore) {
  state.sceneIndex = index;
  state.found = new Set();
  state.combo = 0;
  state.hintsLeft = HINTS_PER_SCENE;
  state.timeLeft = scene().seconds;
  state.hint = null;
  state.flashes = [];
  state.paused = false;
  state.lastTickSecond = -1;
  if (!keepScore) {
    state.score = 0;
    state.mistakes = 0;
    state.bestCombo = 0;
  }
  state.screen = "play";
  state.banner = {
    text: `${scene().name} — find ${scene().differences.length} differences`,
    until: performance.now() + 2600,
  };
  announce(
    `${scene().name}. Find ${scene().differences.length} differences. ` +
      `Click either picture, or move the reticle with arrow keys and press Enter.`,
  );
}

function markAt(panel, x, y) {
  if (state.screen !== "play" || state.paused) return;
  const diffs = scene().differences;
  let hit = -1;
  let best = Infinity;
  diffs.forEach((d, i) => {
    if (state.found.has(i)) return;
    const dist = Math.hypot(d.x - x, d.y - y);
    if (dist <= d.r && dist < best) {
      best = dist;
      hit = i;
    }
  });
  const now = performance.now();
  if (hit >= 0) {
    state.found.add(hit);
    state.combo += 1;
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    const gained = 100 + (state.combo - 1) * 25;
    state.score += gained;
    state.flashes.push({ x: diffs[hit].x, y: diffs[hit].y, panel, kind: "found", born: now, text: `+${gained}` });
    foundChime(state.combo);
    announce(`Found: ${diffs[hit].label}. ${remaining()} remaining.`);
    if (remaining() === 0) finishScene();
  } else {
    state.combo = 0;
    state.mistakes += 1;
    state.timeLeft = Math.max(0, state.timeLeft - WRONG_PENALTY);
    state.shakeUntil = now + 320;
    state.flashes.push({ x, y, panel, kind: "wrong", born: now, text: `-${WRONG_PENALTY}s` });
    wrongThud();
    announce(`Not a difference. Minus ${WRONG_PENALTY} seconds. ${remaining()} remaining.`);
    if (state.timeLeft <= 0) timeUp();
  }
}

function finishScene() {
  const bonus = Math.round(state.timeLeft) * 5;
  state.score += bonus;
  sceneFanfare();
  if (state.sceneIndex >= SCENES.length - 1) {
    state.screen = "victory";
    announce(`You found every difference in all three scenes. Final score ${state.score}.`);
  } else {
    state.screen = "sceneClear";
    announce(`${scene().name} complete. Time bonus ${bonus}. Press Enter for the next scene.`);
  }
}

function timeUp() {
  state.screen = "gameOver";
  loseFall();
  announce(`Time is up in ${scene().name}. ${remaining()} differences stayed hidden. Press R to retry.`);
}

function useHint() {
  if (state.screen !== "play" || state.paused) return;
  if (state.hintsLeft <= 0) {
    state.banner = { text: "No hints left in this scene", until: performance.now() + 1600 };
    return;
  }
  const open = scene().differences.filter((_, i) => !state.found.has(i));
  if (!open.length) return;
  const pick = open[Math.floor(Math.random() * open.length)];
  state.hintsLeft -= 1;
  state.score = Math.max(0, state.score - 40);
  state.hint = { x: pick.x, y: pick.y, until: performance.now() + 2400 };
  hintBell();
  announce(`Hint: look near the glowing ring. ${state.hintsLeft} hints left.`);
}

// --------------------------------------------------------------------- input
function toLogical(evt) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((evt.clientX - rect.left) / rect.width) * W,
    y: ((evt.clientY - rect.top) / rect.height) * H,
  };
}

canvas.addEventListener("pointerdown", (evt) => {
  startAmbience();
  const p = toLogical(evt);
  if (state.screen === "title") {
    startScene(0, false);
    return;
  }
  if (state.screen === "sceneClear") {
    startScene(state.sceneIndex + 1, true);
    return;
  }
  if (state.screen === "gameOver") {
    startScene(state.sceneIndex, true);
    return;
  }
  if (state.screen === "victory") {
    startScene(0, false);
    return;
  }
  for (let panel = 0; panel < 2; panel++) {
    const lx = p.x - PANEL_X[panel];
    const ly = p.y - PANEL_Y;
    if (lx >= 0 && lx <= PANEL_W && ly >= 0 && ly <= PANEL_H) {
      state.reticle = { panel, x: lx, y: ly, visible: false };
      markAt(panel, lx, ly);
      return;
    }
  }
});

window.addEventListener("keydown", (evt) => {
  const key = evt.key;
  startAmbience();
  if (key === "m" || key === "M") {
    setMuted(!isMuted());
    state.banner = { text: isMuted() ? "Sound off" : "Sound on", until: performance.now() + 1200 };
    return;
  }
  if (state.screen === "title" && (key === "Enter" || key === " ")) {
    evt.preventDefault();
    startScene(0, false);
    return;
  }
  if (state.screen === "sceneClear" && (key === "Enter" || key === " ")) {
    evt.preventDefault();
    startScene(state.sceneIndex + 1, true);
    return;
  }
  if (state.screen === "gameOver" && (key === "r" || key === "R" || key === "Enter")) {
    startScene(state.sceneIndex, true);
    return;
  }
  if (state.screen === "victory" && (key === "r" || key === "R" || key === "Enter")) {
    startScene(0, false);
    return;
  }
  if (state.screen !== "play") return;
  const step = evt.shiftKey ? 6 : 22;
  const r = state.reticle;
  switch (key) {
    case "ArrowLeft":
      r.x = Math.max(8, r.x - step);
      r.visible = true;
      evt.preventDefault();
      break;
    case "ArrowRight":
      r.x = Math.min(PANEL_W - 8, r.x + step);
      r.visible = true;
      evt.preventDefault();
      break;
    case "ArrowUp":
      r.y = Math.max(8, r.y - step);
      r.visible = true;
      evt.preventDefault();
      break;
    case "ArrowDown":
      r.y = Math.min(PANEL_H - 8, r.y + step);
      r.visible = true;
      evt.preventDefault();
      break;
    case "Tab":
      r.panel = 1 - r.panel;
      r.visible = true;
      evt.preventDefault();
      break;
    case "Enter":
    case " ":
      evt.preventDefault();
      markAt(r.panel, r.x, r.y);
      break;
    case "h":
    case "H":
      useHint();
      break;
    case "r":
    case "R":
      startScene(state.sceneIndex, true);
      break;
    case "p":
    case "P":
      state.paused = !state.paused;
      announce(state.paused ? "Paused." : "Resumed.");
      break;
    case "1":
    case "2":
    case "3":
      startScene(Number(key) - 1, true);
      break;
  }
});

// ------------------------------------------------------------------- drawing
function rr(x, y, w, h, r, fill) {
  g.fillStyle = fill;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
}

function text(str, x, y, font, fill, align = "center") {
  g.font = font;
  g.fillStyle = fill;
  g.textAlign = align;
  g.textBaseline = "middle";
  g.fillText(str, x, y);
}

function drawBackdrop(now) {
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, "#171233");
  grad.addColorStop(0.6, "#241847");
  grad.addColorStop(1, "#331d4a");
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);
  // Hanging lanterns along the top edge.
  for (let i = 0; i < 9; i++) {
    const x = 70 + i * 142;
    const sway = Math.sin(now / 900 + i * 1.3) * 4;
    g.strokeStyle = "rgba(240,220,190,0.5)";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x + sway, 26);
    g.stroke();
    const colours = ["#e4572e", "#f2b544", "#d94f7a", "#39c2a5"];
    const glowGrad = g.createRadialGradient(x + sway, 40, 2, x + sway, 40, 34);
    glowGrad.addColorStop(0, "rgba(255,205,110,0.4)");
    glowGrad.addColorStop(1, "rgba(255,205,110,0)");
    g.fillStyle = glowGrad;
    g.beginPath();
    g.arc(x + sway, 40, 34, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = colours[i % 4];
    g.beginPath();
    g.ellipse(x + sway, 40, 13, 16, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#5b3a22";
    g.fillRect(x + sway - 5, 22, 10, 5);
    g.fillRect(x + sway - 5, 53, 10, 5);
  }
}

function drawPanel(panel, now) {
  const x0 = PANEL_X[panel];
  const shake =
    now < state.shakeUntil ? Math.sin(now / 28) * 4 * ((state.shakeUntil - now) / 320) : 0;
  // Frame.
  rr(x0 - 8 + shake, PANEL_Y - 8, PANEL_W + 16, PANEL_H + 16, 18, "#0f0b26");
  rr(x0 - 5 + shake, PANEL_Y - 5, PANEL_W + 10, PANEL_H + 10, 15, "#c98a2d");
  g.save();
  g.beginPath();
  g.roundRect(x0 + shake, PANEL_Y, PANEL_W, PANEL_H, 10);
  g.clip();
  g.translate(x0 + shake, PANEL_Y);
  scene().paint(g, panel === 1, shotMode ? 1400 : now);
  // Found markers: a ring on both twins.
  for (const i of state.found) {
    const d = scene().differences[i];
    const pulse = 1 + Math.sin(now / 260 + i) * 0.05;
    g.strokeStyle = "#39e6a3";
    g.lineWidth = 4.5;
    g.beginPath();
    g.arc(d.x, d.y, Math.min(d.r, 40) * pulse, 0, Math.PI * 2);
    g.stroke();
    g.strokeStyle = "rgba(255,255,255,0.85)";
    g.lineWidth = 1.8;
    g.beginPath();
    g.arc(d.x, d.y, Math.min(d.r, 40) * pulse + 4, 0, Math.PI * 2);
    g.stroke();
    // Check badge.
    g.fillStyle = "#0d7a52";
    g.beginPath();
    g.arc(d.x + Math.min(d.r, 40) * 0.78, d.y - Math.min(d.r, 40) * 0.78, 11, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#eafff4";
    g.lineWidth = 2.6;
    g.lineCap = "round";
    g.beginPath();
    const bx = d.x + Math.min(d.r, 40) * 0.78;
    const by = d.y - Math.min(d.r, 40) * 0.78;
    g.moveTo(bx - 5, by);
    g.lineTo(bx - 1.5, by + 4);
    g.lineTo(bx + 5.5, by - 4.5);
    g.stroke();
  }
  // Hint ring.
  if (state.hint && now < state.hint.until) {
    const a = 0.45 + Math.sin(now / 130) * 0.35;
    g.strokeStyle = `rgba(255,209,102,${a})`;
    g.lineWidth = 5;
    g.setLineDash([12, 9]);
    g.beginPath();
    g.arc(state.hint.x, state.hint.y, 58, now / 500, now / 500 + Math.PI * 2);
    g.stroke();
    g.setLineDash([]);
  }
  // Click flashes.
  state.flashes = state.flashes.filter((f) => now - f.born < 950);
  for (const f of state.flashes) {
    if (f.panel !== panel) continue;
    const age = (now - f.born) / 950;
    if (f.kind === "wrong") {
      g.strokeStyle = `rgba(255,84,84,${1 - age})`;
      g.lineWidth = 5;
      g.lineCap = "round";
      const s = 15;
      g.beginPath();
      g.moveTo(f.x - s, f.y - s);
      g.lineTo(f.x + s, f.y + s);
      g.moveTo(f.x + s, f.y - s);
      g.lineTo(f.x - s, f.y + s);
      g.stroke();
    }
    text(
      f.text,
      f.x,
      f.y - 34 - age * 26,
      "bold 24px Georgia, serif",
      f.kind === "found" ? `rgba(57,230,163,${1 - age})` : `rgba(255,120,120,${1 - age})`,
    );
  }
  // Keyboard reticle.
  if (state.reticle.visible && state.reticle.panel === panel && state.screen === "play") {
    const r = state.reticle;
    g.strokeStyle = "#ffd166";
    g.lineWidth = 3;
    g.beginPath();
    g.arc(r.x, r.y, 20, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.moveTo(r.x - 28, r.y);
    g.lineTo(r.x - 12, r.y);
    g.moveTo(r.x + 12, r.y);
    g.lineTo(r.x + 28, r.y);
    g.moveTo(r.x, r.y - 28);
    g.lineTo(r.x, r.y - 12);
    g.moveTo(r.x, r.y + 12);
    g.lineTo(r.x, r.y + 28);
    g.stroke();
  }
  g.restore();
  text(
    panel === 0 ? "ORIGINAL" : "TWIN",
    x0 + PANEL_W / 2,
    PANEL_Y + PANEL_H + 30,
    "bold 17px Georgia, serif",
    "rgba(246,227,197,0.85)",
  );
}

function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function drawHud(now) {
  text("TWIN LANTERNS", 40, 88, "bold 34px Georgia, serif", "#ffd166", "left");
  text(
    `${scene().name} · ${scene().subtitle} · scene ${state.sceneIndex + 1} of ${SCENES.length}`,
    40,
    118,
    "17px Georgia, serif",
    "rgba(246,227,197,0.8)",
    "left",
  );
  // Remaining counter — the heart of the HUD.
  const total = scene().differences.length;
  rr(468, 58, 344, 78, 16, "rgba(15,11,38,0.72)");
  g.strokeStyle = "#c98a2d";
  g.lineWidth = 2;
  g.beginPath();
  g.roundRect(468, 58, 344, 78, 16);
  g.stroke();
  text(
    `${state.found.size} / ${total} found`,
    640,
    80,
    "bold 27px Georgia, serif",
    "#eafff4",
  );
  text(
    remaining() === 1 ? "1 difference remains" : `${remaining()} differences remain`,
    640,
    104,
    "16px Georgia, serif",
    "#ffd166",
  );
  // Pips for each difference.
  for (let i = 0; i < total; i++) {
    const px = 640 + (i - (total - 1) / 2) * 24;
    g.fillStyle = state.found.has(i) ? "#39e6a3" : "rgba(246,227,197,0.28)";
    g.beginPath();
    g.arc(px, 124, 6, 0, Math.PI * 2);
    g.fill();
  }
  // Timer bar.
  const frac = Math.max(0, state.timeLeft / scene().seconds);
  rr(884, 66, 356, 22, 11, "rgba(15,11,38,0.72)");
  const urgent = state.timeLeft <= 20 && state.screen === "play";
  rr(887, 69, 350 * frac, 16, 8, urgent ? "#ff5454" : "#39c2a5");
  text(
    formatTime(state.timeLeft),
    1062,
    108,
    `bold 26px Georgia, serif`,
    urgent && Math.floor(now / 400) % 2 ? "#ff8a8a" : "#f6e3c5",
  );
  text(
    `Score ${state.score}   ·   Hints ${"●".repeat(state.hintsLeft)}${"○".repeat(HINTS_PER_SCENE - state.hintsLeft)}   ·   Combo ×${Math.max(1, state.combo)}`,
    1062,
    132,
    "16px Georgia, serif",
    "rgba(246,227,197,0.85)",
  );
  text(
    "Click a difference in either picture · H hint · Arrows + Enter mark · Tab switch twin · R restart · P pause · M mute",
    W / 2,
    H - 22,
    "15.5px Georgia, serif",
    "rgba(246,227,197,0.62)",
  );
  if (state.banner && now < state.banner.until) {
    const a = Math.min(1, (state.banner.until - now) / 500);
    g.globalAlpha = a;
    rr(340, 640, 600, 40, 20, "rgba(15,11,38,0.82)");
    text(state.banner.text, W / 2, 661, "bold 19px Georgia, serif", "#ffd166");
    g.globalAlpha = 1;
  }
}

function drawOverlay(title, lines, prompt) {
  g.fillStyle = "rgba(13,9,32,0.78)";
  g.fillRect(0, 0, W, H);
  rr(290, 168, 700, 384, 26, "rgba(26,18,54,0.96)");
  g.strokeStyle = "#c98a2d";
  g.lineWidth = 3;
  g.beginPath();
  g.roundRect(290, 168, 700, 384, 26);
  g.stroke();
  text(title, W / 2, 240, "bold 52px Georgia, serif", "#ffd166");
  lines.forEach((lineStr, i) => {
    text(lineStr, W / 2, 298 + i * 32, "20px Georgia, serif", "#f6e3c5");
  });
  const blink = 0.65 + Math.sin(performance.now() / 380) * 0.35;
  g.globalAlpha = shotMode ? 1 : blink;
  text(prompt, W / 2, 512, "bold 23px Georgia, serif", "#39e6a3");
  g.globalAlpha = 1;
}

function draw(now) {
  drawBackdrop(now);
  drawHud(now);
  drawPanel(0, now);
  drawPanel(1, now);
  if (state.paused && state.screen === "play") {
    drawOverlay("Paused", ["The lanterns wait for you."], "Press P to resume");
  } else if (state.screen === "title") {
    drawOverlay(
      "Twin Lanterns",
      [
        "Two pictures, painted almost alike — but not quite.",
        "Hunt the differences in the night market, the harbour",
        "at dawn and the tea garden before the clock runs out.",
        "",
        "Click either twin where it differs. Wrong clicks cost",
        "6 seconds. Three hints per scene, combos pay extra.",
      ],
      "Click or press Enter to begin",
    );
  } else if (state.screen === "sceneClear") {
    drawOverlay(
      `${scene().name} complete!`,
      [
        `Every difference found, with ${formatTime(state.timeLeft)} to spare.`,
        `Score so far: ${state.score} · best combo ×${state.bestCombo}`,
        `Next: ${SCENES[state.sceneIndex + 1].name} — ${SCENES[state.sceneIndex + 1].differences.length} differences await.`,
      ],
      "Click or press Enter for the next scene",
    );
  } else if (state.screen === "gameOver") {
    drawOverlay(
      "The lanterns dim…",
      [
        `Time ran out in ${scene().name}.`,
        `${remaining()} of ${scene().differences.length} differences stayed hidden.`,
        `Score: ${state.score} · mistakes: ${state.mistakes}`,
      ],
      "Click or press R to try this scene again",
    );
  } else if (state.screen === "victory") {
    drawOverlay(
      "Master of Twins!",
      [
        "You found every difference in all three scenes:",
        "the market, the harbour and the tea garden.",
        `Final score: ${state.score} · best combo ×${state.bestCombo} · mistakes: ${state.mistakes}`,
      ],
      "Click or press R to play again",
    );
  }
}

// ---------------------------------------------------------------------- loop
let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  if (state.screen === "play" && !state.paused && !shotMode) {
    state.timeLeft -= dt;
    const whole = Math.ceil(state.timeLeft);
    if (whole <= 10 && whole > 0 && whole !== state.lastTickSecond) {
      state.lastTickSecond = whole;
      tickWarn();
    }
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      timeUp();
    }
  }
  draw(now);
  requestAnimationFrame(frame);
}

function fitCanvas() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
window.addEventListener("resize", fitCanvas);
canvas.width = W;
canvas.height = H;
fitCanvas();

// Screenshot presets: real game states with markers found and several still
// hidden, so the cover shows exactly what the game asks of the player.
if (shotMode) {
  const presets = {
    market: { scene: 0, found: [0, 3, 4], time: 104, score: 375, combo: 3, hints: 2 },
    harbour: { scene: 1, found: [0, 3, 5, 8], time: 88, score: 950, combo: 4, hints: 2 },
    garden: { scene: 2, found: [1, 2, 5, 6], time: 121, score: 1525, combo: 4, hints: 1 },
    title: { scene: 0, found: [0, 3], time: 132, score: 225, combo: 2, hints: 3 },
  };
  const preset = presets[shotMode] || presets.market;
  startScene(preset.scene, false);
  state.found = new Set(preset.found);
  state.timeLeft = preset.time;
  state.score = preset.score;
  state.combo = preset.combo;
  state.hintsLeft = preset.hints;
  state.banner = null;
  if (shotMode === "title") state.screen = "title";
}

requestAnimationFrame(frame);
