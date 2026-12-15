// Twin Lanterns — three hand-painted procedural scenes. Each painter draws the
// same picture twice; when `alt` is true it quietly changes a handful of
// details, and those changes are exactly the differences the player hunts.
// Panel-local coordinates: every scene is painted into a 580x470 box.

export const PANEL_W = 580;
export const PANEL_H = 470;

// Deterministic speckle so both panels share identical stars / ripples / petals.
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function circ(g, x, y, r, fill) {
  g.fillStyle = fill;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
}

function ring(g, x, y, r, stroke, width) {
  g.strokeStyle = stroke;
  g.lineWidth = width;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.stroke();
}

function box(g, x, y, w, h, fill) {
  g.fillStyle = fill;
  g.fillRect(x, y, w, h);
}

function rbox(g, x, y, w, h, r, fill) {
  g.fillStyle = fill;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
}

function tri(g, x1, y1, x2, y2, x3, y3, fill) {
  g.fillStyle = fill;
  g.beginPath();
  g.moveTo(x1, y1);
  g.lineTo(x2, y2);
  g.lineTo(x3, y3);
  g.closePath();
  g.fill();
}

function line(g, x1, y1, x2, y2, stroke, width) {
  g.strokeStyle = stroke;
  g.lineWidth = width;
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(x1, y1);
  g.lineTo(x2, y2);
  g.stroke();
}

function skyGrad(g, stops) {
  const grad = g.createLinearGradient(0, 0, 0, PANEL_H);
  for (const [at, colour] of stops) grad.addColorStop(at, colour);
  g.fillStyle = grad;
  g.fillRect(0, 0, PANEL_W, PANEL_H);
}

function glow(g, x, y, r, colour) {
  const grad = g.createRadialGradient(x, y, 2, x, y, r);
  grad.addColorStop(0, colour);
  grad.addColorStop(1, "rgba(255,190,90,0)");
  g.fillStyle = grad;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
}

// A paper lantern with ribs, a cap and a tassel.
function lantern(g, x, y, r, body, rib) {
  glow(g, x, y, r * 2.6, "rgba(255,196,96,0.35)");
  g.save();
  g.beginPath();
  g.ellipse(x, y, r * 0.82, r, 0, 0, Math.PI * 2);
  g.fillStyle = body;
  g.fill();
  g.clip();
  g.strokeStyle = rib;
  g.lineWidth = 1.6;
  for (const k of [-0.55, -0.28, 0, 0.28, 0.55]) {
    g.beginPath();
    g.ellipse(x, y, Math.abs(k) * r + 2, r, 0, 0, Math.PI * 2);
    g.stroke();
  }
  g.restore();
  box(g, x - r * 0.34, y - r - 4, r * 0.68, 6, "#5b3a22");
  box(g, x - r * 0.34, y + r - 2, r * 0.68, 6, "#5b3a22");
  line(g, x, y + r + 4, x, y + r + 16, "#d94f3d", 2.4);
  circ(g, x, y + r + 19, 3.4, "#f2b544");
}

function bunting(g, x1, y1, x2, y2, sag, colours, flipIndex) {
  const n = 9;
  g.strokeStyle = "rgba(30,24,48,0.75)";
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(x1, y1);
  g.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + sag, x2, y2);
  g.stroke();
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const px = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * ((x1 + x2) / 2) + t * t * x2;
    const py =
      (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * (Math.max(y1, y2) + sag) + t * t * y2;
    let colour = colours[i % colours.length];
    if (i === flipIndex) colour = "#39c2a5";
    tri(g, px - 11, py, px + 11, py, px, py + 24, colour);
  }
}

