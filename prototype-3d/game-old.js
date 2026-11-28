const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

let W = 0, H = 0;
let cam = { x: 0, y: 0 };
let dragging = false;
let moved = false;
let lastPointer = { x: 0, y: 0 };

let gold = Number(localStorage.getItem("nova_gold") || 1000);
let energy = Number(localStorage.getItem("nova_energy") || 100);

let selectedUnits = [];
let selectedBuilding = null;
let gameTime = 0;

const UNIT_TYPES = {
  infantry: {
    name: "مشاة",
    cost: 100,
    hp: 100,
    attack: 18,
    range: 75,
    speed: 85,
    color: "#3fa7ff"
  },

  vehicle: {
    name: "مركبة",
    cost: 220,
    hp: 180,
    attack: 32,
    range: 110,
    speed: 125,
    color: "#44c76a"
  },

  tank: {
    name: "دبابة",
    cost: 450,
    hp: 400,
    attack: 65,
    range: 125,
    speed: 65,
    color: "#e5a83b"
  },

  artillery: {
    name: "مدفعية",
    cost: 650,
    hp: 220,
    attack: 100,
    range: 260,
    speed: 40,
    color: "#d46be8"
  }
};

const BUILDING_TYPES = {
  barracks: {
    name: "ثكنة",
    cost: 500,
    hp: 700,
    color: "#2986cc"
  },

  factory: {
    name: "مصنع",
    cost: 900,
    hp: 1000,
    color: "#4cae61"
  },

  command: {
    name: "مركز قيادة",
    cost: 1200,
    hp: 1500,
    color: "#e0a33d"
  }
};

const world = {
  w: 2400,
  h: 1500,

  territories: [
    { id: 1, x: 100, y: 100, w: 500, h: 350, owner: "player", income: 30 },
    { id: 2, x: 700, y: 80, w: 450, h: 330, owner: "neutral", income: 20 },
    { id: 3, x: 1300, y: 100, w: 550, h: 350, owner: "enemy", income: 35 },

    { id: 4, x: 250, y: 600, w: 480, h: 350, owner: "neutral", income: 30 },
    { id: 5, x: 900, y: 560, w: 500, h: 390, owner: "enemy", income: 40 },
    { id: 6, x: 1550, y: 600, w: 550, h: 400, owner: "enemy", income: 45 },

    { id: 7, x: 550, y: 1100, w: 550, h: 300, owner: "neutral", income: 40 },
    { id: 8, x: 1250, y: 1100, w: 600, h: 300, owner: "enemy", income: 50 }
  ],

  bases: [
    {
      id: 1,
      x: 330,
      y: 270,
      owner: "player",
      hp: 1500,
      maxHp: 1500
    },

    {
      id: 2,
      x: 1650,
      y: 270,
      owner: "enemy",
      hp: 1500,
      maxHp: 1500
    }
  ],

  buildings: [
    {
      id: 1,
      type: "barracks",
      x: 430,
      y: 330,
      owner: "player",
      hp: 700,
      maxHp: 700
    },

    {
      id: 2,
      type: "factory",
      x: 520,
      y: 250,
      owner: "player",
      hp: 1000,
      maxHp: 1000
    },

    {
      id: 3,
      type: "barracks",
      x: 1550,
      y: 330,
      owner: "enemy",
      hp: 700,
      maxHp: 700
    }
,
    {
      id: 4,
      type: "barracks",
      x: 850,
      y: 250,
      owner: "neutral",
      hp: 700,
      maxHp: 700,
      garrison: 6
    },
    {
      id: 5,
      type: "factory",
      x: 1050,
      y: 750,
      owner: "neutral",
      hp: 1000,
      maxHp: 1000,
      garrison: 8
    }
  ],

  units: [
    {
      id: 1,
      type: "infantry",
      x: 300,
      y: 230,
      owner: "player",
      hp: 100,
      maxHp: 100
    },

    {
      id: 2,
      type: "infantry",
      x: 370,
      y: 270,
      owner: "player",
      hp: 100,
      maxHp: 100
    },

    {
      id: 3,
      type: "vehicle",
      x: 440,
      y: 280,
      owner: "player",
      hp: 180,
      maxHp: 180
    },

    {
      id: 101,
      type: "infantry",
      x: 1550,
      y: 230,
      owner: "enemy",
      hp: 100,
      maxHp: 100
    },

    {
      id: 102,
      type: "vehicle",
      x: 1630,
      y: 280,
      owner: "enemy",
      hp: 180,
      maxHp: 180
    },

    {
      id: 103,
      type: "tank",
      x: 1720,
      y: 320,
      owner: "enemy",
      hp: 400,
      maxHp: 400
    }
  ]
};

