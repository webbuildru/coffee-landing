import {
  AmbientLight, BoxGeometry, CanvasTexture, CylinderGeometry, DirectionalLight,
  ExtrudeGeometry, Group, LatheGeometry, MathUtils, Mesh, MeshBasicMaterial,
  MeshPhysicalMaterial, MeshStandardMaterial, PerspectiveCamera, RepeatWrapping,
  Scene, Shape, SphereGeometry, SRGBColorSpace, TorusGeometry, Vector2, WebGLRenderer
} from "three";

const labels = {
  cappuccino: { drink: "#ac663b" },
  flat: { drink: "#a25b36" },
  tonic: { drink: "#78411f", ice: true },
  iced: { drink: "#ab714a", ice: true }
};
const initialYaw = -0.12;
const initialPitch = 0;
const openPitch = 0.64;
const liquidHeight = 0.865;

function texture(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  return { context: canvas.getContext("2d"), map };
}

function paintWordmark(surface, ink) {
  const { context, map } = surface;
  const { width, height } = context.canvas;
  context.clearRect(0, 0, width, height);
  context.fillStyle = ink;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.font = "850 222px Unbounded, Arial, sans-serif";
  context.fillText("Coffee.", width / 2, height * 0.48, 735);
  context.font = "600 88px Golos, Arial, sans-serif";
  context.fillText("Покровка, 19", 0, height * 0.52);
  context.fillText("Покровка, 19", width, height * 0.52);
  map.needsUpdate = true;
}

function mesh(geometry, options) {
  return new Mesh(geometry, new MeshStandardMaterial(options));
}

function createFoam() {
  const foam = new Group();
  const heart = new Shape();
  heart.moveTo(0, -0.38);
  heart.bezierCurveTo(-0.09, -0.30, -0.37, -0.12, -0.36, 0.09);
  heart.bezierCurveTo(-0.36, 0.29, -0.13, 0.36, 0, 0.18);
  heart.bezierCurveTo(0.13, 0.36, 0.36, 0.29, 0.36, 0.09);
  heart.bezierCurveTo(0.37, -0.12, 0.09, -0.30, 0, -0.38);
  const art = mesh(new ExtrudeGeometry(heart, {
    depth: 0.021, bevelThickness: 0.025, bevelSize: 0.029, bevelSegments: 4, curveSegments: 14
  }), { color: "#fff0cb", roughness: 0.75 });
  art.rotation.x = -Math.PI / 2;
  art.position.set(0, liquidHeight + 0.036, -0.025);
  foam.add(art);

  const bubbleShape = new SphereGeometry(1, 14, 10);
  const bubbleMaterial = new MeshStandardMaterial({ color: "#ebbe80", roughness: 0.75 });
  for (const [angle, radius, size] of [[0.3,.61,.039], [.61,.64,.025], [.81,.61,.019], [2.5,.58,.03], [2.74,.63,.021], [4.12,.56,.038], [4.38,.6,.023], [5.51,.58,.033]]) {
    const bubble = new Mesh(bubbleShape, bubbleMaterial);
    bubble.position.set(Math.cos(angle) * radius, liquidHeight + 0.028, Math.sin(angle) * radius);
    bubble.scale.set(size, size * 0.64, size);
    foam.add(bubble);
  }
  return foam;
}

function createIce() {
  const ice = new Group();
  const square = new Shape();
  square.moveTo(-0.139, -0.126);
  square.lineTo(0.128, -0.14);
  square.lineTo(0.142, 0.118);
  square.lineTo(-0.124, 0.14);
  square.closePath();
  const geometry = new ExtrudeGeometry(square, {
    depth: 0.24, bevelThickness: 0.061, bevelSize: 0.052, bevelSegments: 3, curveSegments: 1
  });
  geometry.center();
  const material = new MeshPhysicalMaterial({
    color: "#c4dcff", roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.12,
    transparent: true, opacity: 0.78, depthWrite: false
  });
  const frost = new SphereGeometry(1, 10, 8);
  const frostMaterial = new MeshStandardMaterial({ color: "#eff8ff", roughness: 0.9 });
  for (const [x, level, z, turn, scale] of [
    [-.28, -.032, .20, .29, 1], [.22, -.018, .21, -.3, .92],
    [-.13, .012, -.22, .74, .86], [.34, -.036, -.24, .22, .68]
  ]) {
    const cube = new Mesh(geometry, material);
    cube.position.set(x, liquidHeight + level, z);
    cube.rotation.set(turn * 0.67 - 0.14, turn + 0.17, turn * 0.72);
    cube.scale.setScalar(scale);
    const core = new Mesh(frost, frostMaterial);
    core.position.set(-.023, -.018, .021);
    core.scale.set(.095, .073, .078);
    cube.add(core);
    ice.add(cube);
  }
  return ice;
}