// ---------------------------------------------------------------- night market
function paintMarket(g, alt, t) {
  skyGrad(g, [
    [0, "#1b1f4b"],
    [0.55, "#3a2a63"],
    [1, "#6b3a5e"],
  ]);
  const stars = rng(7101);
  for (let i = 0; i < 90; i++) {
    const x = stars() * PANEL_W;
    const y = stars() * 240;
    const r = 0.8 + stars() * 1.7;
    circ(g, x, y, r, `rgba(255,246,214,${0.35 + stars() * 0.6})`);
  }
  // Moon: full in the left picture, a crescent in the right one. (difference 1)
  glow(g, 512, 58, 62, "rgba(255,240,190,0.4)");
  circ(g, 512, 58, 27, "#f7e8b8");
  circ(g, 502, 50, 5, "#e8d49a");
  circ(g, 520, 68, 4, "#e8d49a");
  if (alt) circ(g, 528, 48, 24, "#232257");

  // Ferris wheel silhouette behind the stalls.
  const wx = 472;
  const wy = 212;
  ring(g, wx, wy, 92, "#2c2450", 7);
  ring(g, wx, wy, 62, "rgba(44,36,80,0.8)", 4);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    line(g, wx, wy, wx + Math.cos(a) * 92, wy + Math.sin(a) * 92, "#2c2450", 4);
    const cx = wx + Math.cos(a) * 92;
    const cy = wy + Math.sin(a) * 92;
    // One cabin changes colour in the right picture. (difference 2)
    const cabin = alt && i === 6 ? "#39c2a5" : ["#e4572e", "#f2b544", "#d94f7a", "#7a5fd0"][i % 4];
    rbox(g, cx - 11, cy - 4, 22, 17, 5, cabin);
    box(g, cx - 7, cy, 14, 6, "rgba(255,244,200,0.9)");
  }
  line(g, wx - 46, 392, wx, wy, "#241d42", 9);
  line(g, wx + 46, 392, wx, wy, "#241d42", 9);
  circ(g, wx, wy, 11, "#f2b544");

  // Distant rooftops.
  g.fillStyle = "#2a2150";
  g.beginPath();
  g.moveTo(0, 330);
  for (const [x, y] of [[60, 300], [120, 322], [185, 296], [250, 320], [330, 302], [400, 326], [580, 318]]) {
    g.lineTo(x, y);
  }
  g.lineTo(PANEL_W, 470);
  g.lineTo(0, 470);
  g.closePath();
  g.fill();

  // String lights across the top.
  for (const [y0, sag] of [[66, 46], [104, 38]]) {
    g.strokeStyle = "rgba(20,16,40,0.8)";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(-6, y0);
    g.quadraticCurveTo(290, y0 + sag * 2, 586, y0 - 8);
    g.stroke();
    for (let i = 0; i <= 14; i++) {
      const tt = i / 14;
      const px = (1 - tt) * (1 - tt) * -6 + 2 * (1 - tt) * tt * 290 + tt * tt * 586;
      const py = (1 - tt) * (1 - tt) * y0 + 2 * (1 - tt) * tt * (y0 + sag * 2) + tt * tt * (y0 - 8);
      const warm = ["#ffd166", "#ff9e6d", "#ffe9a8"][i % 3];
      glow(g, px, py + 8, 15, "rgba(255,205,110,0.45)");
      circ(g, px, py + 8, 4.2, warm);
    }
  }

  // Bunting: one flag swaps colour in the right picture. (difference 3)
  bunting(g, 26, 150, 330, 138, 34, ["#e4572e", "#f2b544", "#d94f7a", "#7a5fd0"], alt ? 4 : -1);

  // Ground.
  box(g, 0, 392, PANEL_W, 78, "#43304f");
  box(g, 0, 392, PANEL_W, 7, "#5a4066");
  const cobble = rng(991);
  for (let i = 0; i < 46; i++) {
    const x = cobble() * PANEL_W;
    const y = 404 + cobble() * 58;
    g.strokeStyle = "rgba(255,220,180,0.13)";
    g.lineWidth = 2;
    g.beginPath();
    g.ellipse(x, y, 13 + cobble() * 12, 4.5, 0, 0, Math.PI * 2);
    g.stroke();
  }

  // Three market stalls.
  const stalls = [
    { x: 34, roof: "#c93b4a", stripe: "#f6e3c5", goods: ["#f2b544", "#e4572e", "#9bc53d"] },
    { x: 196, roof: "#2e7d6b", stripe: "#f6e3c5", goods: ["#d94f7a", "#f2b544", "#7a5fd0"] },
    { x: 352, roof: "#7a4a9e", stripe: "#f6e3c5", goods: ["#39c2a5", "#e4572e", "#ffd166"] },
  ];
  stalls.forEach((stall, si) => {
    const x = stall.x;
    box(g, x + 6, 300, 8, 96, "#4a2f22");
    box(g, x + 126, 300, 8, 96, "#4a2f22");
    box(g, x, 336, 140, 60, "#6b4630");
    box(g, x, 336, 140, 10, "#845c3e");
    // Goods: jars and fruit piles.
    for (let i = 0; i < 5; i++) {
      const gx = x + 16 + i * 27;
      rbox(g, gx, 312, 19, 26, 4, stall.goods[i % 3]);
      box(g, gx + 3, 306, 13, 7, "#3d2a1c");
      circ(g, gx + 9, 324, 5, "rgba(255,255,255,0.35)");
    }
    // Striped awning.
    for (let i = 0; i < 7; i++) {
      g.fillStyle = i % 2 ? stall.stripe : stall.roof;
      g.beginPath();
      g.moveTo(x - 8 + i * 22, 300);
      g.lineTo(x + 14 + i * 22, 300);
      g.lineTo(x + 6 + i * 22, 262);
      g.lineTo(x + i * 22, 262);
      g.closePath();
      g.fill();
      circ(g, x + 3 + i * 22, 302, 10, i % 2 ? stall.stripe : stall.roof);
    }
    // Hanging lanterns under each awning; the first stall's left lantern
    // turns teal in the right picture. (difference 4)
    const leftBody = alt && si === 0 ? "#39c2a5" : "#e4572e";
    lantern(g, x + 24, 322, 13, leftBody, "rgba(120,30,20,0.55)");
    lantern(g, x + 116, 322, 13, "#f2b544", "rgba(140,90,20,0.55)");
  });

  // Painted sign over the middle stall: the word changes. (difference 5)
  rbox(g, 206, 196, 128, 40, 8, "#3d2a1c");
  rbox(g, 211, 201, 118, 30, 6, "#f6e3c5");
  g.fillStyle = "#8c2f39";
  g.font = "bold 19px Georgia, serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(alt ? "SATE & KOPI" : "SATE & TEH", 270, 217);
  line(g, 222, 196, 222, 176, "#2c2450", 3);
  line(g, 318, 196, 318, 176, "#2c2450", 3);

  // Balloon seller's bunch at the left edge: one extra balloon. (difference 6)
  const balloons = [
    [52, 238, "#d94f7a"],
    [78, 222, "#f2b544"],
    [40, 268, "#39c2a5"],
    [84, 254, "#7a5fd0"],
  ];
  if (alt) balloons.push([104, 232, "#e4572e"]);
  for (const [bx, by, colour] of balloons) {
    g.strokeStyle = "rgba(240,230,210,0.65)";
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(66, 352);
    g.quadraticCurveTo(bx, by + 44, bx, by + 24);
    g.stroke();
    g.fillStyle = colour;
    g.beginPath();
    g.ellipse(bx, by, 17, 21, 0, 0, Math.PI * 2);
    g.fill();
    circ(g, bx - 6, by - 8, 4.5, "rgba(255,255,255,0.5)");
    tri(g, bx - 4, by + 20, bx + 4, by + 20, bx, by + 27, colour);
  }
  circ(g, 66, 352, 7, "#f2c094");
  rbox(g, 55, 358, 22, 38, 7, "#2e7d6b");

  // Crate stack by the third stall: the top crate vanishes. (difference 7)
  const crate = (x, y, colour) => {
    rbox(g, x, y, 46, 34, 3, colour);
    g.strokeStyle = "rgba(60,38,20,0.65)";
    g.lineWidth = 3;
    g.strokeRect(x + 3, y + 3, 40, 28);
    line(g, x + 3, y + 3, x + 43, y + 31, "rgba(60,38,20,0.5)", 3);
    line(g, x + 43, y + 3, x + 3, y + 31, "rgba(60,38,20,0.5)", 3);
  };
  crate(500, 402, "#a9743f");
  crate(506, 368, "#bd8547");
  if (!alt) crate(512, 334, "#a9743f");

  // A cat watching from the cobbles — gone in the right picture. (difference 8)
  if (!alt) {
    const cx = 322;
    const cy = 428;
    g.fillStyle = "#241d33";
    g.beginPath();
    g.ellipse(cx, cy, 21, 14, 0, 0, Math.PI * 2);
    g.fill();
    circ(g, cx + 18, cy - 12, 11, "#241d33");
    tri(g, cx + 10, cy - 20, cx + 14, cy - 31, cx + 18, cy - 20, "#241d33");
    tri(g, cx + 20, cy - 20, cx + 26, cy - 30, cx + 28, cy - 18, "#241d33");
    g.strokeStyle = "#241d33";
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(cx - 20, cy + 4);
    g.quadraticCurveTo(cx - 38, cy - 6, cx - 34, cy - 26);
    g.stroke();
    circ(g, cx + 21, cy - 13, 2.1, "#ffd166");
    circ(g, cx + 15, cy - 13, 2.1, "#ffd166");
  }

  // Drifting fireflies (same phase in both panels, so never a false clue).
  const flies = rng(4242);
  for (let i = 0; i < 12; i++) {
    const fx = flies() * PANEL_W;
    const fy = 250 + flies() * 150;
    const bob = Math.sin(t / 700 + i * 1.7) * 5;
    glow(g, fx, fy + bob, 9, "rgba(255,230,150,0.5)");
    circ(g, fx, fy + bob, 2, "#ffe9a8");
  }
}

