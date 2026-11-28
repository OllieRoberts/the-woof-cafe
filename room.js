"use strict";

(() => {
  const room = get("cafe-room");
  const canvas = get("room-canvas");
  const service = get("cafe-game");
  const editor = get("room-decor");
  const form = get("room-decor-form");
  const stationDialog = get("room-station");
  const stationContent = get("room-station-content");
  const decorStatus = get("room-decor-status");
  const ghost = get("room-drag-item");
  const props = {
    plant: { name: "Plant", icon: "🪴", size: 0.62, height: 1.05, bench: true },
    flowers: { name: "Flowers", icon: "💐", size: 0.42, height: 0.52, bench: true },
    lamp: { name: "Lamp", icon: "🏮", size: 0.40, height: 0.77, bench: true },
    stool: { name: "Stool", icon: "🪑", size: 0.52, height: 0.53, bench: false },
    jar: { name: "Treat jar", icon: "🫙", size: 0.34, height: 0.36, bench: true },
    bed: { name: "Dog bed", icon: "🧺", size: 0.92, height: 0.27, bench: false },
    water: { name: "Water bowl", icon: "💧", size: 0.53, height: 0.16, bench: true },
    books: { name: "Books", icon: "📚", size: 0.49, height: 0.22, bench: true },
    cushion: { name: "Cushion", icon: "🟨", size: 0.62, height: 0.18, bench: true },
    toy: { name: "Dog toy", icon: "🦴", size: 0.43, height: 0.15, bench: true },
    mug: { name: "Mug", icon: "☕", size: 0.34, height: 0.27, bench: true },
    basket: { name: "Toy basket", icon: "🧺", size: 0.76, height: 0.57, bench: false },
    clock: { name: "Table clock", icon: "🕰️", size: 0.44, height: 0.42, bench: true },
    sideTable: { name: "Side table", icon: "🪵", size: 0.75, height: 0.66, bench: false },
  };
  const premiumShapes = {
    neonBowl: { size: 0.54, height: 0.16, bench: true },
    cupcakeStand: { size: 0.53, height: 0.51, bench: true },
    fern: { size: 0.85, height: 1.22, bench: true },
    loungeChair: { size: 1.17, height: 1.03, bench: false },
    jukebox: { size: 0.85, height: 1.42, bench: false },
  };
  const premiumButtons = new Map();
  for (const [kind, shape] of Object.entries(premiumShapes)) {
    const item = cafeShopItems[kind];
    props[kind] = { ...item, ...shape };
    const button = makeTile(item.icon, item.name);
    button.dataset.prop = kind;
    const price = document.createElement("small");
    price.textContent = `🔒 ${item.price} coins`;
    button.append(price);
    get("room-palette").append(button);
    premiumButtons.set(kind, { button, price });
  }
  const propButtons = [...editor.querySelectorAll("[data-prop]")];
  const itemLimit = 40;
  const layoutVersion = 2;
  const halfWidth = 10;
  const halfDepth = 9;
  const eyeHeight = 1.58;
  const focal = 1.54;
  const location = get("room-location");
  const useButton = get("room-use");
  const roomKey = "the-woof-cafe-room-v1";

  const walls = {
    rose: ["#f1ccba", "#c77d7f", "#fff2da"],
    mint: ["#c7dbc1", "#688d75", "#fff4d9"],
    blue: ["#cdd8ed", "#7285af", "#fff1da"],
  };
  const finishes = {
    oak: ["#a86d48", "#e1a871", "#72492f"],
    walnut: ["#644437", "#926c4c", "#412d2a"],
    cream: ["#dcb59a", "#fff1d6", "#ae7b61"],
  };
  const decor = { benches: "oak", rug: "stripe", decorations: "plants", items: [] };
  let previousLayout;
  try {
    const saved = JSON.parse(localStorage.getItem(roomKey));
    if (saved && Object.hasOwn(walls, saved.walls)) {
      preferences.theme = saved.walls;
      applyDesign();
      save();
    }
    if (saved && Object.hasOwn(finishes, saved.benches)) decor.benches = saved.benches;
    if (["stripe", "checker", "none"].includes(saved?.rug)) decor.rug = saved.rug;
    if (["plants", "lights", "art"].includes(saved?.decorations)) decor.decorations = saved.decorations;
    if (Array.isArray(saved?.items)) {
      decor.items = saved.items.filter((item) => item && Object.hasOwn(props, item.kind)
        && [item.x, item.y, item.z].every(Number.isFinite)).slice(0, itemLimit);
    }
    previousLayout = saved?.layout;
  } catch {
    // The room works with its default décor if browser storage is unavailable.
  }

  const stations = [
    { title: "Prep bench", action: "Cook food", id: "cafe-kitchen", x: -7.15, z: -4.15, w: 1.60, d: 4.0, top: 1.04, placeable: true },
    { title: "Display cabinet", action: "Open cabinet", id: "cafe-cabinet", x: 4.55, z: -3.65, w: 1.45, d: 3.05, top: 1.91 },
    { title: "Service counter", action: "Check order", id: "cafe-orders", x: 1.0, z: -6.0, w: 3.5, d: 1, top: 1.04, placeable: true },
  ];
  const [prep, cabinet, counter] = stations;
  const tables = [
    { x: -6.65, z: 4, w: 2.2, d: 1.8 },
    { x: 5.7, z: 4, w: 2.1, d: 1.75 },
    { x: -5.15, z: 7.05, w: 1.75, d: 1.45 },
    { x: 5.4, z: 7.04, w: 1.75, d: 1.45 },
  ].map((table) => ({ ...table, top: 0.94, placeable: true }));
  const worktops = [
    { x: -8.3, z: -7.86, w: 2.65, d: 1.0, top: 1.04, placeable: true },
    { x: 7.37, z: -7.45, w: 2.85, d: 0.95, top: 1.04, placeable: true },
  ];
  const partitions = [
    { x: -3.2, z: -6.85, w: 0.26, d: 4.21, top: 1.2 },
    { x: -3.2, z: -0.16, w: 0.26, d: 1.55, top: 1.2 },
    { x: -8.15, z: 0.62, w: 3.69, d: 0.25, top: 1.2 },
    { x: 7.53, z: 0.62, w: 4.93, d: 0.25, top: 1.2 },
    { x: -1.9, z: 0.62, w: 2.35, d: 0.25, top: 1.2 },
  ];
  const booths = [
    { x: -8.9, z: 4.0, w: 0.92, d: 2.55, top: 0.54 },
    { x: 7.7, z: 4.0, w: 0.92, d: 2.55, top: 0.54 },
  ];
  const obstacles = [...stations, ...tables, ...worktops, ...partitions, ...booths];
  const tabletopFixtures = [
    { x: prep.x, z: prep.z - 1.2, w: 0.92, d: 0.65, top: 1.085, placeable: false },
    { x: prep.x, z: prep.z + 0.73, w: 0.88, d: 0.65, top: 1.09, placeable: true },
  ];
  const placementSurfaces = [...obstacles, ...tabletopFixtures];
  const rugs = [
    { x: 1.64, z: 3.3, w: 3.4, d: 4.6 },
    { x: 0.72, z: -3.06, w: 3.16, d: 3.25 },
  ];

  const garden = { halfWidth: 11.5, end: 28 };
  const pen = { x: 4.75, z: 21.0, w: 9.2, d: 10 };
  const door = { title: "Café door", control: "café door", x: 0, z: halfDepth, width: 3, height: 2.53, open: false, angle: 0 };
  const gate = { title: "Play pen gate", control: "play pen gate", x: 4.75, z: pen.z - pen.d / 2, width: 2.65, height: 1.05, open: false, angle: 0 };
  const bathroom = { end: 15.6, north: 3.05, south: 8.20 };
  const bathroomDoor = { title: "Bathroom door", control: "bathroom door", x: halfWidth, z: 6.34,
    width: 2.28, height: 2.53, open: false, angle: 0, side: true };
  const vanity = { x: 14.58, z: 4.09, w: 1.55, d: 0.95 };
  const toilet = { x: 14.47, z: 7.08, w: 1.32, d: 1.04 };
  const bathroomFixtures = [{ ...vanity, top: 1.38 }, { ...toilet, top: 1.02 }];
  const bathMat = { x: 12.63, z: 5.2, w: 1.38, d: 1.11, top: 0.027 };
  const portals = [door, gate, bathroomDoor];
  const gateFootprint = { x: gate.x, z: gate.z, w: gate.width, d: 0.85 };
  const bathDoorFootprint = { x: bathroomDoor.x + 0.45, z: bathroomDoor.z, w: 1.1, d: bathroomDoor.width };
  const cafeDoorFootprint = { x: door.x, z: door.z, w: door.width, d: 0.85 };
  const fenceLine = [
    { x: pen.x, z: pen.z + pen.d / 2, w: pen.w, d: 0.13 },
    { x: pen.x - pen.w / 2, z: pen.z, w: 0.13, d: pen.d },
    { x: pen.x + pen.w / 2, z: pen.z, w: 0.13, d: pen.d },
  ];
  for (const side of [-1, 1]) {
    const width = (pen.w - gate.width) / 2;
    fenceLine.push({ x: gate.x + side * (gate.width + width) / 2, z: gate.z, w: width, d: 0.13 });
  }
  const gardenFurniture = [
    { x: -6.6, z: 16.9, w: 5.2, d: 3.2 },
    { x: -8.9, z: 12.8, w: 1.0, d: 2.35 },
    { x: -8.7, z: 22.6, w: 1.3, d: 2.2 },
    { x: 3.05, z: 23.9, w: 2.3, d: 1.25 },
    { x: 8.05, z: 22.75, w: 0.65, d: 1.92 },
  ];
  const outdoorObstacles = [...fenceLine, ...gardenFurniture];
  const gardenPath = [
    ...Array.from({ length: 10 }, (_, i) => ({ x: 4.75 * i / 9, z: 9.46 + 0.64 * i, w: 2.18, d: 0.58 })),
    ...Array.from({ length: 9 }, (_, i) => ({ x: -0.8 - i * 0.68, z: 12.28 + 0.14 * i, w: 0.62, d: 1.49 })),
  ];
  const penMat = { x: pen.x, z: pen.z, w: 3.2, d: 3.8, top: 0.04 };
  const gardenPlacementObstacles = outdoorObstacles.map((obstacle) =>
    ({ ...obstacle, top: fenceLine.includes(obstacle) ? 1.2 : 1.0 }));
  const fetch = { title: "Dog play pen", action: "Toss ball", x: 5.1, z: 19.6 };
  const fetchRound = { elapsed: 0, active: false, direction: -1 };

  function inside(x, z, item, margin = 0) {
    return Math.abs(x - item.x) < item.w / 2 + margin && Math.abs(z - item.z) < item.d / 2 + margin;
  }

  function decorZone(x, z) {
    return z > halfDepth ? "garden" : x > halfWidth ? "bathroom" : "cafe";
  }

  function floorHeight(x, z) {
    if (z > halfDepth) {
      if (inside(x, z, penMat)) return penMat.top;
      if (gardenPath.some((tile) => inside(x, z, tile))) return 0.017;
      return inside(x, z, pen, -0.06) ? 0.008 : -0.01;
    }
    if (x > halfWidth) return inside(x, z, bathMat) ? bathMat.top : 0;
    return decor.rug !== "none" && rugs.some((rug) => inside(x, z, rug)) ? 0.029 : 0;
  }

  function areaAt(x, z) {
    if (z > halfDepth) return inside(x, z, pen) ? "Dog play pen" : "Café garden";
    if (x > halfWidth) return "Bathroom";
    if (z >= 0.62) return "Seating lounge";
    return x < -3.2 ? "Kitchen" : "Ordering area";
  }

  if (previousLayout !== layoutVersion) {
    const relocations = [
      { x: -3.38, z: -1.45, w: 1.55, d: 3.95, to: prep },
      { x: 0, z: -4.45, w: 3.5, d: 1, to: counter },
      { x: -4.45, z: 3.3, w: 2.2, d: 1.8, to: tables[0] },
      { x: 4.5, z: 3.1, w: 2.05, d: 1.7, to: tables[1] },
    ];
    for (const [index, object] of decor.items.entries()) {
      const old = object.y > 0.5 && relocations.find((place) => inside(object.x, object.z, place, 0.1));
      if (old) {
        object.x += old.to.x - old.x;
        object.z += old.to.z - old.z;
        object.y = old.to.top;
      } else {
        if (obstacles.some((obstacle) => inside(object.x, object.z, obstacle, 0.24))) {
          object.x = -2.30 + (index % 4) * 0.67;
          object.z = 1.45 + Math.floor(index / 4) * 0.82;
        }
        object.y = floorHeight(object.x, object.z);
      }
    }
    saveDecor();
  }

  const stationHomes = new Map(stations.map(({ id }) => {
    const marker = document.createComment("Station home");
    get(id).before(marker);
    return [id, marker];
  }));
  const player = { x: 0.78, z: 5.85, yaw: -0.13, pitch: -0.12 };
  const keys = new Set();
  const movement = ["w", "a", "s", "d", "arrowup", "arrowleft", "arrowdown", "arrowright", "pageup", "pagedown"];
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  let renderer;
  let frame = 0;
  let previous = 0;
  let nearby;
  let drag;
  let paletteDrag;
  let chosenProp;
  let movingIndex = -1;
  let audio;
  let bellTimer;
  const roomTouches = new Map();

  function distanceTo(item) {
    const dx = Math.max(0, Math.abs(item.x - player.x) - item.w / 2);
    const dz = Math.max(0, Math.abs(item.z - player.z) - item.d / 2);
    return Math.hypot(dx, dz);
  }

  function portalOffset(portal, x, z) {
    const dx = x - portal.x;
    const dz = z - portal.z;
    return portal.side ? [-dz, dx] : [dx, dz];
  }

  function portalBlocks(portal, x, z) {
    const [offset, depth] = portalOffset(portal, x, z);
    const alongHinge = offset + portal.width / 2;
    const along = alongHinge * Math.cos(portal.angle) + depth * Math.sin(portal.angle);
    const across = depth * Math.cos(portal.angle) - alongHinge * Math.sin(portal.angle);
    return along > -0.25 && along < portal.width + 0.19 && Math.abs(across) < 0.27;
  }

  function canMove(x, z) {
    const nearFrontWall = Math.abs(z - halfDepth) < 0.29;
    if (nearFrontWall && Math.abs(x - door.x) > door.width / 2 - 0.25) return false;
    if (portals.some((portal) => portalBlocks(portal, x, z))) return false;
    if (z <= halfDepth) {
      const hall = Math.abs(z - bathroomDoor.z) < bathroomDoor.width / 2 - 0.25;
      if (Math.abs(x - halfWidth) < 0.34 && !hall) return false;
      if (x > halfWidth) {
        return x < bathroom.end - 0.30 && z > bathroom.north + 0.30 && z < bathroom.south - 0.30
          && !bathroomFixtures.some((fixture) => inside(x, z, fixture, 0.24));
      }
      return x > -halfWidth + 0.34 && z > -halfDepth + 0.34
        && !obstacles.some((item) => inside(x, z, item, 0.23));
    }
    return Math.abs(x) < garden.halfWidth - 0.29 && z < garden.end - 0.29
      && !outdoorObstacles.some((item) => inside(x, z, item, 0.22));
  }

  function useNearby() {
    if (portals.includes(nearby)) {
      const [along, across] = portalOffset(nearby, player.x, player.z);
      if (nearby.open && Math.abs(along) < nearby.width / 2 + 0.19 && Math.abs(across) < 0.65) {
        location.textContent = "Step clear of the opening to close it.";
        return;
      }
      nearby.open = !nearby.open;
      location.dataset.ready = "";
    } else if (nearby === fetch) {
      if (fetchRound.active) return;
      fetchRound.active = true;
      fetchRound.elapsed = 0;
      fetchRound.direction *= -1;
      location.dataset.ready = "";
    } else {
      openStation();
    }
  }

  function update(delta) {
    for (const portal of portals) {
      const goal = portal.open ? Math.PI / 2 : 0;
      portal.angle += clamp(goal - portal.angle, -5.8 * delta, 5.8 * delta);
    }
    if (fetchRound.active) {
      fetchRound.elapsed += delta;
      if (fetchRound.elapsed >= 4.4) {
        fetchRound.active = false;
        location.dataset.ready = "";
      }
    }
    const held = [...roomTouches.values()];
    const down = (...names) => names.some((name) => keys.has(name) || held.includes(name));
    player.yaw += (Number(down("arrowright")) - Number(down("arrowleft"))) * delta * 1.65;
    player.pitch = clamp(player.pitch + (Number(down("pageup")) - Number(down("pagedown"))) * delta * 1.3, -0.72, 0.65);
    const front = Number(down("w", "arrowup")) - Number(down("s", "arrowdown"));
    const side = Number(down("d")) - Number(down("a"));
    const step = 3.8 * delta / (Math.hypot(front, side) || 1);
    const dx = step * (Math.sin(player.yaw) * front + Math.cos(player.yaw) * side);
    const dz = step * (-Math.cos(player.yaw) * front + Math.sin(player.yaw) * side);
    if (goes(dx, 0)) player.x += dx;
    if (goes(0, dz)) player.z += dz;

    const area = areaAt(player.x, player.z);
    const next = portals.find((portal) => {
      const [along, across] = portalOffset(portal, player.x, player.z);
      return Math.abs(along) < portal.width / 2 + 0.55 && Math.abs(across) < 1.45;
    })
      || stations.find((item) => distanceTo(item) < 1.05)
      || (area === "Dog play pen" ? fetch : undefined);
    if (next !== nearby || location.dataset.area !== area || !location.dataset.ready) {
      nearby = next;
      const stockCount = Object.values(day.stock).reduce((sum, count) => sum + count, 0);
      location.textContent = nearby?.id === "cafe-cabinet" ? `Display cabinet · ${stockCount} stocked`
        : nearby === fetch && fetchRound.active ? "Dog play pen · Mochi is fetching!"
        : nearby?.title || area;
      location.dataset.area = area;
      location.dataset.ready = "true";
      useButton.hidden = !nearby;
      useButton.disabled = nearby === fetch && fetchRound.active;
      if (portals.includes(nearby)) {
        useButton.textContent = `${nearby.open ? "Close" : "Open"} ${nearby.control}`;
      } else if (nearby) useButton.textContent = nearby.action;
    }
  }

  function goes(dx, dz) {
    return canMove(player.x + dx, player.z + dz);
  }

  function animate(time) {
    update(Math.min((time - previous) / 1000, 0.05));
    previous = time;
    renderer.draw(player);
    frame = requestAnimationFrame(animate);
  }

  function stopControls() {
    keys.clear();
    roomTouches.clear();
    drag = null;
    paletteDrag = null;
    ghost.hidden = true;
  }

  function showRoom() {
    if (rush) return;
    service.hidden = true;
    room.hidden = false;
    updateRoomName();
    syncDecorUi();
    location.dataset.ready = "";
    if (!renderer) {
      try { renderer = createRenderer(canvas); } catch (error) {
        console.warn("Could not start the café room.", error);
      }
    }
    get("room-error").hidden = Boolean(renderer);
    room.querySelector(".room-view").hidden = !renderer;
    get("room-help").hidden = !renderer;
    get("room-touch-help").hidden = !renderer;
    window.scrollTo(0, 0);
    if (renderer) {
      renderer.build();
      previous = performance.now();
      frame = requestAnimationFrame(animate);
      canvas.focus({ preventScroll: true });
    } else {
      get("decorate-room").focus();
    }
  }

  function leaveRoom() {
    cancelAnimationFrame(frame);
    stopControls();
    chooseProp(null);
    room.hidden = true;
    service.hidden = false;
    window.scrollTo(0, 0);
    get("enter-room").focus({ preventScroll: true });
  }

  function openStation() {
    if (!nearby || stationDialog.open) return;
    stopControls();
    const currentStation = nearby;
    get("room-station-title").textContent = currentStation.title;
    stationContent.append(get("cafe-orders"));
    if (currentStation.id !== "cafe-orders") stationContent.append(get(currentStation.id));
    get("room-bell").hidden = currentStation.id !== "cafe-orders";
    get("room-bell-status").textContent = "";
    stationDialog.showModal();
  }

  stationDialog.addEventListener("close", () => {
    for (const child of [...stationContent.children]) stationHomes.get(child.id).after(child);
    clearTimeout(bellTimer);
    canvas.focus({ preventScroll: true });
  });

  for (const action of ["cook", "quick-serve", "serve", "next-customer", "start-judging", "replay"]) {
    get(action).addEventListener("click", () => {
      if (!room.hidden) {
        renderer?.build();
        location.dataset.ready = "";
      }
    });
  }

  get("room-bell").addEventListener("click", () => {
    get("room-bell-status").textContent = "Ding! The service bell rang.";
    clearTimeout(bellTimer);
    bellTimer = setTimeout(() => { get("room-bell-status").textContent = ""; }, 1800);
    if (!window.AudioContext) return;
    audio ??= new AudioContext();
    audio.resume().then(() => {
      const now = audio.currentTime;
      const note = audio.createOscillator();
      const volume = audio.createGain();
      note.type = "sine";
      note.frequency.value = 880;
      volume.gain.setValueAtTime(0.075, now);
      volume.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      note.connect(volume);
      volume.connect(audio.destination);
      note.start(now);
      note.stop(now + 0.36);
    }).catch(() => {});
  });

  get("enter-room").addEventListener("click", showRoom);
  get("leave-room").addEventListener("click", leaveRoom);
  get("close-room-station").addEventListener("click", () => stationDialog.close());
  useButton.addEventListener("click", useNearby);

  function updateRoomName() {
    get("room-title").textContent = `Inside ${preferences.name}`;
  }

  function saveDecor() {
    try { localStorage.setItem(roomKey, JSON.stringify({ ...decor, layout: layoutVersion })); } catch { /* Keep this session's choices. */ }
  }

  function syncDecorUi() {
    for (const [kind, { button, price }] of premiumButtons) {
      button.disabled = !ownsCafeItem(kind);
      price.hidden = !button.disabled;
    }
    form.elements.walls.value = preferences.theme;
    for (const field of ["benches", "rug", "decorations"]) form.elements[field].value = decor[field];
    document.body.dataset.benches = decor.benches;
    document.body.dataset.rug = decor.rug;
    get("service-accent").textContent = { plants: "🪴", lights: "💡", art: "🐾" }[decor.decorations];
    const miniature = decor.items.filter(({ x, z }) => decorZone(x, z) === "cafe").map(({ kind, x, y, z }) => {
      const piece = document.createElement("span");
      piece.textContent = props[kind].icon;
      piece.style.left = `${50 + x * 4.6}%`;
      piece.style.bottom = `${23 + (halfDepth - z) * 3.4 + y * 28}px`;
      return piece;
    });
    get("service-props").replaceChildren(...miniature);
    get("room-undo").disabled = !decor.items.length || movingIndex >= 0;
    const placed = get("room-placed");
    placed.replaceChildren(new Option("Choose an item to pick up", ""), ...decor.items.map((item, index) =>
      new Option(`${index + 1}. ${props[item.kind].name} · ${areaAt(item.x, item.z)}`, index)));
    placed.value = movingIndex < 0 ? "" : String(movingIndex);
    placed.disabled = !decor.items.length;
    get("room-remove").disabled = movingIndex < 0;
  }

  function updateDecor() {
    saveDecor();
    syncDecorUi();
    renderer?.build();
  }

  document.addEventListener("cafe-purchase", syncDecorUi);
  get("open-decor-shop").addEventListener("click", stopControls);
  get("open-cafe-shop").addEventListener("click", stopControls);
  get("open-design").addEventListener("click", stopControls);
  get("design-form").addEventListener("submit", () => {
    syncDecorUi();
    if (!room.hidden) {
      updateRoomName();
      renderer?.build();
    }
  });
  get("decorate-room").addEventListener("click", (event) => {
    editor.hidden = !editor.hidden;
    event.currentTarget.setAttribute("aria-expanded", !editor.hidden);
    stopControls();
    chooseProp(null);
    syncDecorUi();
  });
  form.addEventListener("submit", (event) => event.preventDefault());
  form.addEventListener("change", (event) => {
    const { name, value } = event.target;
    if (name === "walls") {
      preferences.theme = value;
      applyDesign();
      save();
    } else if (Object.hasOwn(decor, name)) {
      decor[name] = value;
    }
    updateDecor();
  });

  function chooseProp(kind, index = -1) {
    const wasMoving = movingIndex >= 0;
    chosenProp = kind;
    movingIndex = index;
    room.toggleAttribute("data-placing", Boolean(kind));
    for (const button of propButtons) button.setAttribute("aria-pressed", button.dataset.prop === kind && index < 0);
    get("room-place").disabled = !kind;
    get("room-place-nearby").disabled = !kind;
    decorStatus.textContent = kind
      ? index >= 0 ? `${props[kind].name} picked up. Place it somewhere new, or remove it.`
        : `Place a ${props[kind].name.toLowerCase()} on a clear spot.`
      : "Drag in a decoration or click a placed item to pick it up.";
    if (wasMoving || index >= 0) {
      syncDecorUi();
      renderer?.build();
    }
  }

  function roomRay(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) return null;
    const side = ((clientX - rect.left) * 2 / rect.width - 1) * rect.width / rect.height / focal;
    const up = (1 - (clientY - rect.top) * 2 / rect.height) / focal;
    const forward = Math.cos(player.pitch) - up * Math.sin(player.pitch);
    return {
      x: side * Math.cos(player.yaw) + forward * Math.sin(player.yaw),
      y: Math.sin(player.pitch) + up * Math.cos(player.pitch),
      z: side * Math.sin(player.yaw) - forward * Math.cos(player.yaw),
    };
  }

  function rayBox(ray, x, z, width, depth, bottom, top) {
    let entry = 0;
    let exit = Infinity;
    const axes = [
      [player.x, ray.x, x - width / 2, x + width / 2],
      [eyeHeight, ray.y, bottom, top],
      [player.z, ray.z, z - depth / 2, z + depth / 2],
    ];
    for (const [origin, direction, low, high] of axes) {
      if (Math.abs(direction) < 0.00001) {
        if (origin < low || origin > high) return Infinity;
      } else {
        const a = (low - origin) / direction;
        const b = (high - origin) / direction;
        entry = Math.max(entry, Math.min(a, b));
        exit = Math.min(exit, Math.max(a, b));
      }
    }
    return entry <= exit ? entry : Infinity;
  }

  function findPlacement(kind, clientX, clientY) {
    const ray = roomRay(clientX, clientY);
    if (!ray || ray.y >= -0.005) return null;
    const { size, bench } = props[kind];
    const margin = size * 0.47;
    function at(y) {
      const distance = (y - eyeHeight) / ray.y;
      return { kind, x: player.x + ray.x * distance, y, z: player.z + ray.z * distance, distance };
    }
    let target = at(0);
    const height = floorHeight(target.x, target.z);
    if (height) {
      const onRug = at(height);
      if (floorHeight(onRug.x, onRug.z)) target = onRug;
    }
    let support = null;
    const zone = decorZone(player.x, player.z);
    const surfaces = zone === "cafe" ? placementSurfaces
      : zone === "bathroom" ? bathroomFixtures : gardenPlacementObstacles;
    for (const obstacle of surfaces) {
      const tabletop = at(obstacle.top);
      if (tabletop.distance < 0 || tabletop.distance >= target.distance || !inside(tabletop.x, tabletop.z, obstacle)) continue;
      target = tabletop;
      support = obstacle;
    }
    if (support && (!bench || !support.placeable || !inside(target.x, target.z, support, -margin))) return null;
    if (!clearForProp(target, margin, support, surfaces, zone)
        || surfaces.some((item) => item !== support
          && rayBox(ray, item.x, item.z, item.w, item.d, 0, item.top) < target.distance - 0.03)) return null;
    return { kind, x: target.x, y: target.y, z: target.z };
  }

  function clearForProp({ kind, x, y, z }, margin, support, surfaces, zone) {
    if (decorZone(x, z) !== zone) return false;
    if (zone === "cafe" && (Math.abs(x) > halfWidth - margin || Math.abs(z) > halfDepth - margin)) return false;
    if (zone === "bathroom" && (x < halfWidth + margin || x > bathroom.end - margin
      || z < bathroom.north + margin || z > bathroom.south - margin)) return false;
    if (zone === "garden" && (Math.abs(x) > garden.halfWidth - margin || z < halfDepth + margin
      || z > garden.end - margin || inside(x, z, gateFootprint, margin))) return false;
    if (zone === "bathroom" && inside(x, z, bathDoorFootprint, margin)) return false;
    if (zone === "cafe" && inside(x, z, cafeDoorFootprint, margin)) return false;
    return Math.hypot(x - player.x, z - player.z) >= Math.max(0.46, margin)
      && (support || !surfaces.some((item) => inside(x, z, item, margin)))
      && !decor.items.some((item, index) => index !== movingIndex && Math.abs(item.y - y) < 0.12
        && Math.hypot(item.x - x, item.z - z) < (props[item.kind].size + props[kind].size) * 0.49);
  }

  function nearbyPlacement(kind) {
    const zone = decorZone(player.x, player.z);
    const surfaces = zone === "cafe" ? obstacles : zone === "bathroom" ? bathroomFixtures : gardenPlacementObstacles;
    const area = areaAt(player.x, player.z);
    const angles = [0, -0.48, 0.48, -0.95, 0.95, -1.55, 1.55, Math.PI];
    const margin = props[kind].size * 0.47;
    for (const distance of [1.45, 2, 2.6, 3.2]) {
      for (const offset of angles) {
        const angle = player.yaw + offset;
        const x = player.x + Math.sin(angle) * distance;
        const z = player.z - Math.cos(angle) * distance;
        const spot = { kind, x, y: floorHeight(x, z), z };
        if (areaAt(x, z) === area && clearForProp(spot, margin, null, surfaces, zone)) return spot;
      }
    }
    return null;
  }

  function commitPlacement(kind, spot) {
    if (!renderer || (movingIndex < 0 && decor.items.length >= itemLimit)) {
      decorStatus.textContent = renderer ? "The room is full. Move or remove a decoration to make space." : "Open the 3D room to place an item.";
      return;
    }
    if (!spot) {
      decorStatus.textContent = "Choose a clear spot on the floor or a bench, or use Place nearby.";
      return;
    }
    if (movingIndex >= 0) decor.items[movingIndex] = spot;
    else decor.items.push(spot);
    chooseProp(null);
    updateDecor();
    decorStatus.textContent = `${props[kind].name} placed.`;
  }

  function placeProp(kind, x, y) {
    commitPlacement(kind, findPlacement(kind, x, y));
  }

  function pickProp(x, y) {
    const ray = roomRay(x, y);
    if (!ray) return;
    const zone = decorZone(player.x, player.z);
    const surfaces = zone === "cafe" ? placementSurfaces
      : zone === "bathroom" ? bathroomFixtures : gardenPlacementObstacles;
    let nearest = Math.min(Infinity, ...surfaces.map((item) =>
      rayBox(ray, item.x, item.z, item.w, item.d, 0, item.top)));
    let index = -1;
    decor.items.forEach((item, i) => {
      if (decorZone(item.x, item.z) !== zone) return;
      const { size, height } = props[item.kind];
      const bottom = item.y < 0.1 ? floorHeight(item.x, item.z) : item.y;
      const distance = rayBox(ray, item.x, item.z, size, size, bottom, bottom + height);
      if (distance < nearest) {
        nearest = distance;
        index = i;
      }
    });
    if (index >= 0) chooseProp(decor.items[index].kind, index);
  }

  get("room-placed").addEventListener("change", (event) => {
    const index = event.target.value;
    if (index === "") chooseProp(null);
    else chooseProp(decor.items[index].kind, Number(index));
  });
  get("room-remove").addEventListener("click", () => {
    if (movingIndex < 0) return;
    const [removed] = decor.items.splice(movingIndex, 1);
    chooseProp(null);
    updateDecor();
    decorStatus.textContent = `${props[removed.kind].name} removed.`;
    get("room-placed").focus();
  });
  get("room-place").addEventListener("click", () => {
    if (!chosenProp) return;
    const rect = canvas.getBoundingClientRect();
    const spot = findPlacement(chosenProp, rect.left + rect.width / 2, rect.top + rect.height / 2);
    commitPlacement(chosenProp, spot || nearbyPlacement(chosenProp));
  });
  get("room-place-nearby").addEventListener("click", () => {
    if (chosenProp) commitPlacement(chosenProp, nearbyPlacement(chosenProp));
  });
  get("room-undo").addEventListener("click", () => {
    if (decor.items.pop()) {
      updateDecor();
      decorStatus.textContent = "Last decoration removed.";
    }
  });

  for (const button of propButtons) {
    button.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 || paletteDrag) return;
      paletteDrag = { id: event.pointerId, button, x: event.clientX, y: event.clientY, moved: false };
      button.setPointerCapture(event.pointerId);
    });
    button.addEventListener("pointermove", (event) => {
      if (paletteDrag?.button !== button || paletteDrag.id !== event.pointerId) return;
      if (Math.hypot(event.clientX - paletteDrag.x, event.clientY - paletteDrag.y) > 8) paletteDrag.moved = true;
      if (!paletteDrag.moved) return;
      ghost.hidden = false;
      ghost.toggleAttribute("data-valid", Boolean(renderer && findPlacement(button.dataset.prop, event.clientX, event.clientY)));
      ghost.textContent = props[button.dataset.prop].icon;
      ghost.style.left = `${event.clientX}px`;
      ghost.style.top = `${event.clientY}px`;
    });
    button.addEventListener("pointerup", (event) => {
      if (paletteDrag?.button !== button || paletteDrag.id !== event.pointerId) return;
      const kind = button.dataset.prop;
      if (paletteDrag.moved) {
        chooseProp(kind);
        placeProp(kind, event.clientX, event.clientY);
      } else {
        chooseProp(chosenProp === kind ? null : kind);
      }
      paletteDrag = null;
      ghost.hidden = true;
    });
    button.addEventListener("lostpointercapture", () => {
      if (paletteDrag?.button === button) paletteDrag = null;
      ghost.hidden = true;
    });
    button.addEventListener("click", (event) => {
      if (event.detail === 0) chooseProp(chosenProp === button.dataset.prop ? null : button.dataset.prop);
    });
  }

  syncDecorUi();

  document.addEventListener("keydown", (event) => {
    if (room.hidden || !renderer || stationDialog.open || dialog.open || cafeShop.open || event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.target.matches?.("select, input, textarea")) return;
    const key = event.key.toLowerCase();
    if (movement.includes(key)) {
      event.preventDefault();
      keys.add(key);
    } else if (key === "e" && nearby && !event.repeat) {
      useNearby();
    } else if (key === "escape") {
      if (chosenProp) chooseProp(null);
      else leaveRoom();
    }
  });
  document.addEventListener("keyup", (event) => keys.delete(event.key.toLowerCase()));
  window.addEventListener("blur", stopControls);

  canvas.addEventListener("pointerdown", (event) => {
    if (drag || event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
  });
  canvas.addEventListener("pointermove", (event) => {
    if (drag?.id !== event.pointerId) return;
    if (!editor.hidden && !drag.moved && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 10) return;
    drag.moved = true;
    player.yaw += (event.clientX - drag.x) * 0.0055;
    player.pitch = clamp(player.pitch - (event.clientY - drag.y) * 0.005, -0.72, 0.65);
    drag.x = event.clientX;
    drag.y = event.clientY;
  });
  canvas.addEventListener("pointerup", (event) => {
    if (drag?.id !== event.pointerId || editor.hidden || drag.moved) return;
    if (chosenProp) placeProp(chosenProp, event.clientX, event.clientY);
    else pickProp(event.clientX, event.clientY);
  });
  canvas.addEventListener("lostpointercapture", (event) => {
    if (drag?.id === event.pointerId) drag = null;
  });
  for (const button of room.querySelectorAll("[data-room-key]")) {
    button.addEventListener("pointerdown", (event) => {
      button.setPointerCapture(event.pointerId);
      roomTouches.set(event.pointerId, button.dataset.roomKey);
      update(0.07);
    });
    button.addEventListener("lostpointercapture", (event) => roomTouches.delete(event.pointerId));
    button.addEventListener("click", (event) => {
      if (event.detail !== 0) return;
      keys.add(button.dataset.roomKey);
      update(0.1);
      keys.delete(button.dataset.roomKey);
    });
  }

  function createRenderer(surface) {
    const gl = surface.getContext("webgl", { alpha: false, antialias: true });
    if (!gl) return null;
    const program = gl.createProgram();
    const sources = {
      [gl.VERTEX_SHADER]: `
        attribute vec3 position;
        attribute vec3 colour;
        attribute vec2 uv;
        uniform vec3 eye;
        uniform vec4 rotation;
        uniform float aspect;
        varying vec3 tint;
        varying vec2 texCoord;
        void main() {
          vec3 p = position - eye;
          float forward = p.x * rotation.y - p.z * rotation.x;
          float depth = forward * rotation.z + p.y * rotation.w;
          float y = p.y * rotation.z - forward * rotation.w;
          gl_Position = vec4(${focal.toFixed(2)} * (p.x * rotation.x + p.z * rotation.y) / aspect, ${focal.toFixed(2)} * y,
            depth * 1.002 - 0.1001, depth);
          tint = colour;
          texCoord = uv;
        }`,
      [gl.FRAGMENT_SHADER]: `
        precision mediump float;
        uniform bool textured;
        uniform sampler2D image;
        varying vec3 tint;
        varying vec2 texCoord;
        void main() {
          if (textured) {
            vec4 texel = texture2D(image, texCoord);
            if (texel.a < 0.5) discard;
            gl_FragColor = texel;
          } else {
            gl_FragColor = vec4(tint, 1.0);
          }
        }`,
    };
    for (const [kind, source] of Object.entries(sources)) {
      const shader = gl.createShader(Number(kind));
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);

    const sceneBuffer = gl.createBuffer();
    const spriteBuffer = gl.createBuffer();
    const outdoorMotionBuffer = gl.createBuffer();
    const uniforms = Object.fromEntries(["eye", "rotation", "aspect", "textured"].map((name) => [name, gl.getUniformLocation(program, name)]));
    const attributes = ["position", "colour", "uv"].map((name) => gl.getAttribLocation(program, name));
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0.72, 0.85, 0.89, 1);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(gl.getUniformLocation(program, "image"), 0);

    let vertices = [];
    let sprites = [];
    const textures = new Map();

    function bind(buffer) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      [3, 3, 2].forEach((size, i) => {
        gl.enableVertexAttribArray(attributes[i]);
        gl.vertexAttribPointer(attributes[i], size, gl.FLOAT, false, 32, [0, 12, 24][i]);
      });
    }

    function quad(target, points, rgb) {
      const uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
      for (const i of [0, 1, 2, 0, 2, 3]) target.push(...points[i], ...rgb, ...uv[i]);
    }

    function rgb(colour, shade = 1) {
      return [1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16) * shade / 255);
    }

    function box(x, y, z, width, height, depth, colour) {
      const l = x - width / 2, r = x + width / 2;
      const b = y, t = y + height;
      const n = z - depth / 2, f = z + depth / 2;
      const faces = [
        [[[l,b,f],[r,b,f],[r,t,f],[l,t,f]], 0.91],
        [[[r,b,n],[l,b,n],[l,t,n],[r,t,n]], 0.80],
        [[[l,b,n],[l,b,f],[l,t,f],[l,t,n]], 0.85],
        [[[r,b,f],[r,b,n],[r,t,n],[r,t,f]], 0.78],
        [[[l,t,f],[r,t,f],[r,t,n],[l,t,n]], 1],
        [[[l,b,n],[r,b,n],[r,b,f],[l,b,f]], 0.68],
      ];
      for (const [points, shade] of faces) quad(vertices, points, rgb(colour, shade));
    }

    function cylinder(x, y, z, radius, height, colour, topRadius = radius) {
      for (let n = 0; n < 12; n++) {
        const a = n * Math.PI / 6;
        const b = (n + 1) * Math.PI / 6;
        const v = (angle, r, level) => [x + Math.cos(angle) * r, level, z + Math.sin(angle) * r];
        const lowerA = v(a, radius, y), lowerB = v(b, radius, y);
        const upperA = v(a, topRadius, y + height), upperB = v(b, topRadius, y + height);
        quad(vertices, [lowerA, lowerB, upperB, upperA], rgb(colour, 0.84 + Math.cos(a - 1) * 0.12));
        quad(vertices, [upperA, upperB, [x, y + height, z], upperA], rgb(colour));
      }
    }

    function buildProp({ kind, x, y: savedHeight, z }, [base, top, edge], trim, plaster) {
      const y = savedHeight < 0.1 ? floorHeight(x, z) : savedHeight;
      const cube = (dx, dy, dz, w, h, d, color) => box(x + dx, y + dy, z + dz, w, h, d, color);
      const round = (dx, dy, dz, r, h, color, cap) => cylinder(x + dx, y + dy, z + dz, r, h, color, cap);
      switch (kind) {
        case "plant":
          round(0, 0, 0, 0.17, 0.28, "#b36f52", 0.23);
          round(0, 0.27, 0, 0.23, 0.06, "#df9875");
          cube(0, 0.29, 0, 0.07, 0.57, 0.07, "#658451");
          cube(0, 0.70, 0, 0.37, 0.35, 0.26, "#56825b");
          cube(-0.19, 0.55, 0, 0.28, 0.24, 0.23, "#76a366");
          cube(0.18, 0.45, 0.09, 0.24, 0.23, 0.23, "#91b875");
          break;
        case "flowers":
          round(0, 0, 0, 0.125, 0.22, "#91bfc3", 0.10);
          for (const [i, color] of ["#e88b9d", "#fff1a5", "#ca9eda"].entries()) {
            const dx = (i - 1) * 0.12;
            cube(dx * 0.70, 0.20, 0, 0.025, 0.22, 0.029, "#6f975b");
            round(dx, 0.37 + i % 2 * 0.06, 0, 0.073, 0.075, color);
          }
          break;
        case "lamp":
          round(0, 0, 0, 0.16, 0.06, edge);
          round(0, 0.05, 0, 0.034, 0.52, top);
          round(0, 0.48, 0, 0.188, 0.24, "#f5d785", 0.108);
          round(0, 0.72, 0, 0.04, 0.04, edge);
          break;
        case "stool":
        case "sideTable": {
          const width = props[kind].size;
          const height = props[kind].height;
          cube(0, height - 0.10, 0, width, 0.10, width, top);
          for (const dx of [-width / 3, width / 3]) for (const dz of [-width / 3, width / 3]) {
            cube(dx, 0, dz, 0.08, height - 0.1, 0.08, base);
          }
          break;
        }
        case "bed":
          cube(0, 0, 0, 0.89, 0.12, 0.65, trim);
          cube(0, 0.12, 0, 0.70, 0.055, 0.48, plaster);
          cube(0, 0.12, -0.28, 0.89, 0.15, 0.09, trim);
          for (const dx of [-0.4, 0.4]) cube(dx, 0.12, 0, 0.09, 0.15, 0.62, trim);
          break;
        case "jar":
          round(0, 0, 0, 0.145, 0.28, "#d6ac75", 0.152);
          round(0, 0.275, 0, 0.167, 0.07, "#77998d");
          cube(0, 0.12, 0.14, 0.16, 0.077, 0.025, plaster);
          break;
        case "water":
          round(0, 0, 0, 0.22, 0.13, "#679cae", 0.27);
          round(0, 0.128, 0, 0.212, 0.005, "#b5e9ec");
          break;
        case "books":
          cube(0, 0, 0, 0.46, 0.09, 0.34, "#a3738e");
          cube(0.01, 0.09, 0, 0.42, 0.053, 0.32, plaster);
          cube(-0.025, 0.14, 0.02, 0.43, 0.065, 0.31, "#709a87");
          break;
        case "cushion":
          cube(0, 0, 0, 0.61, 0.08, 0.51, "#b77f58");
          cube(0, 0.08, 0, 0.57, 0.09, 0.47, "#e5b775");
          break;
        case "toy":
          cube(0, 0.025, 0, 0.38, 0.09, 0.07, "#e18987");
          for (const dx of [-0.16, 0.16]) for (const dz of [-0.048, 0.048]) round(dx, 0, dz, 0.062, 0.127, "#f1ad9c");
          break;
        case "mug":
          round(-0.038, 0, 0, 0.105, 0.23, "#c08196");
          cube(0.083, 0.062, 0, 0.086, 0.13, 0.05, "#c08196");
          round(-0.038, 0.23, 0, 0.08, 0.005, "#6b4335");
          break;
        case "basket":
          round(0, 0, 0, 0.27, 0.35, "#ba9166", 0.37);
          round(0, 0.31, 0, 0.37, 0.07, "#e1b784");
          round(-0.15, 0.37, 0.01, 0.12, 0.16, "#d5828b");
          round(0.12, 0.37, 0.03, 0.12, 0.12, "#8dad72");
          break;
        case "neonBowl":
          round(0, 0, 0, 0.19, 0.04, "#e88ca8", 0.22);
          round(0, 0.04, 0, 0.22, 0.044, "#f4b972", 0.24);
          round(0, 0.083, 0, 0.24, 0.044, "#94c5a0", 0.265);
          round(0, 0.128, 0, 0.219, 0.004, "#a5dfe5");
          break;
        case "cupcakeStand":
          round(0, 0, 0, 0.19, 0.045, "#d9bb8a");
          round(0, 0.044, 0, 0.065, 0.15, "#d9bb8a");
          round(0, 0.19, 0, 0.255, 0.04, "#f6ead0");
          for (const [dx, dz, color] of [[-0.116, 0.042, "#f2a0ad"], [0.096, 0.064, "#bea4cf"], [0.015, -0.105, "#f1cf9c"]]) {
            round(dx, 0.23, dz, 0.068, 0.095, "#cd9a72", 0.088);
            round(dx, 0.325, dz, 0.087, 0.075, color, 0.034);
          }
          break;
        case "fern":
          round(0, 0, 0, 0.21, 0.37, "#c28d60", 0.28);
          round(0, 0.36, 0, 0.28, 0.07, "#dfb17d");
          for (const [dx, dz, h] of [[0, 0, 0.68], [-0.23, 0.14, 0.57], [0.22, -0.15, 0.46], [-0.16, -0.16, 0.59], [0.13, 0.18, 0.50]]) {
            cube(dx * 0.66, 0.42, dz * 0.66, 0.045, h, 0.045, "#6b8856");
            cube(dx, 0.37 + h, dz, 0.25, 0.14, 0.16, "#79a171");
            cube(dx * 1.21, 0.30 + h, dz * 1.21, 0.23, 0.12, 0.13, "#94b877");
          }
          break;
        case "loungeChair":
          for (const dx of [-0.41, 0.41]) for (const dz of [-0.36, 0.36]) cube(dx, 0, dz, 0.13, 0.14, 0.13, edge);
          cube(0, 0.14, 0, 1.13, 0.24, 0.99, "#ac768b");
          cube(0, 0.38, 0.07, 0.85, 0.12, 0.72, "#d099ae");
          cube(0, 0.38, -0.41, 1.08, 0.63, 0.20, "#c88da4");
          for (const dx of [-0.48, 0.48]) cube(dx, 0.38, 0, 0.17, 0.25, 0.96, "#ddadbc");
          break;
        case "jukebox":
          cube(0, 0, 0, 0.82, 0.09, 0.51, "#5d474d");
          cube(0, 0.09, 0, 0.76, 1.16, 0.47, "#87647e");
          cube(0, 1.25, 0, 0.65, 0.12, 0.42, "#a97998");
          cube(0, 0.32, 0.239, 0.54, 0.46, 0.025, "#4d405c");
          cube(0, 0.87, 0.241, 0.55, 0.31, 0.025, "#f8c98f");
          for (const dx of [-0.31, 0.31]) cube(dx, 0.24, 0.255, 0.05, 0.93, 0.03, "#e5a3b0");
          break;
        case "clock":
          cube(0, 0, 0, 0.41, 0.075, 0.29, edge);
          cube(0, 0.075, 0, 0.35, 0.32, 0.17, top);
          cube(0, 0.11, 0.09, 0.23, 0.23, 0.02, plaster);
          cube(0, 0.22, 0.105, 0.019, 0.078, 0.025, edge);
          cube(0.023, 0.21, 0.105, 0.065, 0.018, 0.025, edge);
          break;
      }
    }

    function texture(key, source) {
      if (textures.has(key)) return textures.get(key);
      const entry = { object: gl.createTexture(), ready: false };
      textures.set(key, entry);
      function upload(image) {
        gl.bindTexture(gl.TEXTURE_2D, entry.object);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        entry.ready = true;
      }
      if (typeof source === "string") {
        const image = new Image();
        image.onload = () => upload(image);
        image.src = source;
      } else {
        upload(source());
      }
      return entry;
    }

    function textImage(label, foreground, background, emoji) {
      const image = document.createElement("canvas");
      image.width = emoji ? 128 : 640;
      image.height = 128;
      const ctx = image.getContext("2d");
      if (background) {
        ctx.fillStyle = background;
        ctx.fillRect(0, 0, image.width, image.height);
      }
      ctx.fillStyle = foreground;
      ctx.font = emoji ? "100px sans-serif" : "bold 70px Georgia, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, image.width / 2, 67, image.width - 24);
      return image;
    }

    function sign(label, x, y, z, width, height, colour = "#503830", background = "#fff1d9", reverse = false, side = false) {
      const entry = texture(`sign:${label}:${colour}:${background}`, () => textImage(label, colour, background, false));
      sprites.push({ entry, x, y, z, width, height, fixed: true, reverse, side });
    }

    function item(icon, x, y, z, size) {
      const entry = texture(icon, () => textImage(icon, "#49382e", null, true));
      sprites.push({ entry, x, y, z, width: size, height: size, fixed: false });
    }

    function fence(x, z, w, d, boundary = false) {
      const alongX = w > d;
      const length = alongX ? w : d;
      const spacing = Math.ceil(length / 1.55);
      const height = boundary ? 1.26 : 1.15;
      for (const y of [0.32, 0.78]) {
        box(x, y, z, w, 0.13, d, "#d3ac78");
      }
      for (let i = 0; i <= spacing; i++) {
        const offset = (i / spacing - 0.5) * length;
        box(x + (alongX ? offset : 0), 0, z + (alongX ? 0 : offset), 0.16, height, 0.16, "#9d7651");
        box(x + (alongX ? offset : 0), height, z + (alongX ? 0 : offset), 0.19, 0.06, 0.19, "#d4b383");
      }
    }

    function buildGarden() {
      const grass = ["#9bbb7e", "#a2c183", "#a8c485"];
      const path = ["#eee2c1", "#e3d5ae", "#e8dbb9"];
      box(0, -0.22, 23.2, 70, 0.16, 48, "#9ab784");
      for (let row = 0; row < 10; row++) {
        for (let col = 0; col < 12; col++) {
          box(-10.57 + col * 1.92, -0.065, 9.95 + row * 1.90, 1.925, 0.055, 1.905, grass[(row * 7 + col * 11 + row * col) % 3]);
        }
      }
      gardenPath.forEach(({ x, z, w, d }, i) => box(x, -0.008, z, w, 0.025, d, path[i % 3]));
      box(pen.x, -0.013, pen.z, pen.w - 0.12, 0.021, pen.d - 0.12, "#a7c889");
      box(penMat.x, 0.01, penMat.z, penMat.w, penMat.top - 0.01, penMat.d, "#bbd698");

      for (const line of fenceLine) fence(line.x, line.z, line.w, line.d);
      fence(0, garden.end, garden.halfWidth * 2, 0.13, true);
      for (const x of [-garden.halfWidth, garden.halfWidth]) fence(x, 18.53, 0.13, 18.94, true);
      box(gate.x, 1.61, gate.z, gate.width + 0.23, 0.45, 0.12, "#9d7651");
      sign("DOG PLAY PEN", gate.x, 1.85, gate.z - 0.08, 2.25, 0.39, "#49392d", "#fff0b8", true);
      const gatePost = gate.width / 2 + 0.04;
      for (const side of [-1, 1]) box(gate.x + side * gatePost, 0, gate.z, 0.15, 2.08, 0.15, "#a57f55");

      function tree(x, z, scale, variant) {
        cylinder(x, 0, z, 0.29 * scale, 2.7 * scale, "#8c6548", 0.17 * scale);
        cylinder(x, 1.65 * scale, z, 0.89 * scale, 1.72 * scale, variant, 0.40 * scale);
        cylinder(x - 0.48 * scale, 1.85 * scale, z + 0.25 * scale, 0.65 * scale, 1.1 * scale, variant, 0.28 * scale);
        cylinder(x + 0.55 * scale, 2.00 * scale, z - 0.3 * scale, 0.65 * scale, 1.1 * scale, "#80a967", 0.31 * scale);
      }
      tree(-8.7, 22.6, 1.22, "#739d66");
      tree(-10.2, 26.2, 1.0, "#86a973");
      tree(10.45, 25.6, 1.16, "#739c69");
      for (let n = 0; n < 11; n++) {
        tree(-17 + n * 3.8, 31 + n % 3 * 2.15, 1 + (n % 4) * 0.22, n % 2 ? "#80a975" : "#719965");
      }

      const bedX = -6.6, bedZ = 16.9;
      box(bedX, 0, bedZ, 5.2, 0.24, 3.2, "#b98160");
      box(bedX, 0.24, bedZ, 4.91, 0.075, 2.91, "#795d46");
      const flowers = ["#eab182", "#f4d06f", "#db98ba", "#eeeac5"];
      for (let n = 0; n < 20; n++) {
        const x = bedX - 2.05 + (n % 7) * 0.66;
        const z = bedZ - 0.95 + Math.floor(n / 7) * 0.96 + (n % 2) * 0.12;
        const height = 0.27 + n % 3 * 0.13;
        box(x, 0.30, z, 0.038, height, 0.038, "#6b965c");
        cylinder(x, 0.30 + height, z, 0.09, 0.11, flowers[n % flowers.length], 0.14);
      }
      const benchX = -8.9, benchZ = 12.8;
      box(benchX, 0.46, benchZ, 0.67, 0.10, 2.35, "#d7b583");
      box(benchX - 0.32, 0.56, benchZ, 0.1, 0.51, 2.35, "#b29167");
      for (const z of [benchZ - 0.88, benchZ + 0.88]) box(benchX, 0, z, 0.61, 0.47, 0.11, "#8e7354");

      // The tunnel remains open at each end.
      const tunnel = gardenFurniture[3];
      for (let n = 0; n <= 8; n++) {
        const angle = n * Math.PI / 8;
        box(tunnel.x, 0.10 + Math.sin(angle) * 0.68, tunnel.z + Math.cos(angle) * 0.61,
          2.24, 0.15, 0.19, n % 2 ? "#7fb7ba" : "#65a7ac");
      }
      const jump = gardenFurniture[4];
      for (const z of [jump.z - 0.82, jump.z + 0.82]) {
        box(jump.x, 0, z, 0.20, 0.72, 0.20, "#aa7e55");
        box(jump.x, 0.67, z, 0.26, 0.07, 0.26, "#e5b277");
      }
      box(jump.x, 0.37, jump.z, 0.13, 0.12, 1.73, "#f3e1a3");
    }

    function drawMovingObjects() {
      const staticGeometry = vertices;
      vertices = [];
      const [, doorTrim] = walls[preferences.theme] || walls.rose;
      for (const portal of portals) {
        const start = vertices.length;
        const width = portal.width;
        const edge = portal === gate ? "#96764d" : "#815943";
        const panel = portal === bathroomDoor ? "#78a498" : portal === door ? doorTrim : "#d4ae76";
        box(0.10, 0, 0, 0.17, portal.height, 0.14, edge);
        box(width - 0.13, 0, 0, 0.17, portal.height, 0.14, edge);
        for (const y of [0.06, portal.height * 0.44, portal.height - 0.15]) {
          box(width / 2, y, 0, width - 0.20, 0.13, 0.14, panel);
        }
        if (portal === door) {
          box(width / 2, 0.15, 0, width - 0.24, portal.height * 0.43, 0.10, panel);
          box(width / 2, portal.height * 0.47, 0, 0.11, portal.height * 0.47, 0.11, panel);
          box(width - 0.38, 0.99, 0, 0.13, 0.12, 0.28, "#e5bd68");
        } else if (portal === bathroomDoor) {
          box(width / 2, 0.10, 0, width - 0.21, portal.height - 0.21, 0.11, panel);
          box(width / 2, 0.26, -0.07, width - 0.53, portal.height - 0.55, 0.025, "#89b3a6");
          box(width - 0.38, 1.03, 0, 0.18, 0.08, 0.27, "#e5bd68");
        } else {
          for (let i = 1; i < 7; i++) box(i * width / 7, 0.11, 0, 0.085, portal.height - 0.15, 0.085, panel);
        }
        const angle = portal.angle - (portal.side ? Math.PI / 2 : 0);
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const hingeX = portal.x - (portal.side ? 0 : width / 2);
        const hingeZ = portal.z + (portal.side ? width / 2 : 0);
        for (let i = start; i < vertices.length; i += 8) {
          const x = vertices[i];
          const z = vertices[i + 2];
          vertices[i] = hingeX + x * cos - z * sin;
          vertices[i + 2] = hingeZ + x * sin + z * cos;
        }
      }

      const t = fetchRound.active ? fetchRound.elapsed : 0;
      const out = Math.min(t / 1.05, 1);
      const back = clamp((t - 2.2) / 2.1, 0, 1);
      const ballTravel = out * (1 - back);
      const chase = clamp((t - 0.24) / 1.78, 0, 1) * (1 - back);
      const endX = 1.48 * fetchRound.direction;
      const ballY = 0.07 + Math.sin(out * Math.PI) * 1.25 + Math.sin(back * Math.PI) * 0.38;
      cylinder(fetch.x + endX * ballTravel, ballY - 0.067, fetch.z + 3.35 * ballTravel, 0.135, 0.22, "#efae52", 0.09);
      bind(outdoorMotionBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.TRIANGLES, 0, vertices.length / 8);
      vertices = staticGeometry;
      return { entry: texture("shiba_inu", "dog_shiba_inu.png"), x: fetch.x + 1.04 * (1 - chase) + endX * chase,
        y: 0.56 + (fetchRound.active ? Math.abs(Math.sin(t * 14)) * 0.10 : 0),
        z: fetch.z + 0.7 + 2.55 * chase, width: 1.14, height: 1.12 };
    }

    function buildBathroom(wall, trim, ceiling) {
      const { end, north, south } = bathroom;
      const width = end - halfWidth;
      const depth = south - north;
      const x = halfWidth + width / 2;
      const z = (north + south) / 2;
      const { z: doorZ, width: opening, height } = bathroomDoor;
      const minDoorZ = doorZ - opening / 2;
      const maxDoorZ = doorZ + opening / 2;

      for (const [from, to] of [[-halfDepth, minDoorZ], [maxDoorZ, halfDepth]]) {
        const middle = (from + to) / 2;
        box(halfWidth, 0, middle, 0.08, 3.6, to - from, wall);
        box(halfWidth - 0.07, 0, middle, 0.10, 0.22, to - from, trim);
      }
      box(halfWidth, height, doorZ, 0.08, 3.6 - height, opening, wall);
      for (const side of [-1, 1]) {
        box(halfWidth, 0, doorZ + side * (opening / 2 + 0.06), 0.25, height + 0.16, 0.13, "#815943");
      }
      box(halfWidth, height, doorZ, 0.26, 0.16, opening + 0.25, "#815943");
      box(halfWidth, -0.04, doorZ, 0.24, 0.045, opening, "#c9ad81");
      sign("BATHROOM", halfWidth - 0.10, 2.97, doorZ, 2.24, 0.39, "#fff4df", trim, false, true);

      for (const wallZ of [north, south]) {
        box(x, 0, wallZ, width, 3.6, 0.12, "#efe5d4");
        box(x, 0, wallZ + (wallZ === north ? 0.09 : -0.09), width, 1.09, 0.06, "#b9d3cc");
      }
      box(end, 0, z, 0.12, 3.6, depth, "#efe5d4");
      box(end - 0.09, 0, z, 0.06, 1.09, depth, "#b9d3cc");
      box(x, 3.57, z, width, 0.12, depth, ceiling);
      box(x, -0.12, z, width, 0.09, depth, "#c4d8d1");
      for (let row = 0; row < 8; row++) for (let col = 0; col < 9; col++) {
        const tileX = halfWidth + (col + 0.5) * width / 9;
        const tileZ = north + (row + 0.5) * depth / 8;
        box(tileX, -0.052, tileZ, width / 9 - 0.012, 0.052, depth / 8 - 0.012, (row + col) % 2 ? "#e8eee9" : "#cbddd5");
      }

      box(vanity.x, 0, vanity.z, vanity.w, 0.90, vanity.d, "#85a69a");
      box(vanity.x, 0.9, vanity.z, vanity.w + 0.05, 0.10, vanity.d + 0.05, "#f6f0e6");
      cylinder(vanity.x, 1, vanity.z, 0.27, 0.16, "#e8ece8", 0.32);
      cylinder(vanity.x, 1.158, vanity.z, 0.22, 0.004, "#a9c9ca");
      box(vanity.x, 1.01, vanity.z - 0.34, 0.065, 0.36, 0.065, "#829195");
      box(vanity.x, 1.32, vanity.z - 0.25, 0.065, 0.06, 0.24, "#829195");
      box(vanity.x, 1.43, north + 0.10, 1.58, 1.18, 0.12, "#789c94");
      box(vanity.x, 1.50, north + 0.18, 1.44, 1.04, 0.035, "#c2dadd");
      box(vanity.x + 0.25, 1.57, north + 0.204, 0.14, 0.84, 0.007, "#d9ebeb");
      cylinder(vanity.x + 0.55, 1.0, vanity.z + 0.08, 0.09, 0.23, "#ddaa87");
      box(vanity.x + 0.55, 1.23, vanity.z + 0.08, 0.13, 0.05, 0.07, "#fff4e2");

      cylinder(toilet.x - 0.29, 0, toilet.z, 0.24, 0.40, "#e8e8de", 0.34);
      cylinder(toilet.x - 0.29, 0.39, toilet.z, 0.35, 0.14, "#f7f2e8");
      cylinder(toilet.x - 0.29, 0.528, toilet.z, 0.25, 0.004, "#bdd5d9");
      box(toilet.x + 0.37, 0.43, toilet.z, 0.39, 0.56, 0.72, "#f2eee6");
      box(toilet.x + 0.37, 0.97, toilet.z, 0.42, 0.045, 0.76, "#fbf5e9");
      box(toilet.x + 0.35, 1.013, toilet.z, 0.09, 0.025, 0.12, "#8c9c9a");
      box(toilet.x - 0.43, 0.67, south - 0.16, 0.24, 0.11, 0.18, "#f9f5ed");
      box(bathMat.x, 0, bathMat.z, bathMat.w, bathMat.top, bathMat.d, "#8ba9a1");
      box(13.15, 3.40, 5.53, 1.38, 0.15, 0.48, "#fff3cd");
    }

    function build() {
      vertices = [];
      sprites = [];
      const [wall, trim, ceiling] = walls[preferences.theme] || walls.rose;
      const [base, top, edge] = finishes[decor.benches];
      const plaster = "#fff4de";

      box(0, 3.57, 0, 20, 0.12, 18, ceiling);
      box(0, 0, -halfDepth, 20, 3.6, 0.08, wall);
      box(0, 0, -halfDepth * 0.99, 19.9, 0.22, 0.10, trim);
      box(0, 3.34, -halfDepth * 0.99, 19.9, 0.10, 0.10, trim);
      const facadeWidth = halfWidth - door.width / 2;
      for (const side of [-1, 1]) {
        const x = side * (halfWidth + door.width / 2) / 2;
        box(x, 0, halfDepth, facadeWidth, 3.6, 0.12, wall);
        box(x, 0, halfDepth - 0.09, facadeWidth, 0.22, 0.10, trim);
        box(x, 0, halfDepth + 0.09, facadeWidth, 0.28, 0.10, trim);
      }
      box(door.x, door.height, halfDepth, door.width, 3.6 - door.height, 0.12, wall);
      for (const side of [-1, 1]) box(side * (door.width / 2 + 0.07), 0, halfDepth, 0.18, door.height + 0.16, 0.23, edge);
      box(door.x, door.height, halfDepth, door.width + 0.32, 0.15, 0.24, edge);
      box(door.x, -0.04, halfDepth, door.width, 0.045, 0.29, top);
      buildGarden();
      box(-halfWidth, 0, 0, 0.08, 3.6, 18, wall);
      box(-halfWidth * 0.99, 0, 0, 0.10, 0.22, 17.9, trim);
      box(-halfWidth * 0.99, 3.34, 0, 0.10, 0.10, 17.9, trim);
      buildBathroom(wall, trim, ceiling);
      const floor = ["#cb9c75", "#d9ab80", "#e3b68a", "#d4a57c"];
      const tiles = ["#d8ded5", "#edf0e6"];
      box(0, -0.13, 0, 20, 0.1, 18, edge);
      for (let row = 0; row < 30; row++) {
        const z = -8.7 + 0.6 * row;
        for (let col = 0; col < 6; col++) {
          const x = -halfWidth + (col + 0.5) * 20 / 6;
          if (col < 2 && z < 0.62) {
            for (let tile = 0; tile < 5; tile++) {
              box(x + (tile - 2) * 2 / 3, -0.035, z, 0.659, 0.035, 0.591, tiles[(row + tile + col) % 2]);
            }
          } else {
            box(x, -0.035, z, 3.325, 0.035, 0.591, floor[(row * 3 + col + row % 3) % 4]);
          }
        }
      }

      for (const { x, z, w, d, top: cap } of partitions) {
        box(x, 0, z, w, cap - 0.07, d, trim);
        box(x, cap - 0.07, z, w + 0.04, 0.07, d + 0.04, top);
      }
      for (const { x, z, w, d } of booths) {
        box(x, 0, z, w, 0.44, d, base);
        box(x, 0.44, z, w, 0.10, d, trim);
        box(x + Math.sign(x) * 0.36, 0.54, z, 0.2, 0.61, d, trim);
      }
      sign("KITCHEN", -7.15, 2.86, -8.80, 2.65, 0.42, "#fff4df", trim);
      sign("GARDEN & PLAY PEN", 0, 2.96, halfDepth - 0.16, 3.35, 0.40, "#fff4df", trim, true);
      sign(preferences.name, 0, 2.96, halfDepth + 0.16, 3.35, 0.40, "#fff4df", trim);
      sign("ORDER & COLLECT", 1.0, 2.54, -8.69, 3.14, 0.38, "#fff4df", trim);
      for (const x of [-6.6, 0.9, 6.7]) for (const z of [-4.6, 4.72]) {
        box(x, 3.04, z, 0.07, 0.55, 0.07, edge);
        box(x, 2.95, z, 0.50, 0.12, 0.50, trim);
        box(x, 2.91, z, 0.41, 0.05, 0.41, "#ffeab4");
      }

      function windowAt(x, z) {
        box(x, 1.23, z, 2.32, 1.58, 0.13, plaster);
        box(x, 1.34, z + 0.086, 2.1, 1.34, 0.035, "#afdce2");
        box(x, 1.34, z + 0.112, 2.1, 0.36, 0.024, "#90b898");
        box(x + 0.56, 2.26, z + 0.112, 0.30, 0.29, 0.025, "#ffe39a");
        box(x, 1.30, z + 0.153, 0.085, 1.43, 0.04, plaster);
        box(x, 1.97, z + 0.153, 2.11, 0.07, 0.04, plaster);
        box(x, 1.20, z + 0.14, 2.42, 0.12, 0.4, top);
      }
      for (const x of [-4.9, 5.0, 8.1]) windowAt(x, -8.88);
      box(1, 2.84, -8.82, 3.35, 0.56, 0.24, edge);
      sign(preferences.name, 1, 3.13, -8.683, 3.15, 0.40);


      if (decor.rug !== "none") for (const rug of rugs) {
        box(rug.x, 0, rug.z, rug.w, 0.028, rug.d, trim);
        for (let row = 0; row < 6; row++) {
          const z = rug.z + (row - 2.5) * rug.d / 6;
          if (decor.rug === "stripe") {
            box(rug.x, 0.027, z, rug.w - 0.18, 0.002, 0.19, plaster);
          } else {
            for (let col = 0; col < 5; col++) {
              if ((row + col) % 2 === 0) box(rug.x + (col - 2) * rug.w / 5, 0.027, z, rug.w / 5 - .035, .002, rug.d / 6 - .04, plaster);
            }
          }
        }
      }

      for (const { x, z, w, d } of [...stations, ...worktops]) {
        box(x, 0, z, w - 0.16, 0.93, d - 0.14, base);
        box(x, 0.92, z, w + 0.04, 0.12, d + 0.04, top);
      }
      function fittedBox(station, originX, originZ) {
        return (x, y, z, ...shape) => box(x + station.x - originX, y, z + station.z - originZ, ...shape);
      }
      const prepBox = fittedBox(prep, -3.38, -1.45);
      const counterBox = fittedBox(counter, 0, -4.45);
      const cabinetBox = fittedBox(cabinet, 3.78, -1.44);
      prepBox(-2.65, 0.15, -1.45, 0.07, 0.62, 3.69, edge);
      for (const z of [-2.69, -1.45, -0.21]) {
        prepBox(-2.59, 0.21, z, 0.11, 0.49, 1.10, base);
        prepBox(-2.51, 0.56, z, 0.06, 0.07, 0.33, "#e8ceac");
      }
      prepBox(-3.38, 1.04, -2.65, 0.92, 0.045, 0.65, "#aebbb8");
      prepBox(-3.69, 1.08, -2.8, 0.07, 0.31, 0.07, "#758986");
      prepBox(-3.58, 1.35, -2.80, 0.25, 0.06, 0.07, "#758986");
      prepBox(-3.39, 1.04, -0.72, 0.88, 0.05, 0.65, "#ffdea3");
      item("🥕", prep.x + 0.10, 1.25, prep.z + 0.73, 0.46);
      item("🍎", prep.x - 0.20, 1.24, prep.z + 0.06, 0.39);
      item("🥣", prep.x + 0.06, 1.27, prep.z + 1.64, 0.49);
      prepBox(-4.85, 1.95, -2.25, 0.72, 0.08, 3.0, base);
      for (let i = 0; i < 5; i++) {
        const z = -3.3 + i * 0.55;
        prepBox(-4.82, 2.05, z, 0.27, 0.32, 0.28, ["#e7b05e", "#efc1a4", "#d5d8b0", "#e9dbb0", "#bcbbdb"][i]);
        prepBox(-4.82, 2.36, z, 0.29, 0.065, 0.30, edge);
      }

      counterBox(0, 0.36, -3.93, 2.68, 0.36, 0.06, trim);
      sign("ORDER HERE", counter.x, 0.54, counter.z + 0.561, 1.7, 0.27, "#fff4df", trim);
      const dog = currentOrder().dog;
      const portrait = texture(dog, `dog_${dog}.png`);
      sprites.push({ entry: portrait, x: counter.x, y: 1.44, z: counter.z - 0.52, width: 1.11, height: 1.13, fixed: false });
      item("🔔", counter.x + 1.18, 1.23, counter.z + 0.14, 0.33);

      for (const x of [3.1, 4.46]) for (const z of [-2.89, 0.01]) {
        cabinetBox(x, 1.04, z, 0.065, 0.82, 0.065, edge);
      }
      cabinetBox(3.78, 1.81, -1.44, 1.40, 0.095, 2.97, edge);
      cabinetBox(4.46, 1.04, -1.44, 0.065, 0.77, 2.93, "#bbd6ce");
      cabinetBox(3.78, 1.40, -1.44, 1.34, 0.057, 2.93, "#d3e6db");
      for (let i = 0; i < 6; i++) {
        const z = -2.45 + (i % 3) * 0.96;
        const y = i < 3 ? 1.06 : 1.465;
        cabinetBox(3.66, y, z, 0.83, 0.043, 0.62, plaster);
      }
      const stocked = Object.entries(day.stock).filter(([, count]) => count > 0).slice(0, 6);
      stocked.forEach(([id, count], i) => {
        const z = -2.45 + (i % 3) * 0.96;
        const y = i < 3 ? 1.29 : 1.68;
        const icon = recipes[id].icon;
        item(icon, cabinet.x - 0.23, y, z + cabinet.z + 1.44, 0.47);
        if (count > 1) item(icon, cabinet.x - 0.01, y, z + cabinet.z + 1.62, 0.35);
      });

      for (const { x, z, w, d } of tables) {
        box(x, 0.82, z, w, 0.12, d, top);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
          box(x + sx * (w / 2 - 0.26), 0, z + sz * (d / 2 - 0.25), 0.13, 0.83, 0.13, base);
        }
        item("☕", x + 0.3, 1.13, z, 0.42);
        box(x - 0.27, 0.95, z, 0.44, 0.035, 0.36, plaster);
      }

      if (decor.decorations === "plants") {
        item("🪴", -9.05, 0.60, 7.45, 1.2);
        item("🪴", 8.88, 0.79, -5.32, 1.6);
        item("🪴", -8.67, 0.68, -6.45, 1.34);
      } else if (decor.decorations === "lights") {
        for (let i = 0; i < 13; i++) {
          const x = -8.9 + i * 1.48;
          const y = 2.97 - 0.20 * Math.sin(i / 12 * Math.PI);
          box(x, y, -8.64, 0.055, 0.19, 0.07, edge);
          box(x, y - 0.08, -8.64, 0.14, 0.13, 0.13, i % 2 ? "#ffd387" : "#fff1b1");
        }
      } else {
        for (const [x, icon] of [[-1.78, "🐾"], [3.78, "🦴"]]) {
          box(x, 2.15, -8.86, 0.82, 0.82, 0.12, edge);
          box(x, 2.21, -8.78, 0.70, 0.70, 0.055, plaster);
          sprites.push({ entry: texture(icon, () => textImage(icon, edge, null, true)), x, y: 2.55,
            z: -8.737, width: 0.56, height: 0.56, fixed: true });
        }
      }

      decor.items.forEach((object, index) => {
        if (index !== movingIndex) buildProp(object, [base, top, edge], trim, plaster);
      });

      gl.bindBuffer(gl.ARRAY_BUFFER, sceneBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
    }

    function draw(camera) {
      const scale = Math.min(devicePixelRatio || 1, 1.5);
      const width = Math.max(1, Math.round(surface.clientWidth * scale));
      const height = Math.max(1, Math.round(surface.clientHeight * scale));
      if (surface.width !== width || surface.height !== height) {
        surface.width = width;
        surface.height = height;
        gl.viewport(0, 0, width, height);
      }
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const { x, z, yaw, pitch } = camera;
      gl.uniform3f(uniforms.eye, x, eyeHeight, z);
      gl.uniform4f(uniforms.rotation, Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch));
      gl.uniform1f(uniforms.aspect, width / height);
      gl.uniform1i(uniforms.textured, 0);
      bind(sceneBuffer);
      gl.drawArrays(gl.TRIANGLES, 0, vertices.length / 8);
      const playDog = drawMovingObjects();

      gl.uniform1i(uniforms.textured, 1);
      bind(spriteBuffer);
      for (const sprite of [...sprites, playDog]) {
        if (!sprite.entry.ready) continue;
        const half = sprite.width / 2;
        const dx = sprite.side ? 0 : half * (sprite.fixed ? (sprite.reverse ? -1 : 1) : Math.cos(yaw));
        const dz = sprite.side ? half : sprite.fixed ? 0 : half * Math.sin(yaw);
        const y1 = sprite.y - sprite.height / 2, y2 = sprite.y + sprite.height / 2;
        const data = [];
        quad(data, [[sprite.x - dx, y1, sprite.z - dz], [sprite.x + dx, y1, sprite.z + dz],
          [sprite.x + dx, y2, sprite.z + dz], [sprite.x - dx, y2, sprite.z - dz]], [1,1,1]);
        gl.bindTexture(gl.TEXTURE_2D, sprite.entry.object);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }
    }
    return { build, draw };
  }
})();