function createCup(wordmark) {
  const cup = new Group();
  const body = mesh(new CylinderGeometry(0.84, 0.57, 2.07, 96, 1, true), { roughness: 0.8 });
  const print = new Mesh(new CylinderGeometry(0.842, 0.572, 2.07, 96, 1, true), new MeshBasicMaterial({
    map: wordmark.map, transparent: true, alphaTest: 0.035, depthWrite: false, toneMapped: false
  }));
  cup.add(body, print);
  const bottom = mesh(new CylinderGeometry(0.59, 0.55, 0.09, 64), {
    color: "#ede2cc", roughness: 0.85
  });
  bottom.position.y = -1.01;
  cup.add(bottom);

  const profile = coordinates => new LatheGeometry(coordinates.map(([x, y]) => new Vector2(x, y)), 72);
  const rim = mesh(profile([
    [0.82, 0.99], [0.85, 1.029], [0.85, 1.06], [0.831, 1.076],
    [0.802, 1.073], [0.78, 1.007], [0.748, 0.81]
  ]), { color: "#f7ead7", roughness: 0.79 });
  cup.add(rim);

  const liquid = mesh(profile([
    [0.75, liquidHeight - 0.03], [0.76, liquidHeight + 0.022], [0.727, liquidHeight + 0.052],
    [0.69, liquidHeight + 0.027], [0.42, liquidHeight + 0.015], [0, liquidHeight + 0.014]
  ]), { roughness: 0.38 });
  cup.add(liquid);

  const lid = mesh(profile([
    [0.835, 0], [0.9, 0.018], [0.91, 0.065], [0.904, 0.111],
    [0.86, 0.133], [0.837, 0.2], [0.797, 0.263], [0.735, 0.276],
    [0.67, 0.25], [0.09, 0.223], [0, 0.223]
  ]), { color: "#f4eadd", roughness: 0.38 });
  lid.position.y = 1.01;
  const sip = mesh(new BoxGeometry(0.27, 0.012, 0.054), { color: "#3c2b24", roughness: 0.8 });
  sip.position.set(0, 0.234, 0.53);
  lid.add(sip);
  cup.add(lid);

  const foam = createFoam();
  const ice = createIce();
  const peel = mesh(new TorusGeometry(0.28, 0.028, 9, 24, Math.PI * 1.47), {
    color: "#f0a24d", roughness: 0.64
  });
  peel.rotation.set(-1.35, 0.32, 0.93);
  peel.position.set(-0.18, liquidHeight + 0.064, 0.24);
  cup.add(ice, foam, peel);
  return { cup, body, lid, liquid, ice, foam, peel };
}