// ---------------------------------------------------------------- harbour dawn
function paintHarbour(g, alt, t) {
  skyGrad(g, [
    [0, "#8ec9e8"],
    [0.45, "#f6c98b"],
    [0.72, "#f2a56b"],
    [1, "#e8836b"],
  ]);
  // Sun low over the water; its rays shorten in the right picture. (diff 1)
  glow(g, 300, 252, 120, "rgba(255,214,140,0.55)");
  g.strokeStyle = "rgba(255,196,96,0.85)";
  g.lineWidth = 5;
  g.lineCap = "round";
  const rayLen = alt ? 14 : 30;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    line(
      g,
      300 + Math.cos(a) * 52,
      252 + Math.sin(a) * 52,
      300 + Math.cos(a) * (52 + rayLen),
      252 + Math.sin(a) * (52 + rayLen),
      "rgba(255,196,96,0.85)",
      5,
    );
  }
  circ(g, 300, 252, 46, "#ffd98a");
  circ(g, 300, 252, 38, "#ffe9b0");

  // Clouds; one gains a bump in the right picture. (difference 2)
  const cloud = (x, y, s, extra) => {
    g.fillStyle = "rgba(255,244,230,0.92)";
    for (const [dx, dy, r] of [[0, 0, 26], [30, 4, 20], [-30, 5, 19], [8, -12, 20]]) {
      circ(g, x + dx * s, y + dy * s, r * s, "rgba(255,244,230,0.92)");
    }
    if (extra) circ(g, x + 52 * s, y - 6 * s, 15 * s, "rgba(255,244,230,0.92)");
    rbox(g, x - 48 * s, y - 2 * s, 96 * s, 16 * s, 8 * s, "rgba(255,244,230,0.92)");
  };
  cloud(110, 84, 1, false);
  cloud(452, 64, 0.85, alt);
  cloud(330, 128, 0.6, false);

  // Gulls; one is missing in the right picture. (difference 3)
  const gull = (x, y, s) => {
    g.strokeStyle = "#33506b";
    g.lineWidth = 3;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(x - 16 * s, y);
    g.quadraticCurveTo(x - 6 * s, y - 9 * s, x, y);
    g.quadraticCurveTo(x + 6 * s, y - 9 * s, x + 16 * s, y);
    g.stroke();
  };
  gull(150, 150, 1);
  gull(205, 122, 0.75);
  if (!alt) gull(415, 142, 0.9);
  gull(492, 112, 0.65);

  // Sea.
  const sea = g.createLinearGradient(0, 286, 0, PANEL_H);
  sea.addColorStop(0, "#3d7ea6");
  sea.addColorStop(1, "#27567a");
  g.fillStyle = sea;
  g.fillRect(0, 286, PANEL_W, PANEL_H - 286);
  // Sun glitter path.
  const glitter = rng(5150);
  for (let i = 0; i < 60; i++) {
    const y = 292 + glitter() * 150;
    const spread = 26 + (y - 286) * 0.55;
    const x = 300 + (glitter() - 0.5) * 2 * spread;
    line(g, x - 9, y, x + 9, y, `rgba(255,220,150,${0.25 + glitter() * 0.5})`, 2.6);
  }
  const waves = rng(777);
  g.strokeStyle = "rgba(255,255,255,0.35)";
  g.lineWidth = 2.4;
  for (let i = 0; i < 34; i++) {
    const x = waves() * PANEL_W;
    const y = 300 + waves() * 150;
    g.beginPath();
    g.arc(x, y, 10 + waves() * 12, Math.PI * 1.08, Math.PI * 1.92);
    g.stroke();
  }

  // Lighthouse on the left rocks; its stripe colour flips. (difference 4)
  g.fillStyle = "#4a4a5e";
  g.beginPath();
  g.moveTo(0, 470);
  g.lineTo(0, 392);
  g.lineTo(58, 368);
  g.lineTo(128, 388);
  g.lineTo(150, 470);
  g.closePath();
  g.fill();
  const stripe = alt ? "#2e7d6b" : "#c93b4a";
  for (let i = 0; i < 4; i++) {
    const yTop = 196 + i * 46;
    const wTop = 30 + i * 4;
    const wBot = 34 + i * 4;
    g.fillStyle = i % 2 ? "#f6efe2" : stripe;
    g.beginPath();
    g.moveTo(74 - wTop / 2, yTop);
    g.lineTo(74 + wTop / 2, yTop);
    g.lineTo(74 + wBot / 2, yTop + 46);
    g.lineTo(74 - wBot / 2, yTop + 46);
    g.closePath();
    g.fill();
  }
  // Lamp room: lit window goes dark in the right picture. (difference 5)
  box(g, 52, 168, 44, 30, "#33506b");
  box(g, 60, 174, 28, 18, alt ? "#22384e" : "#ffe9a8");
  if (!alt) glow(g, 74, 183, 44, "rgba(255,233,168,0.6)");
  tri(g, 46, 168, 102, 168, 74, 138, "#8c2f39");
  circ(g, 74, 134, 5, "#33506b");
  rbox(g, 64, 330, 20, 34, 8, "#33506b");

  // Fishing boat with a striped sail; the sail colour changes. (difference 6)
  const boat = (x, y, s, sailA, sailB, hull) => {
    line(g, x, y - 96 * s, x, y, "#5b3a22", 5 * s);
    for (let i = 0; i < 4; i++) {
      g.fillStyle = i % 2 ? sailB : sailA;
      const y1 = y - 92 * s + i * 21 * s;
      const w1 = 8 * s + i * 13 * s;
      const w2 = 8 * s + (i + 1) * 13 * s;
      g.beginPath();
      g.moveTo(x + 3 * s, y1);
      g.lineTo(x + 3 * s + w1, y1 + 4 * s);
      g.lineTo(x + 3 * s + w2, y1 + 25 * s);
      g.lineTo(x + 3 * s, y1 + 21 * s);
      g.closePath();
      g.fill();
    }
    tri(g, x - 4 * s, y - 88 * s, x - 4 * s, y - 8 * s, x - 44 * s, y - 8 * s, "#f6efe2");
    g.fillStyle = hull;
    g.beginPath();
    g.moveTo(x - 58 * s, y);
    g.lineTo(x + 66 * s, y);
    g.lineTo(x + 46 * s, y + 26 * s);
    g.lineTo(x - 38 * s, y + 26 * s);
    g.closePath();
    g.fill();
    box(g, x - 58 * s, y - 6 * s, 124 * s, 8 * s, "#845c3e");
    circ(g, x - 20 * s, y + 12 * s, 6 * s, "#f6efe2");
    circ(g, x + 14 * s, y + 12 * s, 6 * s, "#f6efe2");
  };
  boat(238, 372, 1, alt ? "#39c2a5" : "#e4572e", "#f6efe2", "#8c4a2f");
  boat(478, 330, 0.62, "#2e7d6b", "#f6efe2", "#33506b");

  // Pennant on the big boat's mast flips direction. (difference 7)
  if (alt) tri(g, 238, 262, 238, 276, 214, 269, "#d94f7a");
  else tri(g, 238, 262, 238, 276, 262, 269, "#d94f7a");

  // Dock on the right with barrels; one barrel fewer. (difference 8)
  box(g, 420, 404, 160, 14, "#6b4630");
  for (let i = 0; i < 5; i++) box(g, 430 + i * 34, 404, 7, 52, "#54371f");
  for (let i = 0; i < 6; i++) line(g, 424 + i * 27, 404, 424 + i * 27, 418, "rgba(40,24,12,0.5)", 2);
  const barrel = (x, y) => {
    rbox(g, x, y, 30, 40, 9, "#a9743f");
    box(g, x, y + 8, 30, 5, "#5b3a22");
    box(g, x, y + 27, 30, 5, "#5b3a22");
  };
  barrel(452, 364);
  barrel(488, 364);
  if (!alt) barrel(524, 364);
  barrel(470, 326);

  // Anchor leaning on the dock vanishes. (difference 9)
  if (!alt) {
    const ax = 402;
    const ay = 428;
    g.strokeStyle = "#2c3444";
    g.lineWidth = 6;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(ax, ay - 34);
    g.lineTo(ax, ay + 16);
    g.stroke();
    g.beginPath();
    g.arc(ax, ay - 2, 24, Math.PI * 0.12, Math.PI * 0.88);
    g.stroke();
    line(g, ax - 15, ay - 24, ax + 15, ay - 24, "#2c3444", 6);
    ring(g, ax, ay - 42, 8, "#2c3444", 5);
    tri(g, ax - 30, ay + 8, ax - 16, ay + 4, ax - 22, ay + 20, "#2c3444");
    tri(g, ax + 30, ay + 8, ax + 16, ay + 4, ax + 22, ay + 20, "#2c3444");
  }

  // Buoy bobbing near the rocks.
  const bobY = Math.sin(t / 600) * 3;
  circ(g, 178, 440 + bobY, 13, "#c93b4a");
  box(g, 165, 434 + bobY, 26, 7, "#f6efe2");
  circ(g, 178, 424 + bobY, 4, "#f2b544");
}

