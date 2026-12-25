(() => {
const DEMO_TERMS = {
  1: {kind: 'materials', title: '换灯后仍能认出金属和木头'},
  3: {kind: 'tone', title: '高亮先保留，再压进屏幕'},
  4: {kind: 'gi', title: '红墙把白地面染上一点颜色'},
  5: {kind: 'gi', title: '反弹次数改变暗角亮度'},
  8: {kind: 'ibl', title: '环境方向写进金属反射'},
  9: {kind: 'area', title: '灯的面积改变半影宽度'},
  12: {kind: 'emissive', title: '自发光不等于照亮邻居'},
  15: {kind: 'shadows', title: '阴影贴图决定谁被挡住'},
  18: {kind: 'softshadow', title: '软阴影让边缘慢慢散开'},
  19: {kind: 'contact', title: '接触处补上短距离暗影'},
  20: {kind: 'ao', title: '缝隙里的环境光被压暗'},
  25: {kind: 'roughness', title: '粗糙度改变高光宽窄'},
  26: {kind: 'clearcoat', title: '清漆层多出一条窄高光'},
  32: {kind: 'fresnel', title: '掠射角更容易看到反射'},
  33: {kind: 'roughness', title: '金属度与粗糙度分开控制'},
  34: {kind: 'bump', title: '法线扰动改变受光，不改轮廓'},
  36: {kind: 'displace', title: '置换真正改了几何轮廓'},
  51: {kind: 'fog', title: '距离越远越接近空气颜色'},
  52: {kind: 'fog', title: '空气透视把远山推向背景'},
  54: {kind: 'fog', title: '雾让光束周围的空气可见'},
  56: {kind: 'fog', title: '低处雾更浓'},
  63: {kind: 'tone', title: '色调映射保住高光层次'},
  69: {kind: 'bloom', title: '亮部把光晕扩到邻近像素'},
  90: {kind: 'bevel', title: '倒角边接住一条细高光'},
  95: {kind: 'grass', title: '实例化草叶铺满地面'}
};

const LAB_LINKS = {
  1: {href: 'lab.html?opt=pbr#experiment', label: '在实验室开关物理材质'},
  3: {href: 'lab.html?opt=tone#experiment', label: '在实验室对比色调映射'},
  4: {href: 'lab.html?opt=ibl#experiment', label: '在实验室对照环境光与间接光'},
  5: {href: 'lab.html#experiment', label: '打开实时光照实验'},
  8: {href: 'lab.html?opt=ibl#experiment', label: '在实验室开关环境反射'},
  9: {href: 'lab.html?opt=shadow#experiment', label: '在实验室观察实时阴影'},
  15: {href: 'lab.html?opt=shadow#experiment', label: '在实验室开关阴影贴图'},
  18: {href: 'lab.html?opt=shadow#experiment', label: '在实验室观察软影'},
  25: {href: 'lab.html?opt=pbr#experiment', label: '在实验室查看 GGX 高光'},
  26: {href: 'lab.html?opt=pbr#experiment', label: '在实验室查看物理材质'},
  33: {href: 'lab.html?opt=pbr#experiment', label: '在实验室对比材质参数'},
  34: {href: 'lab.html?opt=detail#experiment', label: '在实验室开关表面起伏'},
  63: {href: 'lab.html?opt=tone#experiment', label: '在实验室开关电影色调映射'},
  91: {href: 'lab.html#pipeline', label: '查看画质优化路线里的几何策略'},
  95: {href: 'lab.html?opt=grass#experiment', label: '在实验室开关实例化植被'},
  76: {href: 'lab.html?opt=scale#experiment', label: '在实验室调整渲染比例'},
  83: {href: 'lab.html?opt=scale#experiment', label: '在实验室调整渲染比例'}
};

let threePromise = null;
let active = null;

function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

async function loadThree() {
  if (!threePromise) {
    threePromise = Promise.all([
      import('./vendor/three.module.js'),
      import('./vendor/OrbitControls.js')
    ]).then(([T, controls]) => ({T, OrbitControls: controls.OrbitControls}));
  }
  return threePromise;
}

function disposeObject(root) {
  root.traverse((obj) => {
    obj.geometry?.dispose?.();
    const mats = obj.material ? (Array.isArray(obj.material) ? obj.material : [obj.material]) : [];
    for (const mat of mats) {
      for (const key of Object.keys(mat)) {
        const val = mat[key];
        if (val && val.isTexture) val.dispose();
      }
      mat.dispose?.();
    }
  });
}

function disposeActive() {
  if (!active) return;
  active.running = false;
  active.observer?.disconnect();
  active.controls?.dispose();
  if (active.scene) disposeObject(active.scene);
  active.env?.dispose?.();
  active.renderer?.setAnimationLoop(null);
  active.renderer?.dispose();
  if (active.canvas) {
    active.canvas.hidden = true;
  }
  active = null;
}

function makeBump(T) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(128, 128);
  let rng = 1843;
  const rand = () => {
    rng = (1664525 * rng + 1013904223) >>> 0;
    return rng / 4294967296;
  };
  for (let y = 0; y < 128; y++) {
    for (let x = 0; x < 128; x++) {
      const n = (y * 128 + x) * 4;
      const v = 128 + 18 * Math.sin(x * 0.17) * Math.cos(y * 0.21) + (rand() - 0.5) * 40;
      img.data[n] = img.data[n + 1] = img.data[n + 2] = v;
      img.data[n + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new T.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function addLights(T, scene, {shadow = true, soft = true} = {}) {
  scene.add(new T.HemisphereLight(0xd3e3f1, 0x74614a, 1.05));
  const key = new T.DirectionalLight(0xffddb0, 2.8);
  key.position.set(-3.4, 6.6, 4.6);
  key.castShadow = shadow;
  key.shadow.mapSize.set(soft ? 1024 : 512, soft ? 1024 : 512);
  key.shadow.camera.left = -7;
  key.shadow.camera.right = 7;
  key.shadow.camera.top = 7;
  key.shadow.camera.bottom = -7;
  key.shadow.radius = soft ? 3.5 : 1;
  scene.add(key);
  const fill = new T.DirectionalLight(0xaacfff, 0.7);
  fill.position.set(3, 4, -5);
  scene.add(fill);
  return key;
}

function buildHero(T, scene) {
  scene.background = new T.Color(0x8fa9bb);
  scene.fog = new T.FogExp2(0x8fa9bb, 0.03);
  addLights(T, scene, {shadow: true, soft: true});
  const sand = new T.MeshStandardMaterial({color: 0xaaa378, roughness: 0.96});
  const ivory = new T.MeshStandardMaterial({color: 0xdab78c, roughness: 0.74});
  const clay = new T.MeshStandardMaterial({color: 0xbc6847, roughness: 0.6});
  const bronze = new T.MeshStandardMaterial({color: 0xc18a42, roughness: 0.28, metalness: 0.85});
  const teal = new T.MeshStandardMaterial({color: 0x237c78, roughness: 0.28, metalness: 0.32});
  const leaf = new T.MeshStandardMaterial({color: 0x426e49, roughness: 0.9});
  const disk = new T.Mesh(new T.CylinderGeometry(5.05, 4.68, 0.6, 64), sand);
  disk.position.y = -0.3;
  disk.receiveShadow = true;
  scene.add(disk);
  const trim = new T.Mesh(new T.CylinderGeometry(4.75, 4.78, 0.1, 64), ivory);
  trim.position.y = 0.035;
  trim.receiveShadow = true;
  scene.add(trim);
  const colGeo = new T.CylinderGeometry(0.24, 0.3, 2.2, 20);
  const capGeo = new T.BoxGeometry(0.68, 0.16, 0.68);
  for (const x of [-2.05, 2.05]) {
    for (const z of [-1.15, 1.15]) {
      const base = new T.Mesh(new T.BoxGeometry(0.77, 0.2, 0.77), ivory);
      base.position.set(x, 0.31, z);
      const col = new T.Mesh(colGeo, ivory);
      col.position.set(x, 1.44, z);
      const cap = new T.Mesh(capGeo, clay);
      cap.position.set(x, 2.62, z);
      for (const m of [base, col, cap]) {
        m.castShadow = m.receiveShadow = true;
        scene.add(m);
      }
    }
  }
  const archShape = new T.Shape();
  archShape.absarc(0, 0, 2.38, 0, Math.PI, false);
  archShape.lineTo(-1.85, 0);
  archShape.absarc(0, 0, 1.85, Math.PI, 0, true);
  const arch = new T.Mesh(new T.ExtrudeGeometry(archShape, {depth: 0.3, curveSegments: 24, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.04}), ivory);
  arch.position.set(0, 2.62, -1.32);
  arch.castShadow = true;
  scene.add(arch);
  for (const [x, mat] of [[-1.35, bronze], [0, teal], [1.35, clay]]) {
    const ball = new T.Mesh(new T.SphereGeometry(0.54, 32, 24), mat);
    ball.position.set(x, 1.81, 0);
    ball.castShadow = true;
    scene.add(ball);
  }
  const dummy = new T.Object3D();
  const grass = new T.InstancedMesh(new T.ConeGeometry(0.075, 0.62, 4, 1), leaf, 280);
  grass.receiveShadow = true;
  let rng = 1843;
  const rand = () => {
    rng = (1664525 * rng + 1013904223) >>> 0;
    return rng / 4294967296;
  };
  for (let i = 0; i < 280; i++) {
    const a = rand() * Math.PI * 2;
    const r = 3.68 + rand() * 0.81;
    dummy.position.set(Math.cos(a) * r, 0.14, Math.sin(a) * r);
    dummy.rotation.set((rand() - 0.5) * 0.55, rand() * Math.PI, (rand() - 0.5) * 0.48);
    dummy.scale.setScalar(0.5 + rand() * 0.85);
    dummy.updateMatrix();
    grass.setMatrixAt(i, dummy.matrix);
  }
  scene.add(grass);
  const ground = new T.Mesh(new T.PlaneGeometry(70, 70), new T.MeshStandardMaterial({color: 0x8f9e9f, roughness: 1}));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.65;
  ground.receiveShadow = true;
  scene.add(ground);
}

function buildDemo(T, scene, spec, enhanced) {
  const kind = spec.kind;
  scene.background = new T.Color(kind === 'fog' ? 0x9eb4c4 : 0x1b2736);
  if (kind === 'fog') scene.fog = new T.FogExp2(0x9eb4c4, enhanced ? 0.085 : 0.02);
  const key = addLights(T, scene, {shadow: kind !== 'fog', soft: kind !== 'shadows' || enhanced});
  if (kind === 'area') {
    key.intensity = enhanced ? 1.4 : 3.1;
    if (enhanced) {
      for (const dx of [-0.7, 0, 0.7]) {
        const extra = new T.DirectionalLight(0xffddb0, 0.7);
        extra.position.set(-3.4 + dx, 6.6, 4.6 + dx);
        scene.add(extra);
      }
    }
  }
  const floor = new T.Mesh(new T.CircleGeometry(5.2, 48), new T.MeshStandardMaterial({color: 0xcfc3a6, roughness: 0.92}));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const bump = makeBump(T);
  const std = (color, extras = {}) => new T.MeshStandardMaterial({color, roughness: 0.45, metalness: 0.05, ...extras});

  if (kind === 'materials' || kind === 'roughness' || kind === 'ibl' || kind === 'clearcoat') {
    const metal = kind === 'clearcoat'
      ? new T.MeshPhysicalMaterial({color: 0xb9c2c8, metalness: 1, roughness: 0.22, clearcoat: enhanced ? 1 : 0, clearcoatRoughness: 0.08})
      : std(0xc5ced4, {metalness: enhanced || kind !== 'materials' ? 1 : 0.1, roughness: kind === 'roughness' ? (enhanced ? 0.62 : 0.14) : 0.18});
    const wood = std(0x8a5a32, {roughness: 0.72, metalness: 0});
    const clay = std(0xbc6847, {roughness: 0.58});
    [[-1.3, metal], [0, wood], [1.3, clay]].forEach(([x, mat]) => {
      const mesh = new T.Mesh(new T.SphereGeometry(0.62, 32, 24), mat);
      mesh.position.set(x, 0.62, 0);
      mesh.castShadow = true;
      scene.add(mesh);
    });
    if (kind === 'ibl' && !enhanced) {
      scene.environment = null;
    }
  } else if (kind === 'gi') {
    const wall = new T.Mesh(new T.BoxGeometry(0.18, 2.4, 3.2), std(0xb4332a, {roughness: 0.8}));
    wall.position.set(-1.7, 1.2, 0);
    wall.castShadow = wall.receiveShadow = true;
    scene.add(wall);
    const white = new T.Mesh(new T.BoxGeometry(2.6, 0.12, 2.4), std(0xf2efe6, {roughness: 0.7}));
    white.position.set(0.1, 0.06, 0);
    white.receiveShadow = true;
    scene.add(white);
    const ball = new T.Mesh(new T.SphereGeometry(0.42, 28, 20), std(0xf4f1ea, {roughness: 0.4}));
    ball.position.set(0.35, 0.54, 0.2);
    ball.castShadow = true;
    scene.add(ball);
    if (enhanced) {
      const bounce = new T.PointLight(0xff6a5a, spec.title.includes('次数') ? 2.4 : 1.6, 6);
      bounce.position.set(-1.1, 0.7, 0.2);
      scene.add(bounce);
    }
  } else if (kind === 'emissive' || kind === 'bloom') {
    const board = new T.Mesh(new T.BoxGeometry(1.6, 1.1, 0.08), new T.MeshStandardMaterial({
      color: 0x1d6b4a,
      emissive: enhanced ? 0x39d98a : 0x000000,
      emissiveIntensity: enhanced ? (kind === 'bloom' ? 2.4 : 1.4) : 0
    }));
    board.position.set(0, 1.1, -1.1);
    scene.add(board);
    const wall = new T.Mesh(new T.BoxGeometry(2.6, 1.8, 0.1), std(0xd9d3c4, {roughness: 0.85}));
    wall.position.set(0, 0.9, -1.3);
    wall.receiveShadow = true;
    scene.add(wall);
    if (kind === 'bloom' && enhanced) {
      const halo = new T.Mesh(new T.SphereGeometry(0.85, 20, 16), new T.MeshBasicMaterial({color: 0x7dffc2, transparent: true, opacity: 0.18}));
      halo.position.copy(board.position);
      scene.add(halo);
    }
  } else if (kind === 'shadows' || kind === 'softshadow' || kind === 'contact' || kind === 'ao' || kind === 'bevel' || kind === 'displace' || kind === 'bump') {
    let geo;
    if (kind === 'bevel') geo = enhanced ? new T.CylinderGeometry(0.72, 0.72, 1.1, 4) : new T.BoxGeometry(1.15, 1.15, 1.15);
    else if (kind === 'displace') geo = enhanced ? new T.SphereGeometry(0.75, 28, 20) : new T.BoxGeometry(1.2, 1.2, 1.2);
    else geo = new T.BoxGeometry(1.15, 1.15, 1.15);
    const mat = std(0xd7c4a4, {roughness: 0.55, bumpMap: kind === 'bump' && enhanced ? bump : null, bumpScale: 0.08});
    const box = new T.Mesh(geo, mat);
    box.position.set(0, kind === 'contact' && !enhanced ? 0.78 : 0.62, 0);
    if (kind === 'displace' && enhanced) box.scale.set(1, 0.72, 1);
    box.castShadow = kind !== 'shadows' || enhanced;
    box.receiveShadow = true;
    scene.add(box);
    if (kind === 'ao' && enhanced) {
      const shade = new T.Mesh(new T.RingGeometry(0.7, 1.15, 32), new T.MeshBasicMaterial({color: 0x000000, transparent: true, opacity: 0.28, side: T.DoubleSide}));
      shade.rotation.x = -Math.PI / 2;
      shade.position.y = 0.02;
      scene.add(shade);
    }
    if (kind === 'shadows' && !enhanced) key.castShadow = false;
  } else if (kind === 'fresnel') {
    const water = new T.Mesh(new T.CircleGeometry(2.4, 48), new T.MeshStandardMaterial({
      color: 0x3d7ea6,
      metalness: enhanced ? 0.85 : 0.15,
      roughness: enhanced ? 0.08 : 0.35
    }));
    water.rotation.x = -Math.PI / 2;
    water.position.y = 0.03;
    scene.add(water);
  } else if (kind === 'tone') {
    const lamp = new T.Mesh(new T.SphereGeometry(0.28, 20, 16), new T.MeshBasicMaterial({color: 0xfff1c2}));
    lamp.position.set(0, 1.5, 0);
    scene.add(lamp);
    const glow = new T.PointLight(0xffe2a0, enhanced ? 18 : 40, 8);
    glow.position.copy(lamp.position);
    scene.add(glow);
  } else if (kind === 'grass') {
    if (enhanced) {
      const dummy = new T.Object3D();
      const mesh = new T.InstancedMesh(new T.ConeGeometry(0.06, 0.5, 4, 1), std(0x4d7a45, {roughness: 0.9}), 220);
      for (let i = 0; i < 220; i++) {
        const a = i * 2.399;
        const r = 0.4 + (i % 17) * 0.18;
        dummy.position.set(Math.cos(a) * r, 0.25, Math.sin(a) * r);
        dummy.rotation.y = a;
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      scene.add(mesh);
    }
  } else if (kind === 'fog') {
    for (let i = 0; i < 5; i++) {
      const hill = new T.Mesh(new T.ConeGeometry(1.1 + i * 0.15, 1.6 + i * 0.2, 6), std(0x6d7d78, {roughness: 0.95}));
      hill.position.set(-3 + i * 1.5, 0.7, -1.5 - i * 1.3);
      scene.add(hill);
    }
  }
}

async function mount(canvas, mode, spec = {}, enhanced = true) {
  disposeActive();
  if (!webglAvailable()) throw new Error('WebGL unavailable');
  const {T, OrbitControls} = await loadThree();
  const renderer = new T.WebGLRenderer({canvas, antialias: true, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance'});
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = spec.kind === 'tone' && !enhanced ? T.NoToneMapping : T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mode === 'hero' ? 1.5 : 1.25));
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(mode === 'hero' ? 42 : 40, 1, 0.1, 80);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.minDistance = mode === 'hero' ? 6 : 3.2;
  controls.maxDistance = mode === 'hero' ? 18 : 9;
  controls.maxPolarAngle = Math.PI / 2.05;
  if (mode === 'hero') {
    camera.position.set(8.2, 5.4, 11.2);
    controls.target.set(0, 1.35, 0);
    buildHero(T, scene);
  } else {
    camera.position.set(3.4, 2.3, 4.6);
    controls.target.set(0, 0.7, 0);
    buildDemo(T, scene, spec, enhanced);
  }
  controls.update();

  let env = null;
  if (mode === 'hero' || spec.kind === 'ibl' || spec.kind === 'materials' || spec.kind === 'clearcoat') {
    if (!(spec.kind === 'ibl' && !enhanced)) {
      const pmrem = new T.PMREMGenerator(renderer);
      const envScene = new T.Scene();
      envScene.background = new T.Color(0x7f9bb1);
      env = pmrem.fromScene(envScene, 0.04).texture;
      pmrem.dispose();
      scene.environment = env;
    }
  }

  const state = {
    canvas, renderer, scene, camera, controls, env, running: true, visible: true, observer: null
  };
  active = state;

  const resize = () => {
    const w = Math.max(1, canvas.clientWidth || canvas.parentElement?.clientWidth || 320);
    const h = Math.max(1, canvas.clientHeight || canvas.parentElement?.clientHeight || 220);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  resize();
  canvas.hidden = false;

  state.observer = new IntersectionObserver((entries) => {
    state.visible = entries.some((e) => e.isIntersecting);
  }, {threshold: 0.08});
  state.observer.observe(canvas);

  renderer.setAnimationLoop(() => {
    if (!state.running || document.hidden || !state.visible) return;
    resize();
    controls.update();
    renderer.render(scene, camera);
  });
  return state;
}

window.Atlas3D = {
  DEMO_TERMS,
  LAB_LINKS,
  webglAvailable,
  hasDemo: (id) => !!DEMO_TERMS[id],
  labLink: (id) => LAB_LINKS[id] || {href: 'lab.html#experiment', label: '打开网页画质实验室'},
  mountHero: (canvas) => mount(canvas, 'hero'),
  mountDemo: (canvas, termId, enhanced = true) => mount(canvas, 'demo', DEMO_TERMS[termId], enhanced),
  dispose: disposeActive,
  pause: () => { if (active) active.visible = false; },
  resume: () => { if (active) active.visible = true; }
};
})();
