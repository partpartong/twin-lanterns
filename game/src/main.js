// Twin Lanterns — game engine.
//
// Two painted panels sit side by side; the right one carries seven quiet
// mutations. Click either panel where they disagree. Finds ring both panels
// in gold and climb a pentatonic scale; misses cost five seconds and shake
// the frame. Three scenes, three hints for the whole run, and a score that
// rewards speed and clean play. Keyboard players get a reticle (arrows +
// Enter), H hints, P pauses, M mutes, R restarts the scene.
//
// Screenshot mode: ?shot=title|market|harbour|garden renders a composed
// still (a few differences already ringed) for the entry dossier.

import { SCENES, PANEL_W, PANEL_H } from "./scenes.js";
import { LanternAudio } from "./audio.js";

const VIEW_W = 1280;
const VIEW_H = 720;
const PANEL_Y = 132;
const LEFT_X = 24;
const RIGHT_X = VIEW_W - 24 - PANEL_W;
const MISS_PENALTY = 5;
const TOTAL_HINTS = 3;

const canvas = document.getElementById("stage");
const ctx = canvas.getContext("2d");
const announcer = document.getElementById("announcer");
const audio = new LanternAudio();

const params = new URLSearchParams(location.search);
const shotMode = params.get("shot");

const game = {
  state: "title", // title | playing | paused | cleared | failed | finished
  sceneIndex: 0,
  found: new Set(),
  score: 0,
  sceneScore: 0,
  hintsLeft: TOTAL_HINTS,
  timeLeft: 0,
  mistakes: 0,
  streak: 0,
  bestStreak: 0,
  shake: 0,
  flash: null, // {x, y, panel, kind, until}
  hintPulse: null, // {diff, until}
  reticle: { panel: 0, x: PANEL_W / 2, y: PANEL_H / 2, visible: false },
  lastTickSecond: -1,
  startedAt: 0,
  message: "",
};

function announce(text) {
  announcer.textContent = text;
}

function scene() {
  return SCENES[game.sceneIndex];
}