function resize() {
  const rect = canvas.getBoundingClientRect();

  W = rect.width;
  H = rect.height;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  canvas.width = W * dpr;
  canvas.height = H * dpr;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

window.addEventListener("resize", resize);
resize();

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function unitStats(unit) {
  return UNIT_TYPES[unit.type];
}

function ownerColor(owner) {
  if (owner === "player") return "#2878d8";
  if (owner === "enemy") return "#c83e3e";
  return "#777d86";
}

function findNearestEnemy(unit) {
  let nearest = null;
  let nearestDistance = Infinity;

  for (const other of world.units) {
    if (other.owner === unit.owner) continue;
    if (other.hp <= 0) continue;

    const d = distance(unit, other);

    if (d < nearestDistance) {
      nearestDistance = d;
      nearest = other;
    }
  }

  return nearest;
}

function moveUnit(unit, target, dt) {
  const stats = unitStats(unit);

  const dx = target.x - unit.x;
  const dy = target.y - unit.y;

  const d = Math.hypot(dx, dy);

  if (d < 2) return;

  unit.x += dx / d * stats.speed * dt;
  unit.y += dy / d * stats.speed * dt;

  unit.x = Math.max(15, Math.min(world.w - 15, unit.x));
  unit.y = Math.max(15, Math.min(world.h - 15, unit.y));
}

function attackUnit(attacker, target, dt) {
  const stats = unitStats(attacker);

  target.hp -= stats.attack * dt;

  if (target.hp <= 0) {
    target.hp = 0;

    if (target.owner === "enemy") {
      gold += 75;
    }
  }
}

function updateCombat(dt) {
  for (const unit of world.units) {
    if (unit.hp <= 0) continue;

    const stats = unitStats(unit);
    const enemy = findNearestEnemy(unit);

    if (!enemy) continue;

    const d = distance(unit, enemy);

    if (d <= stats.range) {
      attackUnit(unit, enemy, dt);
    } else if (unit.owner === "enemy") {
      moveUnit(unit, enemy, dt);
    }
  }

  world.units = world.units.filter(unit => unit.hp > 0);
}

function territoryContains(t, unit) {
  return (
    unit.x >= t.x &&
    unit.x <= t.x + t.w &&
    unit.y >= t.y &&
    unit.y <= t.y + t.h
  );
}


function updateBuildingOwnership() {
  for (const building of world.buildings) {
    if (building.owner !== "neutral") continue;

    const nearby = world.units.filter(unit =>
      unit.hp > 0 &&
      unit.owner !== "neutral" &&
      Math.hypot(unit.x - building.x, unit.y - building.y) < 65
    );

    const playerCount = nearby.filter(u => u.owner === "player").length;
    const enemyCount = nearby.filter(u => u.owner === "enemy").length;

    if (playerCount >= 3 && enemyCount === 0) {
      building.owner = "player";
      building.garrison = 3;
    } else if (enemyCount >= 3 && playerCount === 0) {
      building.owner = "enemy";
      building.garrison = 3;
    }
  }
}

function updateTerritories() {
  for (const t of world.territories) {
    let player = 0;
    let enemy = 0;

    for (const unit of world.units) {
      if (!territoryContains(t, unit)) continue;

      if (unit.owner === "player") player++;
      if (unit.owner === "enemy") enemy++;
    }

    if (player > 0 && enemy === 0) {
      t.owner = "player";
    } else if (enemy > 0 && player === 0) {
      t.owner = "enemy";
    }
  }
}

function generateIncome(dt) {
  let income = 0;

  for (const territory of world.territories) {
    if (territory.owner === "player") {
      income += territory.income;
    }
  }

  gold += income * dt / 10;
}

function spawnUnit(type, owner = "player") {
  const stats = UNIT_TYPES[type];

  if (owner === "player" && gold < stats.cost) {
    alert(`تحتاج ${stats.cost} ذهب لإنشاء ${stats.name}`);
    return;
  }

  if (owner === "player") {
    gold -= stats.cost;
  }

  const base =
    owner === "player"
      ? world.bases.find(b => b.owner === "player")
      : world.bases.find(b => b.owner === "enemy");

  if (!base) return;

  world.units.push({
    id: Date.now() + Math.random(),
    type,
    x: base.x + (Math.random() * 100 - 50),
    y: base.y + (Math.random() * 100 - 50),
    owner,
    hp: stats.hp,
    maxHp: stats.hp
  });

  saveGame();
}

function buildBuilding(type) {
  const data = BUILDING_TYPES[type];

  if (gold < data.cost) {
    alert(`تحتاج ${data.cost} ذهب لبناء ${data.name}`);
    return;
  }

  gold -= data.cost;

  const base = world.bases.find(b => b.owner === "player");

  world.buildings.push({
    id: Date.now(),
    type,
    x: base.x + Math.random() * 180 - 90,
    y: base.y + Math.random() * 180 - 90,
    owner: "player",
    hp: data.hp,
    maxHp: data.hp
  });

  saveGame();
}

function saveGame() {
  localStorage.setItem("nova_gold", Math.floor(gold));
  localStorage.setItem("nova_energy", Math.floor(energy));
}


// ===== NOVA WARS NATURAL WORLD =====
function drawNaturalWorld() {
  // Deep ocean
  ctx.fillStyle = "#174b68";
  ctx.fillRect(0, 0, world.w, world.h);

  // Ocean light variations
  for (let i = 0; i < 90; i++) {
    const x = (i * 197) % world.w;
    const y = (i * 113) % world.h;
    ctx.fillStyle = "rgba(120,205,225,0.07)";
    ctx.beginPath();
    ctx.ellipse(x, y, 35, 9, -0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Island shapes behind territories
  const islands = [
    [430, 350, 390, 250],
    [1120, 330, 420, 270],
    [1850, 370, 390, 250],
    [650, 1050, 440, 260],
    [1450, 1050, 480, 270]
  ];

  for (const [x, y, rx, ry] of islands) {
    // Beach edge
    ctx.fillStyle = "#c8b477";
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    // Green land
    ctx.fillStyle = "#527b3d";
    ctx.beginPath();
    ctx.ellipse(x, y, rx - 18, ry - 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // Inner terrain
    ctx.fillStyle = "rgba(145,169,83,0.30)";
    ctx.beginPath();
    ctx.ellipse(x - 25, y - 25, rx * 0.65, ry * 0.55, -0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Small decorative forests
  for (let i = 0; i < 65; i++) {
    const x = 120 + (i * 173) % (world.w - 240);
    const y = 100 + (i * 97) % (world.h - 200);

    // Keep decorations distributed around the world
    ctx.fillStyle = "#294f32";
    ctx.beginPath();
    ctx.arc(x, y, 10 + (i % 4) * 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#477a3e";
    ctx.beginPath();
    ctx.arc(x - 4, y - 5, 7, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGrid() {
  ctx.strokeStyle = "rgba(255,255,255,.06)";
  ctx.lineWidth = 1;

  for (let x = 0; x <= world.w; x += 50) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, world.h);
    ctx.stroke();
  }

  for (let y = 0; y <= world.h; y += 50) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(world.w, y);
    ctx.stroke();
  }
}

function drawTerritories() {
  for (const t of world.territories) {
    ctx.fillStyle = ownerColor(t.owner);
    ctx.globalAlpha = 0.30;

    ctx.fillRect(t.x, t.y, t.w, t.h);

    ctx.globalAlpha = 1;

    ctx.strokeStyle = ownerColor(t.owner);
    ctx.lineWidth = 4;

    ctx.strokeRect(t.x, t.y, t.w, t.h);

    ctx.fillStyle = "#fff";
    ctx.font = "bold 18px Arial";

    ctx.fillText(
      t.owner === "player"
        ? "أرضك"
        : t.owner === "enemy"
          ? "أرض العدو"
          : "أرض محايدة",
      t.x + 15,
      t.y + 28
    );

    ctx.font = "13px Arial";

    ctx.fillText(
      `دخل: ${t.income}`,
      t.x + 15,
      t.y + 50
    );
  }
}

function drawBuildings() {
  for (const b of world.buildings) {
    const data = BUILDING_TYPES[b.type];

    ctx.fillStyle = data.color;

    ctx.fillRect(
      b.x - 28,
      b.y - 28,
      56,
      56
    );

    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2;

    ctx.strokeRect(
      b.x - 28,
      b.y - 28,
      56,
      56
    );

    ctx.fillStyle = "#111";
    ctx.fillRect(b.x - 30, b.y - 40, 60, 5);

    ctx.fillStyle = "#51d36b";

    ctx.fillRect(
      b.x - 30,
      b.y - 40,
      60 * Math.max(0, b.hp) / b.maxHp,
      5
    );

    ctx.fillStyle = "#fff";
    ctx.font = "11px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
      data.name,
      b.x,
      b.y + 48
    );

    ctx.textAlign = "start";
  }
}

function drawBases() {
  for (const base of world.bases) {
    ctx.fillStyle = ownerColor(base.owner);

    ctx.fillRect(
      base.x - 38,
      base.y - 38,
      76,
      76
    );

    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 3;

    ctx.strokeRect(
      base.x - 38,
      base.y - 38,
      76,
      76
    );

    ctx.fillStyle = "#111";
    ctx.fillRect(
      base.x - 40,
      base.y - 52,
      80,
      7
    );

    ctx.fillStyle = "#50d26b";

    ctx.fillRect(
      base.x - 40,
      base.y - 52,
      80 * Math.max(0, base.hp) / base.maxHp,
      7
    );
  }
}

function drawUnits() {
  for (const unit of world.units) {
    const stats = unitStats(unit);

    ctx.beginPath();

    ctx.arc(
      unit.x,
      unit.y,
      unit.type === "tank" ? 22 : 18,
      0,
      Math.PI * 2
    );

    ctx.fillStyle =
      unit.owner === "enemy"
        ? "#d44747"
        : stats.color;

    ctx.fill();

    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2;

    ctx.stroke();

    ctx.fillStyle = "#111";

    ctx.fillRect(
      unit.x - 25,
      unit.y - 34,
      50,
      5
    );

    ctx.fillStyle = "#48d66b";

    ctx.fillRect(
      unit.x - 25,
      unit.y - 34,
      50 * Math.max(0, unit.hp) / unit.maxHp,
      5
    );

    if (selectedUnits.includes(unit)) {
      ctx.beginPath();

      ctx.arc(
        unit.x,
        unit.y,
        29,
        0,
        Math.PI * 2
      );

      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 3;

      ctx.stroke();
    }
  }
}

function draw() {
  ctx.clearRect(0, 0, W, H);

  ctx.save();

  ctx.translate(-cam.x, -cam.y);

  ctx.fillStyle = "#31552d";
  ctx.fillRect(0, 0, world.w, world.h);

  drawGrid();
  drawTerritories();
  drawBuildings();
  drawBases();
  drawUnits();

  ctx.restore();

  updateUI();
}

function updateUI() {
  document.getElementById("gold").textContent =
    Math.floor(gold);

  document.getElementById("energy").textContent =
    Math.floor(energy);

  if (selectedUnits.length === 0) {
    document.getElementById("selected").textContent =
      "اختر وحدة";
  } else {
    document.getElementById("selected").textContent =
      `⚔️ ${selectedUnits.length} وحدة محددة`;
  }
}

function worldPosition(clientX, clientY) {
  return {
    x: clientX + cam.x,
    y: clientY + cam.y
  };
}

function selectAt(position) {
  let found = null;

  for (const unit of world.units) {
    if (distance(unit, position) < 30) {
      found = unit;
      break;
    }
  }

  if (found) {
    if (found.owner === "player") {
      selectedUnits = [found];
    }

    draw();
    return;
  }

  if (
    selectedUnits.length > 0 &&
    selectedUnits.every(u => u.owner === "player")
  ) {
    for (const unit of selectedUnits) {
      unit.target = {
        x: position.x,
        y: position.y
      };
    }
  }
}

canvas.addEventListener("pointerdown", e => {
  dragging = true;
  moved = false;

  lastPointer = {
    x: e.clientX,
    y: e.clientY
  };
});

canvas.addEventListener("pointermove", e => {
  if (!dragging) return;

  const dx = e.clientX - lastPointer.x;
  const dy = e.clientY - lastPointer.y;

  if (Math.abs(dx) + Math.abs(dy) > 4) {
    moved = true;
  }

  cam.x -= dx;
  cam.y -= dy;

  const maxX = Math.max(0, world.w - W);
  const maxY = Math.max(0, world.h - H);

  cam.x = Math.max(0, Math.min(maxX, cam.x));
  cam.y = Math.max(0, Math.min(maxY, cam.y));

  lastPointer = {
    x: e.clientX,
    y: e.clientY
  };

  draw();
});

canvas.addEventListener("pointerup", e => {
  if (!dragging) return;

  dragging = false;

  if (moved) return;

  selectAt(
    worldPosition(
      e.clientX,
      e.clientY
    )
  );
});

document.getElementById("army").onclick = () => {
  spawnUnit("infantry");
};

document.getElementById("build").onclick = () => {
  buildBuilding("barracks");
};

function updatePlayerOrders(dt) {
  for (const unit of world.units) {
    if (unit.owner !== "player") continue;
    if (!unit.target) continue;

    const d = distance(unit, unit.target);

    if (d < 8) {
      unit.target = null;
      continue;
    }

    moveUnit(unit, unit.target, dt);
  }
}

function enemyProduction() {
  if (Math.floor(gameTime) % 8 !== 0) return;

  if (world.units.filter(u => u.owner === "enemy").length >= 12) {
    return;
  }

  const types = ["infantry", "vehicle", "tank"];

  spawnUnit(
    types[Math.floor(Math.random() * types.length)],
    "enemy"
  );
}

let lastTime = performance.now();

function loop(now) {
  const dt = Math.min(
    (now - lastTime) / 1000,
    0.05
  );

  lastTime = now;

  gameTime += dt;

  updatePlayerOrders(dt);
  updateCombat(dt);
  updateTerritories();
  updateBuildingOwnership();
  generateIncome(dt);
  enemyProduction();

  if (Math.floor(gameTime) % 3 === 0) {
    saveGame();
  }

  draw();

  requestAnimationFrame(loop);
}

setInterval(() => {
  energy = Math.min(100, energy + 1);
  saveGame();
}, 3000);

updateUI();
requestAnimationFrame(loop);

// ===== NOVA WARS MAIN MENU =====

const savedPlayerName =
  localStorage.getItem("nova_player_name") || "Commander";

document.getElementById("player-name").textContent =
  savedPlayerName;

document.getElementById("play-game").addEventListener("click", () => {
  document.getElementById("main-menu").classList.add("hidden");
  document.body.classList.add("playing");
  resize();
  draw();
});

document.getElementById("change-player").addEventListener("click", () => {
  const current =
    localStorage.getItem("nova_player_name") || "Commander";

  const name = prompt("اكتب اسم القائد:", current);

  if (name && name.trim()) {
    const cleanName = name.trim().slice(0, 20);

    localStorage.setItem("nova_player_name", cleanName);

    document.getElementById("player-name").textContent =
      cleanName;
  }
});