// ---------------------------------------------------------------- tea garden
function paintGarden(g, alt, t) {
  skyGrad(g, [
    [0, "#bfe3d8"],
    [0.5, "#e8f2d8"],
    [1, "#f7ead0"],
  ]);
  // Pale sun disc turns into a ring in the right picture. (difference 1)
  glow(g, 96, 78, 74, "rgba(255,240,190,0.55)");
  if (alt) ring(g, 96, 78, 34, "#f2b544", 9);
  else circ(g, 96, 78, 36, "#f7d774");

  // Far hills and bamboo grove.
  g.fillStyle = "#8fbf9a";
  g.beginPath();
  g.moveTo(0, 250);
  g.quadraticCurveTo(150, 170, 320, 232);
  g.quadraticCurveTo(460, 178, 580, 226);
  g.lineTo(580, 470);
  g.lineTo(0, 470);
  g.closePath();
  g.fill();
  const bamboo = rng(31337);
  for (let i = 0; i < 26; i++) {
    const x = 470 + bamboo() * 108;
    const h = 150 + bamboo() * 130;
    line(g, x, 330, x + (bamboo() - 0.5) * 14, 330 - h, "#4e8a5a", 5);
    for (let j = 1; j < 5; j++) {
      const ly = 330 - (h / 5) * j;
      g.fillStyle = "#67a86f";
      g.beginPath();
      g.ellipse(x + 12, ly, 15, 5, -0.5, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.ellipse(x - 12, ly - 8, 15, 5, 0.5, 0, Math.PI * 2);
      g.fill();
    }
  }

  // Pagoda on the left hill; its roof ornament changes. (difference 2)
  const pagoda = (x, y) => {
    const tiers = [
      [86, 0],
      [68, -52],
      [50, -100],
    ];
    tiers.forEach(([w, dy], i) => {
      box(g, x - w / 2 + 8, y + dy - 34, w - 16, 36, i % 2 ? "#f3e6cf" : "#e8d3ae");
      box(g, x - 9, y + dy - 26, 18, 24, "#8c2f39");
      g.fillStyle = "#3d5a52";
      g.beginPath();
      g.moveTo(x - w / 2 - 12, y + dy - 32);
      g.quadraticCurveTo(x, y + dy - 58, x + w / 2 + 12, y + dy - 32);
      g.quadraticCurveTo(x, y + dy - 44, x - w / 2 - 12, y + dy - 32);
      g.fill();
    });
    line(g, x, y - 152, x, y - 172, "#3d5a52", 4);
    if (alt) {
      tri(g, x, y - 192, x - 11, y - 170, x + 11, y - 170, "#d94f7a");
    } else {
      circ(g, x, y - 180, 9, "#f2b544");
      ring(g, x, y - 180, 13, "#c98a2d", 3);
    }
  };
  pagoda(112, 330);

  // Cherry tree on the right; one blossom cluster turns white. (difference 3)
  g.strokeStyle = "#5b3a2e";
  g.lineWidth = 13;
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(408, 356);
  g.quadraticCurveTo(398, 286, 372, 238);
  g.stroke();
  g.lineWidth = 8;
  g.beginPath();
  g.moveTo(392, 272);
  g.quadraticCurveTo(430, 232, 466, 224);
  g.stroke();
  g.beginPath();
  g.moveTo(398, 288);
  g.quadraticCurveTo(356, 262, 330, 268);
  g.stroke();
  const clusters = [
    [352, 222, 44],
    [420, 196, 52],
    [478, 228, 42],
    [392, 248, 40],
    [448, 262, 34],
  ];
  clusters.forEach(([x, y, r], i) => {
    const base = alt && i === 1 ? "#fdf6ec" : "#f2a7bb";
    const spots = rng(600 + i);
    for (let j = 0; j < 26; j++) {
      const a = spots() * Math.PI * 2;
      const d = spots() * r;
      circ(g, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.72, 9 + spots() * 9, base);
    }
    circ(g, x, y, r * 0.55, alt && i === 1 ? "#f7e8d8" : "#f6bcc9");
  });
  // Falling petals.
  const petals = rng(2024);
  for (let i = 0; i < 26; i++) {
    const x = 300 + petals() * 260;
    const y = 240 + petals() * 190;
    g.fillStyle = "rgba(246,188,201,0.85)";
    g.beginPath();
    g.ellipse(x, y, 5, 3, petals() * 3, 0, Math.PI * 2);
    g.fill();
  }

  // Pond.
  const pond = g.createLinearGradient(0, 340, 0, 470);
  pond.addColorStop(0, "#7fc4bd");
  pond.addColorStop(1, "#4a8f96");
  g.fillStyle = pond;
  g.beginPath();
  g.ellipse(300, 418, 292, 66, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = "rgba(255,255,255,0.4)";
  g.lineWidth = 2.4;
  const ripples = rng(808);
  for (let i = 0; i < 22; i++) {
    const x = 40 + ripples() * 500;
    const y = 372 + ripples() * 84;
    g.beginPath();
    g.ellipse(x, y, 14 + ripples() * 20, 4, 0, 0, Math.PI * 2);
    g.stroke();
  }

  // Koi under the surface; the orange one is gone in the right picture. (diff 4)
  const koi = (x, y, colour, flip) => {
    g.save();
    g.translate(x, y);
    g.scale(flip ? -1 : 1, 1);
    g.fillStyle = colour;
    g.beginPath();
    g.ellipse(0, 0, 26, 10, 0, 0, Math.PI * 2);
    g.fill();
    tri(g, -24, 0, -40, -11, -40, 11, colour);
    circ(g, 8, -3, 6, "rgba(255,255,255,0.75)");
    circ(g, 19, 2, 2.4, "#22303a");
    g.restore();
  };
  if (!alt) koi(168, 424, "#e4572e", false);
  koi(392, 442, "#f6efe2", true);
  koi(282, 398, "#d94f7a", false);

  // Lily pads; one flower changes colour. (difference 5)
  const lily = (x, y, flower) => {
    g.fillStyle = "#4e8a5a";
    g.beginPath();
    g.ellipse(x, y, 24, 9, 0, 0.3, Math.PI * 2 - 0.3);
    g.lineTo(x, y);
    g.closePath();
    g.fill();
    if (flower) {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        circ(g, x + Math.cos(a) * 6, y - 5 + Math.sin(a) * 3, 5.5, flower);
      }
      circ(g, x, y - 5, 4, "#f2b544");
    }
  };
  lily(96, 446, alt ? "#7a5fd0" : "#f2a7bb");
  lily(472, 420, "#f2a7bb");
  lily(338, 452, null);

  // Arched bridge; one plank turns red in the right picture. (difference 6)
  g.strokeStyle = "#8c4a2f";
  g.lineWidth = 10;
  g.beginPath();
  g.arc(300, 430, 128, Math.PI * 1.18, Math.PI * 1.82);
  g.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * (1.2 + (i / 10) * 0.6);
    const x = 300 + Math.cos(a) * 128;
    const y = 430 + Math.sin(a) * 128;
    const colour = alt && i === 5 ? "#c93b4a" : "#a9743f";
    g.save();
    g.translate(x, y);
    g.rotate(a + Math.PI / 2);
    rbox(g, -13, -5, 26, 10, 3, colour);
    g.restore();
    if (i % 2 === 0) line(g, x, y - 4, x, y - 30, "#6b4630", 5);
  }
  g.strokeStyle = "#6b4630";
  g.lineWidth = 5;
  g.beginPath();
  g.arc(300, 430, 128, Math.PI * 1.2, Math.PI * 1.8);
  g.save();
  g.translate(0, -30);
  g.stroke();
  g.restore();

  // Stone lantern by the pond: lit in one picture, dark in the other. (diff 7)
  const stoneLantern = (x, y, lit) => {
    box(g, x - 6, y - 34, 12, 36, "#8a8f96");
    rbox(g, x - 17, y - 58, 34, 26, 4, "#9aa0a6");
    box(g, x - 10, y - 52, 20, 15, lit ? "#ffe9a8" : "#4a5058");
    if (lit) glow(g, x, y - 45, 40, "rgba(255,233,168,0.55)");
    tri(g, x - 24, y - 58, x + 24, y - 58, x, y - 78, "#7c828a");
    circ(g, x, y - 82, 5, "#7c828a");
    rbox(g, x - 20, y + 2, 40, 9, 3, "#8a8f96");
  };
  stoneLantern(64, 392, !alt);
  stoneLantern(532, 398, true);

  // Tea table under the tree; a cup disappears. (difference 8)
  rbox(g, 420, 352, 104, 10, 4, "#6b4630");
  box(g, 432, 362, 8, 34, "#54371f");
  box(g, 504, 362, 8, 34, "#54371f");
  // Teapot.
  g.fillStyle = "#33506b";
  g.beginPath();
  g.ellipse(452, 338, 20, 15, 0, 0, Math.PI * 2);
  g.fill();
  tri(g, 468, 334, 486, 326, 470, 344, "#33506b");
  g.strokeStyle = "#33506b";
  g.lineWidth = 5;
  g.beginPath();
  g.arc(436, 338, 11, Math.PI * 0.6, Math.PI * 1.5);
  g.stroke();
  circ(g, 452, 322, 5, "#f2b544");
  const cup = (x) => {
    rbox(g, x, 340, 17, 12, 3, "#f6efe2");
    box(g, x + 2, 340, 13, 4, "#c98a2d");
  };
  cup(488);
  if (!alt) cup(508);
  // Steam curls.
  g.strokeStyle = "rgba(255,255,255,0.75)";
  g.lineWidth = 2.6;
  for (const sx of [452, 496]) {
    g.beginPath();
    const wob = Math.sin(t / 500 + sx) * 3;
    g.moveTo(sx, 318);
    g.quadraticCurveTo(sx + 6 + wob, 306, sx, 294);
    g.stroke();
  }

  // Butterflies; an extra one appears in the right picture. (difference 9)
  const butterfly = (x, y, colour) => {
    const flap = 0.55 + Math.abs(Math.sin(t / 180 + x)) * 0.45;
    g.fillStyle = colour;
    g.beginPath();
    g.ellipse(x - 9 * flap, y - 4, 10, 6, -0.6, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.ellipse(x + 9 * flap, y - 4, 10, 6, 0.6, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.ellipse(x - 7 * flap, y + 5, 7, 4.5, 0.5, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.ellipse(x + 7 * flap, y + 5, 7, 4.5, -0.5, 0, Math.PI * 2);
    g.fill();
    line(g, x, y - 8, x, y + 9, "#33302e", 3.4);
  };
  butterfly(238, 262, "#7a5fd0");
  butterfly(330, 300, "#e4572e");
  if (alt) butterfly(168, 300, "#39c2a5");

  // Grass tufts along the near bank.
  const grass = rng(60606);
  g.strokeStyle = "#4e8a5a";
  g.lineWidth = 2.6;
  for (let i = 0; i < 40; i++) {
    const x = grass() * PANEL_W;
    const y = 452 + grass() * 16;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + 3, y - 12, x + 7, y - 16);
    g.moveTo(x + 5, y);
    g.quadraticCurveTo(x + 4, y - 10, x, y - 15);
    g.stroke();
  }
}

export const SCENES = [
  {
    id: "market",
    name: "Pasar Malam",
    subtitle: "The night market",
    seconds: 150,
    paint: paintMarket,
    differences: [
      { x: 512, y: 58, r: 40, label: "the moon lost a bite" },
      { x: 490, y: 122, r: 34, label: "a ferris-wheel cabin changed colour" },
      { x: 178, y: 166, r: 34, label: "one bunting flag turned teal" },
      { x: 58, y: 322, r: 32, label: "a stall lantern changed colour" },
      { x: 270, y: 216, r: 46, label: "the sign now offers coffee" },
      { x: 104, y: 232, r: 34, label: "an extra balloon joined the bunch" },
      { x: 535, y: 350, r: 36, label: "the top crate is missing" },
      { x: 322, y: 424, r: 38, label: "the cat slipped away" },
    ],
  },
  {
    id: "harbour",
    name: "Pelabuhan Fajar",
    subtitle: "The harbour at dawn",
    seconds: 170,
    paint: paintHarbour,
    differences: [
      { x: 300, y: 190, r: 40, label: "the sun's rays shrank" },
      { x: 496, y: 58, r: 36, label: "a cloud grew a bump" },
      { x: 415, y: 142, r: 32, label: "a gull flew off" },
      { x: 74, y: 288, r: 40, label: "the lighthouse stripes changed colour" },
      { x: 74, y: 183, r: 34, label: "the lamp went dark" },
      { x: 272, y: 322, r: 42, label: "the sail changed colour" },
      { x: 238, y: 269, r: 30, label: "the pennant flipped" },
      { x: 539, y: 384, r: 34, label: "a barrel is missing" },
      { x: 402, y: 420, r: 38, label: "the anchor vanished" },
    ],
  },
  {
    id: "garden",
    name: "Taman Teh",
    subtitle: "The tea garden",
    seconds: 190,
    paint: paintGarden,
    differences: [
      { x: 96, y: 78, r: 44, label: "the sun became a ring" },
      { x: 112, y: 152, r: 34, label: "the pagoda ornament changed" },
      { x: 420, y: 196, r: 48, label: "blossom turned white" },
      { x: 168, y: 424, r: 38, label: "the orange koi is gone" },
      { x: 96, y: 440, r: 32, label: "a lily flower changed colour" },
      { x: 300, y: 306, r: 36, label: "a bridge plank turned red" },
      { x: 64, y: 348, r: 38, label: "the stone lantern went dark" },
      { x: 516, y: 346, r: 30, label: "a teacup is missing" },
      { x: 168, y: 300, r: 32, label: "an extra butterfly arrived" },
    ],
  },
];
