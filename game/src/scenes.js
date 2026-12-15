// Twin Lanterns — the three painted scenes.
//
// Each scene is drawn procedurally on a 600x520 panel. The painter receives
// a Set of "mutation" ids: the left panel is painted with an empty set, the
// right panel with every difference id active, so the two pictures differ in
// exactly the listed spots and nowhere else. All texture (stars, brush
// flecks, water sparkle) comes from a seeded generator, which guarantees the
// unmutated parts of both panels are pixel-identical.

export const PANEL_W = 600;
export const PANEL_H = 520;

// Deterministic little generator (mulberry32) for painted texture.
function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function skyGradient(ctx, stops) {
  const g = ctx.createLinearGradient(0, 0, 0, PANEL_H);
  for (const [at, colour] of stops) g.addColorStop(at, colour);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
}

function stars(ctx, seed, count, maxY, alpha = 0.85) {
  const rnd = seeded(seed);
  for (let i = 0; i < count; i++) {
    const x = rnd() * PANEL_W;
    const y = rnd() * maxY;
    const r = 0.6 + rnd() * 1.5;
    ctx.globalAlpha = alpha * (0.35 + rnd() * 0.65);
    ctx.fillStyle = "#fff7e0";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function glow(ctx, x, y, r, colour) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, colour);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function moon(ctx, x, y, r, crescent) {
  glow(ctx, x, y, r * 3.4, "rgba(255,244,200,0.35)");
  ctx.fillStyle = "#fdf3cf";
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  if (crescent) {
    ctx.fillStyle = "#241a4d";
    ctx.beginPath();
    ctx.arc(x + r * 0.55, y - r * 0.25, r * 0.85, 0, Math.PI * 2);
    ctx.fill();
  }
}

function lantern(ctx, x, y, r, body, rib = "rgba(90,20,10,0.35)") {
  glow(ctx, x, y, r * 2.6, "rgba(255,180,80,0.30)");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.82, r, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rib;
  ctx.lineWidth = 1.4;
  for (const k of [-0.55, -0.28, 0, 0.28, 0.55]) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(1.5, r * 0.82 * Math.cos(k * 1.9)), r, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = "#5a3418";
  ctx.fillRect(x - r * 0.34, y - r - 4, r * 0.68, 6);
  ctx.fillRect(x - r * 0.34, y + r - 2, r * 0.68, 6);
  ctx.strokeStyle = "#c0392b";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y + r + 4);
  ctx.lineTo(x, y + r + 16);
  ctx.stroke();
}

function stringLights(ctx, points, colours, skipIndex = -1) {
  ctx.strokeStyle = "rgba(20,12,40,0.8)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1] - 26);
  for (let i = 1; i < points.length; i++) {
    const [px, py] = points[i - 1];
    const [x, y] = points[i];
    ctx.quadraticCurveTo((px + x) / 2, Math.max(py, y) - 6, x, y - 26);
  }
  ctx.stroke();
  points.forEach(([x, y], i) => {
    if (i === skipIndex) return;
    ctx.strokeStyle = "rgba(20,12,40,0.8)";
    ctx.beginPath();
    ctx.moveTo(x, y - 26);
    ctx.lineTo(x, y - 14);
    ctx.stroke();
    lantern(ctx, x, y, 15, colours[i % colours.length]);
  });
}

function roofline(ctx, baseY, colour, seed, minH, maxH) {
  const rnd = seeded(seed);
  ctx.fillStyle = colour;
  let x = -10;
  while (x < PANEL_W + 10) {
    const w = 46 + rnd() * 60;
    const h = minH + rnd() * (maxH - minH);
    ctx.fillRect(x, baseY - h, w, h);
    ctx.beginPath();
    ctx.moveTo(x - 5, baseY - h);
    ctx.lineTo(x + w / 2, baseY - h - 16 - rnd() * 12);
    ctx.lineTo(x + w + 5, baseY - h);
    ctx.closePath();
    ctx.fill();
    x += w + 4 + rnd() * 14;
  }
}