export function mount(stage) {
  const preview = stage.querySelector(".cup-preview");
  const canvas = stage.querySelector("canvas");
  const controls = stage.querySelector(".cup-controls");
  const lidButton = stage.querySelector("[data-cup-lid]");
  const status = stage.querySelector("#cup-state");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let paint = () => {};
  let activate = () => {};
  let ready = false;
  let lost = false;
  let drink = stage.dataset.drink;
  let size = stage.dataset.size;

  function initialize() {
    let renderer;
    try {
      const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, powerPreference: "low-power" });
      if (!gl) return;
      renderer = new WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true });
    } catch {
      return;
    }
    const scene = new Scene();
    const camera = new PerspectiveCamera(30, 1, 0.1, 40);
    const wordmark = texture(2048, 1024);
    wordmark.map.wrapS = RepeatWrapping;
    wordmark.map.offset.x = 0.5;
    wordmark.map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const { cup, body, lid, liquid, ice, foam, peel } = createCup(wordmark);
    const swivel = new Group();
    swivel.add(cup);
    scene.add(swivel, new AmbientLight("#f5dcce", 0.95));
    const key = new DirectionalLight("#fff4df", 2.5);
    key.position.set(-3, 4, 4);
    const fill = new DirectionalLight("#a5b7ff", 1.65);
    fill.position.set(3, 2, -3.5);
    scene.add(key, fill);

    let width = preview.clientWidth;
    let height = preview.clientHeight;
    let frame = 0;
    let closed = true;
    let yaw = initialYaw;
    let pitch = initialPitch;
    let gesture;
    let turnAnimation;

    function draw() {
      frame = 0;
      if (lost || width <= 0 || height <= 0) return;
      if (turnAnimation) {
        const t = Math.min((performance.now() - turnAnimation.start) / 270, 1);
        const ease = 1 - (1 - t) ** 3;
        yaw = MathUtils.lerp(turnAnimation.yaw, turnAnimation.goalYaw, ease);
        pitch = MathUtils.lerp(turnAnimation.pitch, turnAnimation.goalPitch, ease);
        if (t === 1) turnAnimation = undefined;
      }
      cup.rotation.y = yaw;
      swivel.rotation.set(pitch, 0, -0.14);
      cup.scale.setScalar(size === "350" ? 1 : 0.88);
      const aspect = width / height;
      camera.aspect = aspect;
      camera.position.set(0, 0.81, Math.max(5.6, 4.3 / aspect));
      camera.lookAt(0, 0.03, 0);
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
      if (turnAnimation) schedule();
    }

    function schedule() {
      if (!frame && !lost) frame = requestAnimationFrame(draw);
    }

    function resize() {
      width = preview.clientWidth;
      height = preview.clientHeight;
      if (!width || !height) return;
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
      renderer.setSize(width, height, false);
      schedule();
    }

    function turn(goalYaw, goalPitch) {
      if (reduced.matches) {
        turnAnimation = undefined;
        yaw = goalYaw;
        pitch = goalPitch;
      } else {
        turnAnimation = { start: performance.now(), yaw, pitch, goalYaw, goalPitch };
      }
      schedule();
    }

    function showContents() {
      const cold = Boolean(labels[drink].ice);
      lid.visible = closed;
      ice.visible = !closed && cold;
      foam.visible = !closed && !cold;
      peel.visible = !closed && drink === "tonic";
      if (!closed) {
        status.textContent = cold ? "Крышка снята. В стакане кубики льда." : "Крышка снята. На кофе объёмная молочная пенка.";
      }
    }

    paint = () => {
      const label = labels[drink];
      const palette = getComputedStyle(stage);
      body.material.color.set(palette.getPropertyValue("--sleeve").trim());
      paintWordmark(wordmark, palette.getPropertyValue("--mark").trim());
      liquid.material.color.set(label.drink);
      showContents();
      schedule();
    };
    activate = () => {
      ready = true;
      stage.dataset.mode = "3d";
      canvas.hidden = false;
      canvas.tabIndex = 0;
      canvas.setAttribute("role", "img");
      canvas.setAttribute("aria-label", "Интерактивный 3D-стакан Coffee");
      canvas.setAttribute("aria-describedby", "cup-instruction");
      canvas.removeAttribute("aria-hidden");
      controls.hidden = false;
      resize();
    };
    canvas.addEventListener("webglcontextlost", event => {
      event.preventDefault();
      lost = true;
      ready = false;
      delete stage.dataset.mode;
      canvas.hidden = true;
      controls.hidden = true;
    });
    canvas.addEventListener("webglcontextrestored", () => {
      lost = false;
      paint();
      activate();
    });

    canvas.addEventListener("pointerdown", event => {
      if (gesture || event.button !== 0) return;
      turnAnimation = undefined;
      gesture = { id: event.pointerId, x: event.clientX, y: event.clientY };
      canvas.setPointerCapture(event.pointerId);
      canvas.dataset.dragging = "true";
    });
    canvas.addEventListener("pointermove", event => {
      if (gesture?.id !== event.pointerId) return;
      yaw += (event.clientX - gesture.x) * 0.018;
      pitch = MathUtils.clamp(pitch + (event.clientY - gesture.y) * 0.012, -0.65, 1.04);
      gesture.x = event.clientX;
      gesture.y = event.clientY;
      schedule();
    });
    for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) {
      canvas.addEventListener(name, event => {
        if (gesture?.id !== event.pointerId) return;
        gesture = undefined;
        delete canvas.dataset.dragging;
      });
    }
    canvas.addEventListener("keydown", event => {
      const directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
      const step = directions[event.key];
      if (!step && event.key !== "Home") return;
      event.preventDefault();
      if (event.key === "Home") turn(initialYaw, closed ? initialPitch : openPitch);
      else turn(yaw + step[0] * 0.4, MathUtils.clamp(pitch + step[1] * 0.24, -0.65, 1.04));
    });
    for (const button of controls.querySelectorAll("[data-cup-turn]")) {
      button.addEventListener("click", () => turn(yaw + Number(button.dataset.cupTurn) * 0.57, pitch));
    }
    for (const button of controls.querySelectorAll("[data-cup-tilt]")) {
      button.addEventListener("click", () => {
        turn(yaw, MathUtils.clamp(pitch + Number(button.dataset.cupTilt) * 0.24, -0.65, 1.04));
      });
    }
    lidButton.addEventListener("click", () => {
      closed = !closed;
      showContents();
      lidButton.toggleAttribute("data-lid-open", !closed);
      if (closed) status.textContent = "Стакан закрыт.";
      turn(yaw, closed ? initialPitch : openPitch);
    });

    new ResizeObserver(resize).observe(preview);
    paint();
    activate();
    Promise.allSettled([
      document.fonts.load("850 222px Unbounded", "Coffee."),
      document.fonts.load("600 88px Golos", "Покровка")
    ]).then(() => paint());
  }

  initialize();

  return {
    get ready() { return ready; },
    setRecipe(nextDrink, nextSize) {
      if (drink === nextDrink && size === nextSize) return;
      drink = nextDrink;
      size = nextSize;
      paint();
    }
  };
}