function fitCanvas() {
  const scale = Math.min(innerWidth / VIEW_W, innerHeight / VIEW_H);
  const dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(VIEW_W * dpr);
  canvas.height = Math.round(VIEW_H * dpr);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

addEventListener("resize", fitCanvas);
fitCanvas();

// ---------------------------------------------------------------------------
// Flow
// ---------------------------------------------------------------------------

function startRun() {
  game.score = 0;
  game.hintsLeft = TOTAL_HINTS;
  game.mistakes = 0;
  game.bestStreak = 0;
  game.startedAt = performance.now();
  startScene(0);
}

function startScene(index) {
  game.sceneIndex = index;
  game.found = new Set();
  game.sceneScore = 0;
  game.streak = 0;
  game.timeLeft = scene().seconds;
  game.lastTickSecond = -1;
  game.flash = null;
  game.hintPulse = null;
  game.state = "playing";
  announce(
    `${scene().name}. Find ${scene().differences.length} differences in ${scene().seconds} seconds.`,
  );
}

function finishScene(cleared) {
  if (cleared) {
    const timeBonus = Math.round(game.timeLeft) * 4;
    game.sceneScore += timeBonus;
    game.score += game.sceneScore;
    audio.sceneClear();
    game.state = game.sceneIndex === SCENES.length - 1 ? "finished" : "cleared";
    game.message =
      game.state === "finished"
        ? `All three scenes cleared. Final score ${game.score}.`
        : `${scene().name} cleared, time bonus ${timeBonus}. Score ${game.score}.`;
  } else {
    audio.sceneFailed();
    game.state = "failed";
    game.message = `The lanterns dimmed. ${game.found.size} of ${scene().differences.length} found in ${scene().name}.`;
  }
  announce(game.message);
  saveBest();
}

function saveBest() {
  try {
    const best = Number(localStorage.getItem("twin-lanterns-best") || 0);
    if (game.score > best) localStorage.setItem("twin-lanterns-best", String(game.score));
  } catch {
    /* private mode: best score simply doesn't persist */
  }
}

function bestScore() {
  try {
    return Number(localStorage.getItem("twin-lanterns-best") || 0);
  } catch {
    return 0;
  }
}

// ---------------------------------------------------------------------------
// Guessing
// ---------------------------------------------------------------------------

function guess(panel, x, y) {
  if (game.state !== "playing") return;
  const hit = scene().differences.find(
    (d) => !game.found.has(d.id) && Math.hypot(d.x - x, d.y - y) <= d.r,
  );
  const now = performance.now();
  if (hit) {
    game.found.add(hit.id);
    game.streak += 1;
    game.bestStreak = Math.max(game.bestStreak, game.streak);
    const gained = 100 + (game.streak - 1) * 25;
    game.sceneScore += gained;
    game.flash = { x: hit.x, y: hit.y, panel, kind: "found", until: now + 650 };
    if (game.hintPulse && game.hintPulse.diff.id === hit.id) game.hintPulse = null;
    audio.found();
    announce(
      `Found: ${hit.label}. ${game.found.size} of ${scene().differences.length}. Plus ${gained}.`,
    );
    if (game.found.size === scene().differences.length) finishScene(true);
  } else {
    // Clicking an already-found difference is a gentle no-op, not a miss.
    const already = scene().differences.some(
      (d) => game.found.has(d.id) && Math.hypot(d.x - x, d.y - y) <= d.r,
    );
    if (already) return;
    game.mistakes += 1;
    game.streak = 0;
    game.timeLeft = Math.max(0, game.timeLeft - MISS_PENALTY);
    game.shake = 9;
    game.flash = { x, y, panel, kind: "miss", until: now + 500 };
    audio.missed();
    announce(`Not there. Minus ${MISS_PENALTY} seconds.`);
    if (game.timeLeft <= 0) finishScene(false);
  }
}

function useHint() {
  if (game.state !== "playing" || game.hintsLeft <= 0) return;
  const remaining = scene().differences.filter((d) => !game.found.has(d.id));
  if (!remaining.length) return;
  const diff = remaining[Math.floor(Math.random() * remaining.length)];
  game.hintsLeft -= 1;
  game.hintPulse = { diff, until: performance.now() + 2600 };
  game.sceneScore = Math.max(0, game.sceneScore - 40);
  audio.hint();
  announce(`Hint: look where the lantern light pulses. ${game.hintsLeft} hints left.`);
}

// ---------------------------------------------------------------------------
// Drawing
// ---------------------------------------------------------------------------

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function backdrop() {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, "#241a4d");
  g.addColorStop(1, "#120c2a");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Faint hanging lanterns along the top edge.
  for (let i = 0; i < 9; i++) {
    const x = 80 + i * 140;
    const sway = Math.sin(performance.now() / 1400 + i * 1.3) * 4;
    ctx.strokeStyle = "rgba(255,214,150,0.25)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + sway, 26);
    ctx.stroke();
    const glow = ctx.createRadialGradient(x + sway, 38, 0, x + sway, 38, 30);
    glow.addColorStop(0, "rgba(255,180,90,0.35)");
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(x + sway - 30, 8, 60, 60);
    ctx.fillStyle = i % 2 ? "#e74c3c" : "#f39c3c";
    ctx.beginPath();
    ctx.ellipse(x + sway, 38, 10, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPanel(panelX, mutations, now) {
  ctx.save();
  roundRect(panelX, PANEL_Y, PANEL_W, PANEL_H, 12);
  ctx.clip();
  ctx.translate(panelX, PANEL_Y);
  scene().paint(ctx, mutations);
  // Found rings appear on both panels so the pair stays readable.
  for (const d of scene().differences) {
    if (!game.found.has(d.id)) continue;
    ctx.strokeStyle = "#ffd166";
    ctx.lineWidth = 4;
    ctx.shadowColor = "rgba(255,190,80,0.9)";
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(d.x, d.y, Math.min(d.r, 44), 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }
  // Hint pulse: expanding rings around one unfound difference.
  if (game.hintPulse && now < game.hintPulse.until) {
    const d = game.hintPulse.diff;
    const phase = (now % 900) / 900;
    ctx.strokeStyle = `rgba(255,240,180,${0.9 - phase * 0.7})`;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(d.x, d.y, 14 + phase * 46, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "rgba(255,240,180,0.95)";
    ctx.beginPath();
    ctx.arc(d.x, d.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = "rgba(255,214,150,0.45)";
  ctx.lineWidth = 2;
  roundRect(panelX, PANEL_Y, PANEL_W, PANEL_H, 12);
  ctx.stroke();
}

function drawFlash(now) {
  if (!game.flash || now > game.flash.until) return;
  const { x, y, panel, kind, until } = game.flash;
  const left = (until - now) / 650;
  const px = (panel === 0 ? LEFT_X : RIGHT_X) + x;
  const py = PANEL_Y + y;
  ctx.save();
  ctx.globalAlpha = Math.min(1, left + 0.25);
  if (kind === "found") {
    ctx.strokeStyle = "#ffe9a8";
    ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + (1 - left) * 0.6;
      const r0 = 18 + (1 - left) * 26;
      ctx.beginPath();
      ctx.moveTo(px + Math.cos(a) * r0, py + Math.sin(a) * r0);
      ctx.lineTo(px + Math.cos(a) * (r0 + 13), py + Math.sin(a) * (r0 + 13));
      ctx.stroke();
    }
  } else {
    ctx.strokeStyle = "#ff7b6b";
    ctx.lineWidth = 4;
    const r = 13;
    ctx.beginPath();
    ctx.moveTo(px - r, py - r);
    ctx.lineTo(px + r, py + r);
    ctx.moveTo(px + r, py - r);
    ctx.lineTo(px - r, py + r);
    ctx.stroke();
  }
  ctx.restore();
}

function drawReticle() {
  if (!game.reticle.visible || game.state !== "playing") return;
  const px = (game.reticle.panel === 0 ? LEFT_X : RIGHT_X) + game.reticle.x;
  const py = PANEL_Y + game.reticle.y;
  ctx.strokeStyle = "#fff3cf";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(px, py, 17, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  for (const [dx, dy] of [[-26, 0], [26, 0], [0, -26], [0, 26]]) {
    ctx.moveTo(px + dx * 0.72, py + dy * 0.72);
    ctx.lineTo(px + dx, py + dy);
  }
  ctx.stroke();
}

function hud() {
  ctx.fillStyle = "#f7ecc8";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.font = "bold 30px Georgia, serif";
  ctx.fillText("Twin Lanterns", 28, 84);
  ctx.font = "italic 17px Georgia, serif";
  ctx.fillStyle = "#cbb8e8";
  ctx.fillText(`${scene().name} — ${scene().tagline}`, 28, 110);

  const total = scene().differences.length;
  ctx.textAlign = "center";
  ctx.font = "bold 24px Georgia, serif";
  ctx.fillStyle = "#f7ecc8";
  ctx.fillText(`Found ${game.found.size} / ${total}`, VIEW_W / 2 - 150, 84);
  // Lantern pips for progress.
  for (let i = 0; i < total; i++) {
    const x = VIEW_W / 2 - 150 - (total - 1) * 15 + i * 30;
    ctx.fillStyle = i < game.found.size ? "#ffb84d" : "rgba(255,214,150,0.22)";
    ctx.beginPath();
    ctx.ellipse(x, 112, 8, 10.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const seconds = Math.max(0, Math.ceil(game.timeLeft));
  const mm = Math.floor(seconds / 60);
  const ss = String(seconds % 60).padStart(2, "0");
  ctx.font = "bold 34px Georgia, serif";
  ctx.fillStyle = seconds <= 20 && game.state === "playing" ? "#ff8a75" : "#f7ecc8";
  ctx.fillText(`${mm}:${ss}`, VIEW_W / 2 + 90, 88);

  ctx.textAlign = "right";
  ctx.font = "bold 24px Georgia, serif";
  ctx.fillStyle = "#f7ecc8";
  ctx.fillText(`Score ${game.score + game.sceneScore}`, VIEW_W - 28, 78);
  ctx.font = "17px Georgia, serif";
  ctx.fillStyle = "#cbb8e8";
  const hints = "✦".repeat(game.hintsLeft) + "·".repeat(TOTAL_HINTS - game.hintsLeft);
  ctx.fillText(`Hints ${hints}   H hint · P pause · M ${audio.muted ? "unmute" : "mute"}`, VIEW_W - 28, 108);

  // Scene progress dots, bottom centre.
  SCENES.forEach((s, i) => {
    const x = VIEW_W / 2 + (i - 1) * 34;
    ctx.fillStyle =
      i < game.sceneIndex || game.state === "finished"
        ? "#ffb84d"
        : i === game.sceneIndex
          ? "#f7ecc8"
          : "rgba(255,214,150,0.25)";
    ctx.beginPath();
    ctx.arc(x, VIEW_H - 30, i === game.sceneIndex ? 8 : 6, 0, Math.PI * 2);
    ctx.fill();
  });
}

function overlayCard(title, lines, prompt) {
  ctx.fillStyle = "rgba(10,6,28,0.62)";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 640;
  const h = 120 + lines.length * 34 + 70;
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2;
  ctx.fillStyle = "rgba(32,22,64,0.96)";
  roundRect(x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,214,150,0.55)";
  ctx.lineWidth = 2;
  roundRect(x, y, w, h, 18);
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffd98a";
  ctx.font = "bold 42px Georgia, serif";
  ctx.fillText(title, VIEW_W / 2, y + 58);
  ctx.fillStyle = "#f3e9d2";
  ctx.font = "20px Georgia, serif";
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, y + 116 + i * 34));
  ctx.fillStyle = "#ffb84d";
  ctx.font = "bold 22px Georgia, serif";
  ctx.fillText(prompt, VIEW_W / 2, y + h - 42);
}

function draw(now) {
  backdrop();
  ctx.save();
  if (game.shake > 0.2) {
    ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
  }
  const allMutations = new Set(scene().differences.map((d) => d.id));
  drawPanel(LEFT_X, new Set(), now);
  drawPanel(RIGHT_X, allMutations, now);
  ctx.restore();
  drawFlash(now);
  drawReticle();
  hud();

  if (game.state === "title") {
    overlayCard(
      "Twin Lanterns",
      [
        "Two pictures, almost the same. Seven differences hide in each pair.",
        "Click either picture where they disagree — misses cost five seconds.",
        "Three scenes: a night market, a harbour at dawn, a tea garden.",
        bestScore() > 0 ? `Best score so far: ${bestScore()}.` : "You carry three hints for the whole run.",
      ],
      "Click or press Enter to begin",
    );
  } else if (game.state === "paused") {
    overlayCard("Paused", ["The lanterns wait for you."], "Press P or click to resume");
  } else if (game.state === "cleared") {
    overlayCard(
      `${scene().name} — cleared`,
      [
        `Every difference found. Scene score ${game.sceneScore}.`,
        `Mistakes so far: ${game.mistakes}. Hints left: ${game.hintsLeft}.`,
      ],
      "Click or press Enter for the next scene",
    );
  } else if (game.state === "failed") {
    const missed = scene()
      .differences.filter((d) => !game.found.has(d.id))
      .map((d) => `• ${d.label}`);
    overlayCard(
      "The lanterns dimmed",
      [`You found ${game.found.size} of ${scene().differences.length}. Still hidden:`, ...missed],
      "Click or press Enter to retry the scene",
    );
  } else if (game.state === "finished") {
    overlayCard(
      "All lanterns lit",
      [
        `Final score ${game.score} — mistakes ${game.mistakes}, best streak ${game.bestStreak}.`,
        `Hints unused: ${game.hintsLeft}. Best score: ${Math.max(bestScore(), game.score)}.`,
      ],
      "Click or press Enter to play again",
    );
  }
}

// ---------------------------------------------------------------------------
// Loop
// ---------------------------------------------------------------------------

let previous = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - previous) / 1000);
  previous = now;
  if (game.state === "playing" && !shotMode) {
    game.timeLeft -= dt;
    const whole = Math.ceil(game.timeLeft);
    if (whole !== game.lastTickSecond) {
      game.lastTickSecond = whole;
      if (whole <= 10 && whole > 0) audio.tick();
    }
    if (game.timeLeft <= 0) {
      game.timeLeft = 0;
      finishScene(false);
    }
  }
  game.shake *= Math.pow(0.0018, dt);
  draw(now);
  requestAnimationFrame(frame);
}

// ---------------------------------------------------------------------------
// Input
// ---------------------------------------------------------------------------

function toView(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
    y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
  };
}

function advance() {
  audio.uiClick();
  if (game.state === "title" || game.state === "finished") startRun();
  else if (game.state === "cleared") startScene(game.sceneIndex + 1);
  else if (game.state === "failed") startScene(game.sceneIndex);
  else if (game.state === "paused") game.state = "playing";
}

canvas.addEventListener("pointerdown", (event) => {
  audio.wake();
  const { x, y } = toView(event);
  if (game.state !== "playing") {
    advance();
    return;
  }
  game.reticle.visible = false;
  for (const [panel, panelX] of [[0, LEFT_X], [1, RIGHT_X]]) {
    if (x >= panelX && x <= panelX + PANEL_W && y >= PANEL_Y && y <= PANEL_Y + PANEL_H) {
      guess(panel, x - panelX, y - PANEL_Y);
      return;
    }
  }
});

addEventListener("keydown", (event) => {
  audio.wake();
  const key = event.key.toLowerCase();
  if (key === "m") {
    audio.setMuted(!audio.muted);
    announce(audio.muted ? "Muted." : "Sound on.");
    return;
  }
  if (game.state !== "playing") {
    if (key === "enter" || key === " ") {
      event.preventDefault();
      advance();
    }
    return;
  }
  const step = event.shiftKey ? 42 : 14;
  const r = game.reticle;
  if (key.startsWith("arrow")) {
    event.preventDefault();
    r.visible = true;
    if (key === "arrowleft") {
      r.x -= step;
      if (r.x < 0 && r.panel === 1) {
        r.panel = 0;
        r.x = PANEL_W - 8;
      }
    } else if (key === "arrowright") {
      r.x += step;
      if (r.x > PANEL_W && r.panel === 0) {
        r.panel = 1;
        r.x = 8;
      }
    } else if (key === "arrowup") r.y -= step;
    else if (key === "arrowdown") r.y += step;
    r.x = Math.max(4, Math.min(PANEL_W - 4, r.x));
    r.y = Math.max(4, Math.min(PANEL_H - 4, r.y));
  } else if (key === "enter" || key === " ") {
    event.preventDefault();
    r.visible = true;
    guess(r.panel, r.x, r.y);
  } else if (key === "h") useHint();
  else if (key === "p") {
    game.state = "paused";
    announce("Paused.");
  } else if (key === "r") {
    startScene(game.sceneIndex);
    announce(`${scene().name} restarted.`);
  }
});

// ---------------------------------------------------------------------------
// Screenshot stills for the dossier
// ---------------------------------------------------------------------------

if (shotMode) {
  const index = SCENES.findIndex((s) => s.id === shotMode);
  if (index >= 0) {
    startScene(index);
    // Ring a few differences so the still reads as mid-game.
    scene()
      .differences.slice(0, 3)
      .forEach((d) => game.found.add(d.id));
    game.sceneScore = 325;
    game.timeLeft = scene().seconds - 47;
  } else {
    startScene(0);
    game.state = "title";
  }
} else {
  startScene(0);
  game.state = "title";
}

requestAnimationFrame(frame);
