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
  const propButtons = [...editor.querySelectorAll("[data-prop]")];
  const props = {
    plant: { name: "Plant", icon: "🪴", size: 1.05, bench: true },
    flowers: { name: "Flowers", icon: "💐", size: 0.54, bench: true },
    lamp: { name: "Lamp", icon: "🏮", size: 0.84, bench: true },
    stool: { name: "Stool", icon: "🪑", size: 0.87, bench: false },
    jar: { name: "Treat jar", icon: "🫙", size: 0.47, bench: true },
    bed: { name: "Dog bed", icon: "🧺", size: 0.74, bench: false },
  };
  const itemLimit = 16;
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
    if (saved?.walls) saveDecor();
  } catch {
    // The room works with its default décor if browser storage is unavailable.
  }

  const stations = [
    { title: "Prep bench", action: "Cook food", id: "cafe-kitchen", x: -3.38, z: -1.45, w: 1.55, d: 3.95 },
    { title: "Display cabinet", action: "Open cabinet", id: "cafe-cabinet", x: 3.78, z: -1.44, w: 1.45, d: 3.05 },
    { title: "Service counter", action: "Check order", id: "cafe-orders", x: 0, z: -4.45, w: 3.5, d: 1 },
  ];
  const tables = [
    { x: -4.45, z: 3.3, w: 2.2, d: 1.8 },
    { x: 4.5, z: 3.1, w: 2.05, d: 1.7 },
  ];
  const obstacles = [...stations, ...tables];
  const stationHomes = new Map(stations.map(({ id }) => {
    const marker = document.createComment("Station home");
    get(id).before(marker);
    return [id, marker];
  }));
  const player = { x: 0, z: 3.55, yaw: -0.11, pitch: -0.06 };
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
  let audio;
  let bellTimer;
  const roomTouches = new Map();

  function distanceTo(item) {
    const dx = Math.max(0, Math.abs(item.x - player.x) - item.w / 2);
    const dz = Math.max(0, Math.abs(item.z - player.z) - item.d / 2);
    return Math.hypot(dx, dz);
  }

  function canMove(x, z) {
    return Math.abs(x) < 5.66 && Math.abs(z) < 5.66 && obstacles.every((item) =>
      Math.abs(x - item.x) > item.w / 2 + 0.23 || Math.abs(z - item.z) > item.d / 2 + 0.23
    );
  }

  function update(delta) {
    const held = [...roomTouches.values()];
    const down = (...names) => names.some((name) => keys.has(name) || held.includes(name));
    player.yaw += (Number(down("arrowright")) - Number(down("arrowleft"))) * delta * 1.65;
    player.pitch = clamp(player.pitch + (Number(down("pageup")) - Number(down("pagedown"))) * delta * 1.3, -0.72, 0.65);
    const front = Number(down("w", "arrowup")) - Number(down("s", "arrowdown"));
    const side = Number(down("d")) - Number(down("a"));
    const step = 3 * delta / (Math.hypot(front, side) || 1);
    const dx = step * (Math.sin(player.yaw) * front + Math.cos(player.yaw) * side);
    const dz = step * (-Math.cos(player.yaw) * front + Math.sin(player.yaw) * side);
    if (goes(dx, 0)) player.x += dx;
    if (goes(0, dz)) player.z += dz;

    const next = stations.find((item) => distanceTo(item) < 1.05);
    if (next !== nearby || !location.dataset.ready) {
      nearby = next;
      const stockCount = Object.values(day.stock).reduce((sum, count) => sum + count, 0);
      location.textContent = nearby?.id === "cafe-cabinet" ? `Display cabinet · ${stockCount} stocked`
        : nearby?.title || "Inside the café";
      location.dataset.ready = "true";
      useButton.hidden = !nearby;
      if (nearby) useButton.textContent = nearby.action;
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
  useButton.addEventListener("click", openStation);

  function updateRoomName() {
    get("room-title").textContent = `Inside ${preferences.name}`;
  }

  function saveDecor() {
    try { localStorage.setItem(roomKey, JSON.stringify(decor)); } catch { /* Keep this session's choices. */ }
  }

  function syncDecorUi() {
    form.elements.walls.value = preferences.theme;
    for (const field of ["benches", "rug", "decorations"]) form.elements[field].value = decor[field];
    document.body.dataset.benches = decor.benches;
    document.body.dataset.rug = decor.rug;
    get("service-accent").textContent = { plants: "🪴", lights: "💡", art: "🐾" }[decor.decorations];
    const miniature = decor.items.map(({ kind, x, y, z }) => {
      const piece = document.createElement("span");
      piece.textContent = props[kind].icon;
      piece.style.left = `${50 + x * 7.4}%`;
      piece.style.bottom = `${25 + (5.6 - z) * 4 + y * 28}px`;
      return piece;
    });
    get("service-props").replaceChildren(...miniature);
    get("room-undo").disabled = !decor.items.length;
  }

  function updateDecor() {
    saveDecor();
    syncDecorUi();
    renderer?.build();
  }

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

  function chooseProp(kind) {
    chosenProp = kind;
    room.toggleAttribute("data-placing", Boolean(kind));
    for (const button of propButtons) button.setAttribute("aria-pressed", button.dataset.prop === kind);
    get("room-place").disabled = !kind;
    decorStatus.textContent = kind
      ? `Place a ${props[kind].name.toLowerCase()} on a clear spot.`
      : "Drag an item onto the room, or select one and tap a spot.";
  }

  function findPlacement(kind, clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) return null;
    const side = ((clientX - rect.left) * 2 / rect.width - 1) * rect.width / rect.height / 1.54;
    const up = (1 - (clientY - rect.top) * 2 / rect.height) / 1.54;
    const forward = Math.cos(player.pitch) - up * Math.sin(player.pitch);
    const rayY = Math.sin(player.pitch) + up * Math.cos(player.pitch);
    if (rayY >= -0.005) return null;
    const rayX = side * Math.cos(player.yaw) + forward * Math.sin(player.yaw);
    const rayZ = side * Math.sin(player.yaw) - forward * Math.cos(player.yaw);
    function at(y) {
      const distance = (y - 1.58) / rayY;
      return { kind, x: player.x + rayX * distance, y, z: player.z + rayZ * distance };
    }
    const inside = (point, item, margin = 0) => Math.abs(point.x - item.x) < item.w / 2 + margin
      && Math.abs(point.z - item.z) < item.d / 2 + margin;
    let target = at(0);
    for (const obstacle of obstacles) {
      const tabletop = at(tables.includes(obstacle) ? 0.95 : 1.045);
      if (!inside(tabletop, obstacle)) continue;
      if (!props[kind].bench || obstacle.id === "cafe-cabinet" || !inside(tabletop, obstacle, -0.11)) return null;
      if (tabletop.y > target.y) target = tabletop;
    }
    if (Math.abs(target.x) > 5.51 || Math.abs(target.z) > 5.51
        || Math.hypot(target.x - player.x, target.z - player.z) < 0.46
        || (!target.y && obstacles.some((item) => inside(target, item, 0.19)))
        || decor.items.some((item) => Math.abs(item.y - target.y) < 0.12
          && Math.hypot(item.x - target.x, item.z - target.z) < (props[item.kind].size + props[kind].size) / 3)) return null;
    return target;
  }

  function placeProp(kind, x, y) {
    if (!renderer || decor.items.length >= itemLimit) {
      decorStatus.textContent = renderer ? "The room is full. Undo a placement to make space." : "Open the 3D room to place an item.";
      return;
    }
    const spot = findPlacement(kind, x, y);
    if (!spot) {
      decorStatus.textContent = "Try a clear spot on the floor or a bench.";
      return;
    }
    decor.items.push(spot);
    chooseProp(null);
    updateDecor();
    decorStatus.textContent = `${props[kind].name} placed.`;
  }

  get("room-place").addEventListener("click", () => {
    if (!chosenProp) return;
    const rect = canvas.getBoundingClientRect();
    placeProp(chosenProp, rect.left + rect.width / 2, rect.top + rect.height / 2);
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
    if (room.hidden || !renderer || stationDialog.open || dialog.open || event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.target.matches?.("select, input, textarea")) return;
    const key = event.key.toLowerCase();
    if (movement.includes(key)) {
      event.preventDefault();
      keys.add(key);
    } else if (key === "e" && nearby && !event.repeat) {
      openStation();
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
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, travel: 0 };
  });
  canvas.addEventListener("pointermove", (event) => {
    if (drag?.id !== event.pointerId) return;
    drag.travel += Math.hypot(event.clientX - drag.x, event.clientY - drag.y);
    if (chosenProp && drag.travel < 8) return;
    player.yaw += (event.clientX - drag.x) * 0.0055;
    player.pitch = clamp(player.pitch - (event.clientY - drag.y) * 0.005, -0.72, 0.65);
    drag.x = event.clientX;
    drag.y = event.clientY;
  });
  canvas.addEventListener("pointerup", (event) => {
    if (drag?.id === event.pointerId && chosenProp && drag.travel < 8) {
      placeProp(chosenProp, event.clientX, event.clientY);
    }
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
          gl_Position = vec4(1.54 * (p.x * rotation.x + p.z * rotation.y) / aspect, 1.54 * y,
            depth * 1.00334 - 0.10017, depth);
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
    const uniforms = Object.fromEntries(["eye", "rotation", "aspect", "textured"].map((name) => [name, gl.getUniformLocation(program, name)]));
    const attributes = ["position", "colour", "uv"].map((name) => gl.getAttribLocation(program, name));
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0.82, 0.74, 0.65, 1);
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

    function sign(label, x, y, z, width, height, colour = "#503830", background = "#fff1d9") {
      const entry = texture(`sign:${label}:${colour}:${background}`, () => textImage(label, colour, background, false));
      sprites.push({ entry, x, y, z, width, height, fixed: true });
    }

    function item(icon, x, y, z, size) {
      const entry = texture(icon, () => textImage(icon, "#49382e", null, true));
      sprites.push({ entry, x, y, z, width: size, height: size, fixed: false });
    }

    function build() {
      vertices = [];
      sprites = [];
      const [wall, trim, ceiling] = walls[preferences.theme] || walls.rose;
      const [base, top, edge] = finishes[decor.benches];
      const plaster = "#fff4de";

      box(0, 3.27, 0, 12, 0.12, 12, ceiling);
      box(0, 0, -6, 12, 3.3, 0.08, wall);
      box(0, 0, 6, 12, 3.3, 0.08, wall);
      box(-6, 0, 0, 0.08, 3.3, 12, wall);
      box(6, 0, 0, 0.08, 3.3, 12, wall);
      for (const z of [-5.93, 5.93]) {
        box(0, 0, z, 11.9, 0.22, 0.10, trim);
        box(0, 3.08, z, 11.9, 0.10, 0.10, trim);
      }
      for (const x of [-5.93, 5.93]) {
        box(x, 0, 0, 0.10, 0.22, 11.9, trim);
        box(x, 3.08, 0, 0.10, 0.10, 11.9, trim);
      }
      const floor = ["#cb9c75", "#d9ab80", "#e3b68a", "#d4a57c"];
      box(0, -0.13, 0, 12, 0.1, 12, edge);
      for (let row = 0; row < 20; row++) {
        for (let col = 0; col < 4; col++) {
          box(-4.5 + 3 * col, -0.045, -5.7 + 0.6 * row, 2.99, 0.035, 0.59, floor[(row * 3 + col + (row % 3)) % 4]);
        }
      }

      for (const x of [-4.2, 4.2]) {
        box(x, 1.23, -5.88, 2.32, 1.58, 0.13, plaster);
        box(x, 1.34, -5.794, 2.1, 1.34, 0.035, "#afdce2");
        box(x, 1.34, -5.766, 2.1, 0.36, 0.024, "#90b898");
        box(x + 0.56, 2.26, -5.766, 0.30, 0.29, 0.025, "#ffe39a");
        box(x, 1.30, -5.727, 0.085, 1.43, 0.04, plaster);
        box(x, 1.97, -5.727, 2.11, 0.07, 0.04, plaster);
        box(x, 1.20, -5.74, 2.42, 0.12, 0.4, top);
      }
      box(0, 2.28, -5.82, 3.35, 0.60, 0.24, edge);
      sign(preferences.name, 0, 2.58, -5.683, 3.15, 0.43);
      box(0, 0, 5.88, 1.9, 2.65, 0.16, edge);
      box(0, 0, 5.77, 1.66, 2.49, 0.12, trim);
      box(0, 1.43, 5.69, 1.28, 0.8, 0.05, "#afdce2");
      box(0.57, 1.02, 5.64, 0.10, 0.10, 0.07, "#e4b461");

      if (decor.rug !== "none") {
        box(0, 0, 1.92, 2.8, 0.018, 3.35, trim);
        for (let row = 0; row < 6; row++) {
          if (decor.rug === "stripe") {
            box(0, 0.02, 0.58 + row * 0.53, 2.61, 0.008, 0.19, plaster);
          } else {
            for (let col = 0; col < 5; col++) {
              if ((row + col) % 2 === 0) box(-1.08 + col * 0.54, 0.02, 0.58 + row * 0.53, 0.50, 0.008, 0.49, plaster);
            }
          }
        }
      }

      for (const { x, z, w, d } of stations) {
        box(x, 0, z, w - 0.16, 0.91, d - 0.14, base);
        box(x, 0.92, z, w + 0.04, 0.12, d + 0.04, top);
      }
      box(-2.65, 0.15, -1.45, 0.07, 0.62, 3.69, edge);
      for (const z of [-2.69, -1.45, -0.21]) {
        box(-2.59, 0.21, z, 0.11, 0.49, 1.10, base);
        box(-2.51, 0.56, z, 0.06, 0.07, 0.33, "#e8ceac");
      }
      box(-3.38, 1.04, -2.65, 0.92, 0.045, 0.65, "#aebbb8");
      box(-3.69, 1.08, -2.8, 0.07, 0.31, 0.07, "#758986");
      box(-3.58, 1.35, -2.80, 0.25, 0.06, 0.07, "#758986");
      box(-3.39, 1.04, -0.72, 0.88, 0.05, 0.65, "#ffdea3");
      item("🥕", -3.28, 1.25, -0.72, 0.46);
      item("🍎", -3.58, 1.24, -1.39, 0.39);
      item("🥣", -3.32, 1.27, 0.19, 0.49);
      box(-4.85, 1.95, -2.25, 0.72, 0.08, 3.0, base);
      for (let i = 0; i < 5; i++) {
        const z = -3.3 + i * 0.55;
        box(-4.82, 2.05, z, 0.27, 0.32, 0.28, ["#e7b05e", "#efc1a4", "#d5d8b0", "#e9dbb0", "#bcbbdb"][i]);
        box(-4.82, 2.36, z, 0.29, 0.065, 0.30, edge);
      }

      box(0, 0.36, -3.93, 2.68, 0.36, 0.06, trim);
      sign("ORDER HERE", 0, 0.54, -3.889, 1.7, 0.27, "#fff4df", trim);
      const dog = currentOrder().dog;
      const portrait = texture(dog, `dog_${dog}.png`);
      sprites.push({ entry: portrait, x: 0, y: 1.44, z: -4.97, width: 1.11, height: 1.13, fixed: false });
      item("🔔", 1.18, 1.23, -4.31, 0.33);

      for (const x of [3.1, 4.46]) for (const z of [-2.89, 0.01]) {
        box(x, 1.04, z, 0.065, 0.82, 0.065, edge);
      }
      box(3.78, 1.81, -1.44, 1.40, 0.095, 2.97, edge);
      box(4.46, 1.04, -1.44, 0.065, 0.77, 2.93, "#bbd6ce");
      box(3.78, 1.40, -1.44, 1.34, 0.057, 2.93, "#d3e6db");
      for (let i = 0; i < 6; i++) {
        const z = -2.45 + (i % 3) * 0.96;
        const y = i < 3 ? 1.06 : 1.465;
        box(3.66, y, z, 0.83, 0.043, 0.62, plaster);
      }
      const stocked = Object.entries(day.stock).filter(([, count]) => count > 0).slice(0, 6);
      stocked.forEach(([id, count], i) => {
        const z = -2.45 + (i % 3) * 0.96;
        const y = i < 3 ? 1.29 : 1.68;
        const icon = recipes[id].icon;
        item(icon, 3.55, y, z, 0.47);
        if (count > 1) item(icon, 3.77, y, z + 0.18, 0.35);
      });

      for (const { x, z, w, d } of tables) {
        box(x, 0.82, z, w - 0.12, 0.12, d - 0.12, top);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
          box(x + sx * (w / 2 - 0.26), 0, z + sz * (d / 2 - 0.25), 0.13, 0.83, 0.13, base);
        }
        item("☕", x + 0.3, 1.13, z, 0.42);
        box(x - 0.27, 0.95, z, 0.44, 0.035, 0.36, plaster);
      }

      if (decor.decorations === "plants") {
        item("🪴", -4.98, 1.49, 3.3, 0.95);
        item("🪴", 4.64, 0.79, -5.32, 1.6);
        item("🪴", -4.66, 0.68, 5.06, 1.34);
      } else if (decor.decorations === "lights") {
        for (let i = 0; i < 13; i++) {
          const x = -5.34 + i * 0.89;
          const y = 2.97 - 0.20 * Math.sin(i / 12 * Math.PI);
          box(x, y, -5.64, 0.055, 0.19, 0.07, edge);
          box(x, y - 0.08, -5.64, 0.14, 0.13, 0.13, i % 2 ? "#ffd387" : "#fff1b1");
        }
      } else {
        for (const [x, icon] of [[-2.45, "🐾"], [2.45, "🦴"]]) {
          box(x, 2.15, -5.86, 0.82, 0.82, 0.12, edge);
          box(x, 2.21, -5.78, 0.70, 0.70, 0.055, plaster);
          sprites.push({ entry: texture(icon, () => textImage(icon, edge, null, true)), x, y: 2.55,
            z: -5.737, width: 0.56, height: 0.56, fixed: true });
        }
      }

      for (const { kind, x, y, z } of decor.items) {
        if (kind === "stool") {
          box(x, y + 0.43, z, 0.52, 0.10, 0.52, top);
          for (const dx of [-0.17, 0.17]) for (const dz of [-0.17, 0.17]) {
            box(x + dx, y, z + dz, 0.08, 0.43, 0.08, base);
          }
        } else if (kind === "bed") {
          box(x, y, z, 0.89, 0.12, 0.65, trim);
          box(x, y + 0.12, z, 0.70, 0.055, 0.48, plaster);
          box(x, y + 0.12, z - 0.28, 0.89, 0.15, 0.09, trim);
          for (const dx of [-0.4, 0.4]) box(x + dx, y + 0.12, z, 0.09, 0.15, 0.62, trim);
        } else {
          const { icon, size } = props[kind];
          item(icon, x, y + size * 0.49, z, size);
        }
      }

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
      gl.uniform3f(uniforms.eye, x, 1.58, z);
      gl.uniform4f(uniforms.rotation, Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch));
      gl.uniform1f(uniforms.aspect, width / height);
      gl.uniform1i(uniforms.textured, 0);
      bind(sceneBuffer);
      gl.drawArrays(gl.TRIANGLES, 0, vertices.length / 8);

      gl.uniform1i(uniforms.textured, 1);
      bind(spriteBuffer);
      for (const sprite of sprites) {
        if (!sprite.entry.ready) continue;
        const half = sprite.width / 2;
        const dx = half * (sprite.fixed ? 1 : Math.cos(yaw));
        const dz = sprite.fixed ? 0 : half * Math.sin(yaw);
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