function litWindows(ctx, seed, top, bottom, colour = "#ffd98a") {
  const rnd = seeded(seed);
  for (let i = 0; i < 42; i++) {
    const x = 12 + rnd() * (PANEL_W - 24);
    const y = top + rnd() * (bottom - top);
    ctx.globalAlpha = 0.35 + rnd() * 0.6;
    ctx.fillStyle = colour;
    ctx.fillRect(x, y, 7, 10);
  }
  ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------------------
// Scene 1 — the night market
// ---------------------------------------------------------------------------

function paintMarket(ctx, mut) {
  skyGradient(ctx, [
    [0, "#1b1440"],
    [0.55, "#3a2260"],
    [1, "#6b3358"],
  ]);
  stars(ctx, 1101, 90, 210);
  moon(ctx, 512, 66, 30, mut.has("market-moon"));
  roofline(ctx, 300, "#2c1c50", 2202, 70, 150);
  litWindows(ctx, 3303, 180, 290);
  roofline(ctx, 356, "#1e143c", 4404, 40, 92);

  // Street and its warm pool of light.
  ctx.fillStyle = "#241638";
  ctx.fillRect(0, 356, PANEL_W, PANEL_H - 356);
  glow(ctx, 300, 440, 330, "rgba(255,170,90,0.20)");
  const rnd = seeded(5505);
  ctx.strokeStyle = "rgba(255,205,150,0.10)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const y = 372 + rnd() * 138;
    const x = rnd() * PANEL_W;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 24 + rnd() * 60, y);
    ctx.stroke();
  }

  // Two rows of festival lanterns on sagging strings.
  const rowA = [
    [52, 120], [140, 96], [228, 118], [316, 94], [404, 116], [492, 96], [562, 122],
  ];
  const rowB = [
    [84, 196], [178, 174], [272, 194], [366, 172], [460, 192], [540, 176],
  ];
  stringLights(ctx, rowA, ["#e74c3c", "#f39c3c", "#e74c3c", "#f6c453"]);
  // One lantern on the lower string changes colour; another vanishes.
  const coloursB = ["#f39c3c", "#e74c3c", "#f6c453", "#e74c3c", "#f39c3c", "#f6c453"];
  if (mut.has("market-lantern-colour")) coloursB[2] = "#2ec4b6";
  stringLights(ctx, rowB, coloursB, mut.has("market-lantern-gone") ? 4 : -1);

  // Left stall: striped awning, crates, hanging sign.
  const awningStripes = mut.has("market-awning") ? "#2ec4b6" : "#c0392b";
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? "#f3e5c8" : awningStripes;
    ctx.beginPath();
    ctx.moveTo(28 + i * 34, 318);
    ctx.lineTo(62 + i * 34, 318);
    ctx.lineTo(70 + i * 34, 352);
    ctx.lineTo(20 + i * 34, 352);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = "#4a2c17";
  ctx.fillRect(38, 352, 10, 108);
  ctx.fillRect(196, 352, 10, 108);
  ctx.fillStyle = "#6e4525";
  ctx.fillRect(30, 420, 186, 16);
  // Fruit piles on the counter.
  const fruit = seeded(6606);
  for (const [cx, colour] of [[70, "#f39c3c"], [122, "#e74c3c"], [174, "#a8d45a"]]) {
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.arc(cx + (fruit() - 0.5) * 34, 412 - fruit() * 16, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Sign board: the painted character changes.
  ctx.fillStyle = "#2e1a0e";
  ctx.fillRect(92, 258, 62, 52);
  ctx.strokeStyle = "#c99a4a";
  ctx.lineWidth = 3;
  ctx.strokeRect(92, 258, 62, 52);
  ctx.fillStyle = "#ffd98a";
  ctx.font = "bold 34px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(mut.has("market-sign") ? "茶" : "麺", 123, 286);

  // Right stall: noodle cart with steam.
  ctx.fillStyle = "#54331c";
  ctx.fillRect(392, 386, 168, 74);
  ctx.fillStyle = "#7a4a26";
  ctx.fillRect(384, 372, 184, 16);
  ctx.fillStyle = "#2c2c34";
  ctx.beginPath();
  ctx.arc(424, 468, 17, 0, Math.PI * 2);
  ctx.arc(528, 468, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#8a5a30";
  for (const x of [424, 528]) {
    ctx.beginPath();
    ctx.arc(x, 468, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Big pot and bowls.
  ctx.fillStyle = "#9aa3ad";
  ctx.beginPath();
  ctx.ellipse(452, 362, 34, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(418, 362, 68, 12);
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.lineWidth = 3;
  for (const x of [436, 452, 468]) {
    ctx.beginPath();
    ctx.moveTo(x, 344);
    ctx.bezierCurveTo(x - 7, 328, x + 7, 318, x, 300);
    ctx.stroke();
  }
  for (const x of [512, 540]) {
    ctx.fillStyle = "#e8e2d4";
    ctx.beginPath();
    ctx.ellipse(x, 366, 13, 6, 0, 0, Math.PI);
    ctx.fill();
  }
  lantern(ctx, 560, 322, 19, "#e74c3c");
  ctx.strokeStyle = "rgba(20,12,40,0.8)";
  ctx.beginPath();
  ctx.moveTo(560, 292);
  ctx.lineTo(560, 300);
  ctx.stroke();

  // Crates stacked by the cart — one extra crate appears.
  ctx.fillStyle = "#6e4525";
  ctx.fillRect(322, 428, 46, 34);
  ctx.fillRect(330, 396, 42, 32);
  ctx.strokeStyle = "rgba(40,20,8,0.6)";
  ctx.lineWidth = 2;
  ctx.strokeRect(322, 428, 46, 34);
  ctx.strokeRect(330, 396, 42, 32);
  if (mut.has("market-crate")) {
    ctx.fillStyle = "#7d512c";
    ctx.fillRect(336, 364, 38, 32);
    ctx.strokeRect(336, 364, 38, 32);
  }

  // The market cat sits on the left counter — or doesn't.
  if (!mut.has("market-cat")) {
    ctx.fillStyle = "#191423";
    ctx.beginPath();
    ctx.ellipse(222, 404, 17, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(236, 390, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(229, 384);
    ctx.lineTo(227, 372);
    ctx.lineTo(235, 380);
    ctx.moveTo(240, 381);
    ctx.lineTo(245, 371);
    ctx.lineTo(247, 383);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#191423";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(207, 408);
    ctx.quadraticCurveTo(188, 402, 190, 384);
    ctx.stroke();
    ctx.fillStyle = "#ffd98a";
    ctx.beginPath();
    ctx.arc(233, 389, 1.8, 0, Math.PI * 2);
    ctx.arc(240, 389, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---------------------------------------------------------------------------
// Scene 2 — the harbour at dawn
// ---------------------------------------------------------------------------

function sailboat(ctx, x, y, s, sailColour, hullColour) {
  ctx.fillStyle = hullColour;
  ctx.beginPath();
  ctx.moveTo(x - 44 * s, y);
  ctx.lineTo(x + 48 * s, y);
  ctx.lineTo(x + 32 * s, y + 20 * s);
  ctx.lineTo(x - 28 * s, y + 20 * s);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#3a2a1a";
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - 92 * s);
  ctx.stroke();
  ctx.fillStyle = sailColour;
  ctx.beginPath();
  ctx.moveTo(x + 4 * s, y - 90 * s);
  ctx.lineTo(x + 4 * s, y - 8 * s);
  ctx.lineTo(x + 42 * s, y - 8 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.beginPath();
  ctx.moveTo(x - 4 * s, y - 82 * s);
  ctx.lineTo(x - 4 * s, y - 8 * s);
  ctx.lineTo(x - 34 * s, y - 8 * s);
  ctx.closePath();
  ctx.fill();
}

function paintHarbour(ctx, mut) {
  skyGradient(ctx, [
    [0, "#2b3a6b"],
    [0.42, "#7a5a8c"],
    [0.62, "#e08a5a"],
    [0.72, "#f6c453"],
  ]);
  stars(ctx, 7707, 46, 150, 0.6);
  // Rising sun, half over the horizon.
  glow(ctx, 300, 330, 210, "rgba(255,190,100,0.45)");
  ctx.fillStyle = "#ffe3a3";
  ctx.beginPath();
  ctx.arc(300, 338, 44, Math.PI, 0);
  ctx.fill();

  // Headland with the lighthouse.
  ctx.fillStyle = "#33305e";
  ctx.beginPath();
  ctx.moveTo(0, 338);
  ctx.quadraticCurveTo(90, 268, 196, 300);
  ctx.quadraticCurveTo(252, 318, 268, 338);
  ctx.closePath();
  ctx.fill();
  const lx = 118;
  const ly = 292;
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 ? "#e8e2d4" : "#c0392b";
    const wTop = 17 - i * 1.6;
    const wBot = 19 - i * 1.6;
    const yTop = ly - 96 + i * 24;
    ctx.beginPath();
    ctx.moveTo(lx - wTop, yTop);
    ctx.lineTo(lx + wTop, yTop);
    ctx.lineTo(lx + wBot, yTop + 24);
    ctx.lineTo(lx - wBot, yTop + 24);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = "#241f3d";
  ctx.fillRect(lx - 13, ly - 112, 26, 16);
  ctx.beginPath();
  ctx.moveTo(lx - 16, ly - 112);
  ctx.lineTo(lx, ly - 128);
  ctx.lineTo(lx + 16, ly - 112);
  ctx.closePath();
  ctx.fill();
  // Lamp room: lit or dark.
  if (!mut.has("harbour-lamp")) {
    glow(ctx, lx, ly - 104, 52, "rgba(255,220,130,0.55)");
    ctx.fillStyle = "#ffe9a8";
  } else {
    ctx.fillStyle = "#4a4468";
  }
  ctx.fillRect(lx - 8, ly - 110, 16, 12);

  // Sea.
  const sea = ctx.createLinearGradient(0, 338, 0, PANEL_H);
  sea.addColorStop(0, "#7a6a9c");
  sea.addColorStop(0.25, "#4a4a7d");
  sea.addColorStop(1, "#23234d");
  ctx.fillStyle = sea;
  ctx.fillRect(0, 338, PANEL_W, PANEL_H - 338);
  // Sun path glitter.
  const glitter = seeded(8808);
  for (let i = 0; i < 70; i++) {
    const y = 346 + glitter() * 160;
    const spread = 26 + (y - 338) * 0.55;
    const x = 300 + (glitter() - 0.5) * 2 * spread;
    ctx.globalAlpha = 0.25 + glitter() * 0.55;
    ctx.fillStyle = "#ffd98a";
    ctx.fillRect(x, y, 8 + glitter() * 22, 2.4);
  }
  ctx.globalAlpha = 1;
  // General wave flecks.
  const waves = seeded(9909);
  ctx.strokeStyle = "rgba(220,225,255,0.28)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 44; i++) {
    const x = waves() * PANEL_W;
    const y = 352 + waves() * 156;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 12, y - 4, x + 26, y);
    ctx.stroke();
  }

  // Boats: the big one's sail changes colour; the small one loses its flag.
  sailboat(ctx, 412, 402, 1.15, mut.has("harbour-sail") ? "#2ec4b6" : "#f3e5c8", "#7a3b2e");
  sailboat(ctx, 196, 442, 0.72, "#e8e2d4", "#2e4a6b");
  if (!mut.has("harbour-flag")) {
    ctx.fillStyle = "#e74c3c";
    ctx.beginPath();
    ctx.moveTo(196, 442 - 66);
    ctx.lineTo(196 + 22, 442 - 60);
    ctx.lineTo(196, 442 - 53);
    ctx.closePath();
    ctx.fill();
  }
  // Reflections under the hulls.
  ctx.globalAlpha = 0.3;
  ctx.fillStyle = "#1c1c40";
  ctx.beginPath();
  ctx.ellipse(412, 436, 56, 8, 0, 0, Math.PI * 2);
  ctx.ellipse(196, 462, 38, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Buoys: a third one bobs into existence.
  const buoy = (x, y) => {
    ctx.fillStyle = "#e74c3c";
    ctx.beginPath();
    ctx.moveTo(x - 11, y);
    ctx.lineTo(x + 11, y);
    ctx.lineTo(x + 6, y - 18);
    ctx.lineTo(x - 6, y - 18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#f3e5c8";
    ctx.fillRect(x - 8, y - 9, 16, 5);
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.ellipse(x, y + 5, 15, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  };
  buoy(92, 472);
  buoy(520, 486);
  if (mut.has("harbour-buoy")) buoy(308, 492);

  // Gulls: one of the flock is missing.
  const gull = (x, y, s) => {
    ctx.strokeStyle = "rgba(30,26,56,0.85)";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x - 14 * s, y);
    ctx.quadraticCurveTo(x - 5 * s, y - 8 * s, x, y);
    ctx.quadraticCurveTo(x + 5 * s, y - 8 * s, x + 14 * s, y);
    ctx.stroke();
  };
  const flock = [
    [352, 118, 1], [404, 92, 0.8], [458, 128, 1.1], [508, 84, 0.7], [300, 76, 0.75],
  ];
  flock.forEach(([x, y, s], i) => {
    if (mut.has("harbour-gull") && i === 2) return;
    gull(x, y, s);
  });

  // Harbour wall in the foreground with crates and a coiled rope.
  ctx.fillStyle = "#2a2447";
  ctx.fillRect(0, 498, PANEL_W, 22);
  ctx.fillStyle = "#3a3260";
  for (let x = 0; x < PANEL_W; x += 60) ctx.fillRect(x, 498, 3, 22);
  ctx.fillStyle = "#6e4525";
  ctx.fillRect(478, 462, 40, 36);
  const topCrateX = mut.has("harbour-crates") ? 466 : 488;
  ctx.fillRect(topCrateX, 430, 34, 32);
  ctx.strokeStyle = "rgba(40,20,8,0.6)";
  ctx.strokeRect(478, 462, 40, 36);
  ctx.strokeRect(topCrateX, 430, 34, 32);
  ctx.strokeStyle = "#c99a4a";
  ctx.lineWidth = 4;
  for (const r of [16, 11, 6]) {
    ctx.beginPath();
    ctx.ellipse(66, 490, r, r * 0.45, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // A lit window in the harbour hut — or dark.
  ctx.fillStyle = "#241f3d";
  ctx.fillRect(520, 402, 64, 60);
  ctx.beginPath();
  ctx.moveTo(514, 402);
  ctx.lineTo(552, 378);
  ctx.lineTo(590, 402);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = mut.has("harbour-window") ? "#3d3763" : "#ffd98a";
  if (!mut.has("harbour-window")) glow(ctx, 552, 428, 34, "rgba(255,205,120,0.4)");
  ctx.fillRect(540, 416, 24, 24);
  ctx.strokeStyle = "#241f3d";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(552, 416);
  ctx.lineTo(552, 440);
  ctx.moveTo(540, 428);
  ctx.lineTo(564, 428);
  ctx.stroke();
}

// ---------------------------------------------------------------------------
// Scene 3 — the tea garden
// ---------------------------------------------------------------------------

function bamboo(ctx, x, baseY, height, lean = 0) {
  ctx.strokeStyle = "#3f7d4e";
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(x, baseY);
  ctx.quadraticCurveTo(x + lean * 0.4, baseY - height * 0.6, x + lean, baseY - height);
  ctx.stroke();
  ctx.strokeStyle = "rgba(20,50,28,0.55)";
  ctx.lineWidth = 2;
  for (let k = 1; k < 5; k++) {
    const t = k / 5;
    const px = x + lean * t * t;
    const py = baseY - height * t;
    ctx.beginPath();
    ctx.moveTo(px - 5, py);
    ctx.lineTo(px + 5, py);
    ctx.stroke();
  }
  // Leaf sprays.
  ctx.strokeStyle = "#57a05e";
  ctx.lineWidth = 3;
  const rnd = seeded(Math.floor(x * 13 + height));
  for (let i = 0; i < 7; i++) {
    const t = 0.55 + rnd() * 0.45;
    const px = x + lean * t * t;
    const py = baseY - height * t;
    const dir = rnd() > 0.5 ? 1 : -1;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.quadraticCurveTo(px + dir * 22, py - 12, px + dir * 40, py - 4);
    ctx.stroke();
  }
}

function stoneLantern(ctx, x, y, s = 1) {
  ctx.fillStyle = "#8d929e";
  ctx.fillRect(x - 7 * s, y - 44 * s, 14 * s, 44 * s);
  ctx.fillRect(x - 16 * s, y - 4 * s, 32 * s, 8 * s);
  ctx.fillRect(x - 15 * s, y - 66 * s, 30 * s, 22 * s);
  ctx.beginPath();
  ctx.moveTo(x - 22 * s, y - 66 * s);
  ctx.lineTo(x, y - 86 * s);
  ctx.lineTo(x + 22 * s, y - 66 * s);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y - 90 * s, 5 * s, 0, Math.PI * 2);
  ctx.fill();
  glow(ctx, x, y - 55 * s, 40 * s, "rgba(255,200,110,0.35)");
  ctx.fillStyle = "#ffe3a3";
  ctx.fillRect(x - 7 * s, y - 62 * s, 14 * s, 14 * s);
}

function paintGarden(ctx, mut) {
  skyGradient(ctx, [
    [0, "#bfe3d8"],
    [0.5, "#e9f2d8"],
    [1, "#f7ecc8"],
  ]);
  // Distant hills and a pale sun.
  glow(ctx, 96, 84, 120, "rgba(255,240,190,0.7)");
  ctx.fillStyle = "#fff3cf";
  ctx.beginPath();
  ctx.arc(96, 84, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#9db98a";
  ctx.beginPath();
  ctx.moveTo(0, 250);
  ctx.quadraticCurveTo(150, 150, 320, 226);
  ctx.quadraticCurveTo(470, 290, 600, 210);
  ctx.lineTo(600, 330);
  ctx.lineTo(0, 330);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#7fa06e";
  ctx.beginPath();
  ctx.moveTo(0, 300);
  ctx.quadraticCurveTo(200, 226, 420, 292);
  ctx.quadraticCurveTo(530, 322, 600, 288);
  ctx.lineTo(600, 380);
  ctx.lineTo(0, 380);
  ctx.closePath();
  ctx.fill();

  // Bamboo grove on the right; one stalk grows taller.
  bamboo(ctx, 528, 356, 250, -14);
  bamboo(ctx, 562, 362, mut.has("garden-bamboo") ? 330 : 218, 10);
  bamboo(ctx, 492, 350, 196, -26);
  bamboo(ctx, 588, 366, 272, 6);

  // Cherry tree on the left; its blossom changes colour.
  ctx.strokeStyle = "#4a3423";
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(96, 392);
  ctx.quadraticCurveTo(88, 300, 118, 226);
  ctx.stroke();
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(106, 292);
  ctx.quadraticCurveTo(60, 252, 34, 214);
  ctx.moveTo(112, 262);
  ctx.quadraticCurveTo(168, 232, 204, 196);
  ctx.stroke();
  const blossom = mut.has("garden-blossom") ? "#ffffff" : "#f6b8c8";
  const blossomDeep = mut.has("garden-blossom") ? "#e8e2d4" : "#ee93ad";
  const puffs = seeded(1212);
  for (let i = 0; i < 46; i++) {
    const angle = puffs() * Math.PI * 2;
    const dist = puffs() * 96;
    const x = 118 + Math.cos(angle) * dist * 1.25;
    const y = 168 + Math.sin(angle) * dist * 0.62;
    ctx.globalAlpha = 0.75 + puffs() * 0.25;
    ctx.fillStyle = puffs() > 0.45 ? blossom : blossomDeep;
    ctx.beginPath();
    ctx.arc(x, y, 15 + puffs() * 17, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Fallen petals.
  const petals = seeded(1313);
  ctx.fillStyle = blossomDeep;
  for (let i = 0; i < 34; i++) {
    ctx.globalAlpha = 0.5 + petals() * 0.5;
    ctx.beginPath();
    ctx.ellipse(30 + petals() * 230, 392 + petals() * 60, 4, 2.4, petals() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Pond across the bottom.
  const pond = ctx.createLinearGradient(0, 392, 0, PANEL_H);
  pond.addColorStop(0, "#8fc7bd");
  pond.addColorStop(1, "#4d8f8a");
  ctx.fillStyle = pond;
  ctx.beginPath();
  ctx.moveTo(0, 410);
  ctx.quadraticCurveTo(300, 378, 600, 412);
  ctx.lineTo(600, PANEL_H);
  ctx.lineTo(0, PANEL_H);
  ctx.closePath();
  ctx.fill();
  const ripples = seeded(1414);
  ctx.strokeStyle = "rgba(255,255,255,0.4)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 30; i++) {
    const x = ripples() * PANEL_W;
    const y = 424 + ripples() * 84;
    ctx.beginPath();
    ctx.ellipse(x, y, 10 + ripples() * 22, 3.4, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Lily pads.
  for (const [x, y, r] of [[150, 472, 26], [452, 488, 30], [520, 452, 20]]) {
    ctx.fillStyle = "#4e8f5a";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, r, 0.5, Math.PI * 2 - 0.5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = "#f6b8c8";
  ctx.beginPath();
  ctx.arc(452, 478, 8, 0, Math.PI * 2);
  ctx.fill();

  // Koi: three swim, one is missing in the twin picture.
  const koi = (x, y, colour, flip) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(flip, 1);
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.ellipse(0, 0, 21, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-19, 0);
    ctx.lineTo(-32, -9);
    ctx.lineTo(-32, 9);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.beginPath();
    ctx.ellipse(6, -2, 7, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  koi(238, 462, "#e8734a", 1);
  if (!mut.has("garden-koi")) koi(356, 494, "#f3e5c8", -1);
  koi(96, 500, "#d94f4f", 1);

  // Arched bridge over the pond's narrow waist; one plank is painted red.
  ctx.strokeStyle = "#8a5a30";
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(238, 424);
  ctx.quadraticCurveTo(320, 368, 402, 424);
  ctx.stroke();
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    const x = 238 + (402 - 238) * t;
    const y = 424 - Math.sin(t * Math.PI) * 42;
    ctx.fillStyle = mut.has("garden-plank") && i === 4 ? "#c0392b" : "#a06a38";
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.cos(t * Math.PI) * -0.5);
    ctx.fillRect(-9, -4, 18, 9);
    ctx.restore();
    ctx.strokeStyle = "#6e4525";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, y - 4);
    ctx.lineTo(x, y - 30);
    ctx.stroke();
  }
  ctx.strokeStyle = "#8a5a30";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(238, 396);
  ctx.quadraticCurveTo(320, 340, 402, 396);
  ctx.stroke();

  // Stone lanterns: the nearer one vanishes.
  stoneLantern(ctx, 206, 436, 0.9);
  if (!mut.has("garden-lantern")) stoneLantern(ctx, 446, 444, 1.05);

  // Tea tray on the bank: pot, cups, and steam that may not rise.
  ctx.fillStyle = "#5a3a20";
  ctx.fillRect(52, 448, 96, 10);
  ctx.fillRect(60, 458, 8, 20);
  ctx.fillRect(132, 458, 8, 20);
  ctx.fillStyle = "#37474f";
  ctx.beginPath();
  ctx.ellipse(88, 436, 21, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(106, 432);
  ctx.lineTo(122, 424);
  ctx.lineTo(108, 442);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#37474f";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(88, 424, 11, Math.PI, 0);
  ctx.stroke();
  if (!mut.has("garden-steam")) {
    ctx.strokeStyle = "rgba(90,110,110,0.65)";
    ctx.lineWidth = 3;
    for (const x of [82, 94]) {
      ctx.beginPath();
      ctx.moveTo(x, 414);
      ctx.bezierCurveTo(x - 6, 400, x + 6, 392, x, 378);
      ctx.stroke();
    }
  }
  for (const x of [122, 138]) {
    ctx.fillStyle = "#e8e2d4";
    ctx.beginPath();
    ctx.ellipse(x, 444, 8, 4.5, 0, 0, Math.PI);
    ctx.fill();
  }

  // A butterfly over the blossom — present, or gone.
  if (!mut.has("garden-butterfly")) {
    const bx = 268;
    const by = 150;
    ctx.fillStyle = "#7a5af8";
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(bx + dir * 11, by - 6, 12, 8, dir * 0.6, 0, Math.PI * 2);
      ctx.ellipse(bx + dir * 9, by + 7, 9, 6, dir * -0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#2c2447";
    ctx.beginPath();
    ctx.ellipse(bx, by, 3.4, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---------------------------------------------------------------------------

export const SCENES = [
  {
    id: "market",
    name: "The Night Market",
    tagline: "Lanterns, steam and one watchful cat.",
    seconds: 150,
    paint: paintMarket,
    differences: [
      { id: "market-moon", x: 512, y: 66, r: 40, label: "the moon turns crescent" },
      { id: "market-lantern-colour", x: 272, y: 194, r: 34, label: "a lantern turns teal" },
      { id: "market-lantern-gone", x: 460, y: 192, r: 34, label: "a lantern is missing" },
      { id: "market-sign", x: 123, y: 284, r: 40, label: "the sign changes its character" },
      { id: "market-awning", x: 122, y: 335, r: 52, label: "the awning stripes change colour" },
      { id: "market-crate", x: 355, y: 380, r: 36, label: "an extra crate is stacked" },
      { id: "market-cat", x: 222, y: 396, r: 36, label: "the market cat has wandered off" },
    ],
  },
  {
    id: "harbour",
    name: "Harbour at Dawn",
    tagline: "First light, gulls, and boats waking up.",
    seconds: 150,
    paint: paintHarbour,
    differences: [
      { id: "harbour-lamp", x: 118, y: 188, r: 36, label: "the lighthouse lamp goes dark" },
      { id: "harbour-gull", x: 458, y: 128, r: 34, label: "a gull is missing from the flock" },
      { id: "harbour-sail", x: 448, y: 352, r: 52, label: "the big sail changes colour" },
      { id: "harbour-flag", x: 206, y: 382, r: 32, label: "the little boat loses its flag" },
      { id: "harbour-buoy", x: 308, y: 484, r: 32, label: "a third buoy appears" },
      { id: "harbour-window", x: 552, y: 428, r: 36, label: "the hut window goes dark" },
      { id: "harbour-crates", x: 505, y: 446, r: 40, label: "the harbour crates shift" },
    ],
  },
  {
    id: "garden",
    name: "The Tea Garden",
    tagline: "Blossom, koi and a quiet cup of tea.",
    seconds: 165,
    paint: paintGarden,
    differences: [
      { id: "garden-blossom", x: 118, y: 168, r: 78, label: "the blossom turns white" },
      { id: "garden-butterfly", x: 268, y: 150, r: 34, label: "the butterfly is gone" },
      { id: "garden-bamboo", x: 562, y: 120, r: 52, label: "a bamboo stalk grows taller" },
      { id: "garden-plank", x: 320, y: 382, r: 36, label: "a bridge plank is painted red" },
      { id: "garden-lantern", x: 446, y: 398, r: 44, label: "a stone lantern is missing" },
      { id: "garden-steam", x: 88, y: 398, r: 36, label: "the teapot stops steaming" },
      { id: "garden-koi", x: 356, y: 494, r: 40, label: "a koi is missing from the pond" },
    ],
  },
];
