// 종이 산책 3단계: 테마·동물·낮밤이 있는, 다가가면 펼쳐지는 종이 지형 걷기 (종이 결·그림자 포함)

const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.min.js';

// ── 조절하기 쉬운 값들 ─────────────────────────────
const COLORS = {
  body: '#fffdf6',
  bodyLine: '#8a857c',
  nose: '#d9785f',
};
const PANEL_SIZE = 4; // 종이 면 한 칸의 크기
const CELLS_AHEAD = 5; // 걷는 방향 앞쪽으로 미리 만들어 둘 칸 수
const CELLS_BEHIND = 2; // 뒤로 이만큼 넘어간 칸은 접어서 지운다
const CELLS_SIDE = 4; // 걷는 방향의 양옆으로 유지할 칸 수
const OPEN_DISTANCE = 8; // 칸의 가장자리가 이 거리 안에 들어오면 펼친다
const UNFOLD_TIME = 0.5; // 세워진 칸이 펼쳐져 눕는 시간(초)
const RISE_TIME = 0.3; // 새 칸이 바닥에서 접힌 채 올라오는 시간(초)
const SHADES = [1, 0.985, 0.97, 0.955]; // 칸마다 섞어 쓰는 옅은 명암
const FOLD_TONE = 0.42; // 칸 가장자리 선의 밝기 (종이색의 몇 배인지, 작을수록 진함)
const EDGE_TONE = 0.36; // 소품·동물 모서리 선의 밝기 (그 면의 색의 몇 배인지)
const GRAIN_PIXELS = 256; // 종이 결 그림의 크기
const GRAIN_SIZE = 2; // 결 그림 한 장이 덮는 거리. 칸 크기를 나눠떨어지게 해야 이음매가 없다
const GRAIN_FIBERS = 170; // 결 그림 한 장에 그리는 섬유 가닥 수
const SNOW_DETAIL = 5; // 눈사람의 눈덩이를 얼마나 잘게 나눌지 (클수록 동그랗다)
const SHADOW_PIXELS = 1024; // 그림자 그림의 크기. 폰이 버거우면 512로 낮춘다
const SHADOW_STRENGTH = 0.85; // 그림자의 진하기 (0 = 없음, 1 = 햇빛이 완전히 가려짐)
const THEME_CELLS = 10; // 이만큼 걸어가면 다음 테마로 바뀐다
const BLEND_CELLS = 3; // 바뀌기 직전, 두 테마가 섞이는 칸 수
const THEME_STEPS = BLEND_CELLS + 1; // 테마 하나가 갖는 색 단계 (본래 색 + 섞인 색)
const DECOR_VARIANTS = 8; // 테마마다 미리 만들어 둘 소품 배치 수
const DAY_SECONDS = 180; // 아침→낮→노을→밤 한 바퀴에 걸리는 시간(초)
const WALK_SPEED = 4; // 1초에 움직이는 거리
const MAX_DRAG = 64; // 이만큼(px) 끌면 최고 속도
const CAMERA_OFFSET = [0, 5.5, 8]; // 캐릭터 기준 카메라 위치 (좌우, 높이, 뒤쪽)

// 출발점에서 멀어질수록 이 순서로 바뀌고, 끝나면 처음으로 돌아간다.
// props와 animals의 이름은 createModels()에 있는 모양 이름이다.
const THEMES = [
  {
    name: '사막',
    paper: '#f8e4ba',
    dash: '#cb935a',
    sky: '#f6cd97',
    props: ['cactus', 'rock', 'dune'],
    animals: ['fox'],
    animalChance: 0.16,
  },
  {
    name: '눈밭',
    paper: '#f5f8fb',
    dash: '#8fb0c9',
    sky: '#b9d6ec',
    props: ['snowTree', 'snowman', 'ice'],
    animals: [],
    animalChance: 0,
  },
  {
    name: '꽃밭',
    paper: '#eef2cf',
    dash: '#d98ba6',
    sky: '#f5c6d3',
    props: ['daisy', 'tulip', 'bush'],
    animals: [],
    animalChance: 0,
  },
  {
    name: '소나무 숲',
    paper: '#d5e0bd',
    dash: '#6f8f62',
    sky: '#a9ccb8',
    props: ['pine', 'pine', 'stump', 'mushroom'],
    animals: ['bear', 'rabbit'],
    animalChance: 0.24,
  },
];

// 하루의 네 때. skyMix는 테마의 하늘색에 sky를 얼마나 섞을지를 뜻한다.
const DAY_PHASES = [
  { name: '아침', sky: '#ffe0c2', skyMix: 0.5, light: '#fff3e4', lightPower: 1.84, sun: '#ffe3c0', sunPower: 1.52, line: '#ffffff' },
  { name: '낮', sky: '#ffffff', skyMix: 0, light: '#ffffff', lightPower: 1.93, sun: '#ffffff', sunPower: 1.6, line: '#ffffff' },
  { name: '노을', sky: '#f0926c', skyMix: 0.65, light: '#ffdcc6', lightPower: 1.63, sun: '#ffab76', sunPower: 1.6, line: '#f3dccf' },
  { name: '밤', sky: '#3f4d78', skyMix: 0.8, light: '#ccd6f6', lightPower: 1.69, sun: '#a3b4ea', sunPower: 0.65, line: '#a3abc8' },
];

// 키보드의 물리적 위치(code)를 쓰므로 한글 입력 상태에서도 동작한다
const KEY_DIRECTIONS = {
  KeyW: [0, -1],
  KeyS: [0, 1],
  KeyA: [-1, 0],
  KeyD: [1, 0],
};

async function start() {
  const THREE = await import(THREE_URL);

  const canvas = document.querySelector('#scene');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 1, 100);

  // 왼쪽에서 비스듬히 드는 빛으로 종이 면마다 명암을 주고, 실제 모양대로 그림자를 드리운다.
  // 밝기와 색은 createSky()가 하루의 때에 맞춰 매 프레임 정한다.
  const light = new THREE.HemisphereLight('#ffffff', '#e8dcc4');
  scene.add(light);
  const sun = new THREE.DirectionalLight('#ffffff');
  sun.position.set(-6, 6.5, 2.5);
  scene.add(sun, sun.target);
  renderer.shadowMap.enabled = true;
  const sunShadow = createSunShadow(THREE, sun);

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const grain = createPaperGrain(THREE);
  // 바닥을 비스듬히 볼 때 결이 뭉개지지 않게 한다
  grain.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const ground = createGround(THREE, reducedMotion, grain);
  scene.add(ground.group);
  const sky = createSky(THREE, { scene, light, sun, lineMaterials: ground.lineMaterials });
  const { player, body } = createPlayer(THREE);
  scene.add(player);

  // ── 키 입력 ──
  const pressed = new Set();
  window.addEventListener('keydown', (event) => {
    // Ctrl+S 같은 브라우저 단축키는 건드리지 않는다
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.code in KEY_DIRECTIONS) pressed.add(event.code);
  });
  window.addEventListener('keyup', (event) => pressed.delete(event.code));
  // 창을 벗어나면 키를 뗀 신호를 못 받으므로 비워서 혼자 걷는 것을 막는다
  window.addEventListener('blur', () => pressed.clear());

  // ── 터치 입력: 처음 누른 지점에서 끈 방향과 거리만큼 걷는다 ──
  const drag = { pointerId: null, startX: 0, startY: 0, x: 0, z: 0 };
  function resetDrag() {
    drag.pointerId = null;
    drag.x = 0;
    drag.z = 0;
  }
  function endDrag(event) {
    if (event.pointerId === drag.pointerId) resetDrag();
  }
  canvas.addEventListener('pointerdown', (event) => {
    // 마우스는 무시하고, 이미 끄는 중이면 두 번째 손가락도 무시한다
    if (event.pointerType === 'mouse' || drag.pointerId !== null) return;
    drag.pointerId = event.pointerId;
    drag.startX = event.clientX;
    drag.startY = event.clientY;
    canvas.setPointerCapture(event.pointerId); // 캔버스 밖으로 끌어도 계속 추적한다
  });
  canvas.addEventListener('pointermove', (event) => {
    if (event.pointerId !== drag.pointerId) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    // 최대 거리를 넘으면 방향만 남기고 세기는 1로 묶는다
    const scale = 1 / Math.max(Math.hypot(dx, dy), MAX_DRAG);
    drag.x = dx * scale;
    drag.z = dy * scale;
  });
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  window.addEventListener('blur', resetDrag);

  // ── 화면 크기 ──
  function resize() {
    const { innerWidth: width, innerHeight: height } = window;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    sunShadow.fit(camera);
  }
  window.addEventListener('resize', resize);
  resize();

  // ── 매 프레임 갱신 ──
  const cameraOffset = new THREE.Vector3(...CAMERA_OFFSET);
  const cameraFocus = player.position.clone(); // 카메라가 바라보는 지점
  const direction = new THREE.Vector3();
  const velocity = new THREE.Vector3();
  let walkTime = 0;
  let lastTime;

  renderer.setAnimationLoop((now) => {
    // 탭을 오래 떠났다 돌아와도 순간이동하지 않도록 시간 간격을 제한한다
    const delta = Math.min((now - (lastTime ?? now)) / 1000, 0.05);
    lastTime = now;

    direction.set(0, 0, 0);
    for (const code of pressed) {
      direction.x += KEY_DIRECTIONS[code][0];
      direction.z += KEY_DIRECTIONS[code][1];
    }
    direction.normalize(); // 대각선이 더 빨라지지 않게 한다
    direction.x += drag.x;
    direction.z += drag.z;
    direction.clampLength(0, 1); // 키보드와 터치를 함께 써도 최고 속도를 넘지 않는다
    const walking = direction.lengthSq() > 0;

    if (walking) ground.turnToward(direction.x, direction.z, delta);
    velocity.lerp(direction.multiplyScalar(WALK_SPEED), smoothing(12, delta));
    player.position.addScaledVector(velocity, delta);

    ground.update(player.position.x, player.position.z, delta);
    sky.update(ground.themeStepAt(player.position.x, player.position.z), delta);

    if (walking) {
      const turn = Math.atan2(direction.x, direction.z) - player.rotation.y;
      // 항상 가까운 쪽으로 돌도록 각도를 -180°~180°로 맞춘다
      const shortestTurn = Math.atan2(Math.sin(turn), Math.cos(turn));
      player.rotation.y += shortestTurn * smoothing(12, delta);
    }

    // 걸을 때 종이 인형처럼 살짝 통통 튄다 (움직임 줄이기 설정이면 끔)
    const hopping = walking && !reducedMotion.matches;
    walkTime = hopping ? walkTime + delta : 0;
    const hopHeight = Math.abs(Math.sin(walkTime * 9)) * 0.12;
    body.position.y += (hopHeight - body.position.y) * smoothing(20, delta);

    cameraFocus.lerp(player.position, smoothing(5, delta));
    camera.position.copy(cameraFocus).add(cameraOffset);
    camera.lookAt(cameraFocus.x, 0.6, cameraFocus.z);
    sunShadow.follow(player.position.x, player.position.z);

    renderer.render(scene, camera);
  });
}

// 화면 주사율이 달라도 같은 느낌으로 따라가게 하는 비율
function smoothing(rate, delta) {
  return 1 - Math.exp(-rate * delta);
}

// 한지처럼 잔알갱이와 짧은 섬유가 섞인 결 그림. 하나만 만들어 바닥과 소품이 함께 쓴다.
// 거의 흰색이라, 곱해지면 종이색은 그대로이고 결만 옅게 남는다.
function createPaperGrain(THREE) {
  const size = GRAIN_PIXELS;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');

  const grain = context.createImageData(size, size);
  for (let i = 0; i < size * size; i++) {
    const value = 248 + cellRandom(i % size, Math.floor(i / size), 90) * 7;
    grain.data.set([value, value, value, 255], i * 4);
  }
  context.putImageData(grain, 0, 0);

  context.lineCap = 'round';
  for (let i = 0; i < GRAIN_FIBERS; i++) {
    const random = (salt) => cellRandom(i, salt, 91);
    const angle = random(1) * Math.PI * 2;
    const length = 8 + random(2) * 26;
    const bend = (random(3) - 0.5) * 12;
    const dx = Math.cos(angle) * length;
    const dy = Math.sin(angle) * length;
    const fiber = new Path2D();
    fiber.moveTo(0, 0);
    fiber.quadraticCurveTo(dx / 2 - Math.sin(angle) * bend, dy / 2 + Math.cos(angle) * bend, dx, dy);
    context.lineWidth = 0.5 + random(4) * 0.7;
    const alpha = 0.04 + random(5) * 0.06;
    context.strokeStyle = i % 2 === 0 ? `rgb(110 95 75 / ${alpha})` : `rgb(255 255 255 / ${alpha * 5})`;
    // 가장자리를 넘은 가닥이 반대쪽에서 이어지도록 이웃 자리에도 같은 가닥을 그린다
    for (const shiftX of [-size, 0, size]) {
      for (const shiftY of [-size, 0, size]) {
        context.setTransform(1, 0, 0, 1, random(6) * size + shiftX, random(7) * size + shiftY);
        context.stroke(fiber);
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

// 종이 지형: 캐릭터를 따라 칸을 미리 만들고, 다가가면 펼치고, 지나가면 접어서 지운다
//
// 칸 하나의 상태는 숫자 두 개로 나타낸다.
//   rise   0 = 바닥 아래에 숨음, 1 = 접힌 채 다 올라옴
//   unfold 0 = 수직으로 서 있음, 1 = 바닥에 펼쳐져 누움
// 목표만 바꾸면 값이 그쪽으로 움직이므로, 도중에 되돌아 걸어도 튀지 않고 이어진다.
function createGround(THREE, reducedMotion, grain) {
  const group = new THREE.Group();
  // 면을 살짝 뒤로 밀어, 겹쳐 있는 접힌 선이 깜빡이지 않게 한다
  const behindLines = { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 };

  // 테마가 섞이는 단계마다 종이색과 점선색을 미리 만들어 둔다
  const surfaces = [0, 1, 2, 3].map((quarter) => createPanelSurface(THREE, quarter));
  const looks = [];
  for (let step = 0; step < THEMES.length * THEME_STEPS; step++) {
    const paper = mixThemeColor(THREE, 'paper', step);
    const dash = mixThemeColor(THREE, 'dash', step);
    looks.push({
      papers: SHADES.map(
        (shade) =>
          new THREE.MeshLambertMaterial({
            color: paper.clone().multiplyScalar(shade),
            map: grain,
            side: THREE.DoubleSide,
            ...behindLines,
          }),
      ),
      lines: [-1, 1].map((slant) =>
        createPanelLines(THREE, slant, dash, paper.clone().multiplyScalar(FOLD_TONE)),
      ),
    });
  }
  const foldLine = new THREE.LineBasicMaterial({ vertexColors: true });

  // 소품과 동물도 시작할 때 모두 만들어 두고, 걷는 중에는 모양만 갈아 끼운다
  const { decors, animals } = createModels(THREE);
  const modelPaper = new THREE.MeshLambertMaterial({ vertexColors: true, map: grain, ...behindLines });
  const modelLine = new THREE.LineBasicMaterial({ vertexColors: true });

  const cells = new Map(); // 지금 화면에 있는 칸
  const pool = []; // 쉬는 칸. 걷는 중에 새로 만들지 않고 여기서 꺼내 쓴다

  function createCell() {
    const mesh = new THREE.Mesh(surfaces[0], looks[0].papers[0]);
    mesh.rotation.order = 'YXZ'; // 접는 선의 방향을 먼저 맞춘 뒤 그 선을 축으로 세운다
    mesh.receiveShadow = true;
    const lines = new THREE.LineSegments(looks[0].lines[0], foldLine);
    mesh.add(lines);
    mesh.visible = false;
    group.add(mesh);

    // 소품과 동물은 칸 한가운데의 무대에 올린다. 무대의 높이를 0에서 1로 키워 일으켜 세운다.
    const stage = new THREE.Group();
    stage.position.z = -PANEL_SIZE / 2;
    mesh.add(stage);
    const decor = new THREE.Mesh(decors[0][0].surface, modelPaper);
    const decorLines = new THREE.LineSegments(decors[0][0].lines, modelLine);
    decor.add(decorLines);
    const animalMesh = new THREE.Mesh(animals.fox.surface, modelPaper);
    const animalLines = new THREE.LineSegments(animals.fox.lines, modelLine);
    animalMesh.add(animalLines);
    for (const model of [decor, animalMesh]) {
      model.castShadow = true;
      model.receiveShadow = true;
    }
    stage.add(decor, animalMesh);

    // 칸이 많으므로, 실제로 움직인 것만 위치 계산을 다시 한다
    mesh.traverse((object) => {
      object.matrixAutoUpdate = false;
      object.updateMatrix();
    });

    return {
      mesh, lines, stage,
      decor, decorLines,
      animalMesh, animalLines,
      column: 0, row: 0, step: 0, opened: false, rise: 0, unfold: 0, delay: 0,
      // 동물의 상태만 따로 둔다. 나중에 움직임을 붙일 때는 이 값만 바꾸면 된다.
      animal: { kind: null, pose: 'standing', x: 0, z: 0, baseYaw: 0, yaw: 0 },
    };
  }
  const largestArea = (CELLS_AHEAD * 2 + 1) ** 2;
  for (let i = 0; i < largestArea; i++) pool.push(createCell());

  const centerX = (column) => (column + 0.5) * PANEL_SIZE;
  const centerZ = (row) => row * PANEL_SIZE;
  const keyOf = (column, row) => column * 2 ** 21 + row;

  // 출발점에서 몇 칸 떨어졌는지로 테마를 정한다. 어느 방향으로 걸어도 THEME_CELLS칸마다 바뀐다.
  // 값은 테마 번호와 섞인 정도를 합친 단계 번호다. (0 = 사막, 1~3 = 사막에서 눈밭으로, 4 = 눈밭 …)
  function themeStep(column, row) {
    const distance = Math.max(Math.abs(column), Math.abs(row));
    const theme = Math.floor(distance / THEME_CELLS) % THEMES.length;
    const mixed = Math.max((distance % THEME_CELLS) - (THEME_CELLS - BLEND_CELLS) + 1, 0);
    return theme * THEME_STEPS + mixed;
  }
  function themeStepAt(x, z) {
    return themeStep(Math.floor(x / PANEL_SIZE), Math.round(z / PANEL_SIZE));
  }

  // 캐릭터에서 칸의 가장 가까운 가장자리까지의 거리 (칸 위에 있으면 음수)
  function distanceTo(cell, x, z) {
    const dx = Math.abs(centerX(cell.column) - x);
    const dz = Math.abs(centerZ(cell.row) - z);
    return Math.max(dx, dz) - PANEL_SIZE / 2;
  }

  // 캐릭터와 가까운 쪽 변을 접는 선(회전축)으로 삼는다.
  // 그래야 이미 펼쳐진 종이에서 바깥쪽으로 이어지듯 펼쳐진다.
  function placeHinge(cell, x, z) {
    const dx = centerX(cell.column) - x;
    const dz = centerZ(cell.row) - z;
    const alongX = Math.abs(dx) > Math.abs(dz);
    const outX = alongX ? Math.sign(dx) : 0;
    const outZ = alongX ? 0 : Math.sign(dz) || -1;
    cell.mesh.position.set(
      centerX(cell.column) - (outX * PANEL_SIZE) / 2,
      0,
      centerZ(cell.row) - (outZ * PANEL_SIZE) / 2,
    );
    cell.mesh.rotation.y = Math.atan2(-outX, -outZ);
    // 칸이 돌아간 만큼 결을 되돌려, 접는 선이 바뀌어도 결은 제자리에 있게 한다
    const quarter = Math.round(cell.mesh.rotation.y / (Math.PI / 2));
    cell.mesh.geometry = surfaces[(quarter + 4) % 4];
    // 90° 돌린 칸은 대각선도 같이 돌아가므로 반대 모양을 써서 무늬를 유지한다
    const slant = (cell.column + cell.row) % 2 !== 0;
    cell.lines.geometry = looks[cell.step].lines[slant !== alongX ? 1 : 0];
    cell.stage.rotation.y = -cell.mesh.rotation.y; // 접는 선이 바뀌어도 소품은 제자리에 둔다
  }

  // 칸에 올릴 소품 묶음과 동물을 고른다
  function dressCell(cell) {
    const { column, row, animal } = cell;
    const random = (salt) => cellRandom(column, row, salt);
    // 섞이는 칸에서는 다음 테마의 소품이 점점 자주 나온다
    const mixed = (cell.step % THEME_STEPS) / THEME_STEPS;
    const current = Math.floor(cell.step / THEME_STEPS);
    const themeIndex = random(1) < mixed ? (current + 1) % THEMES.length : current;
    const theme = THEMES[themeIndex];

    const decor = decors[themeIndex][Math.floor(random(2) * DECOR_VARIANTS)];
    const quarterTurn = Math.floor(random(3) * 4) * (Math.PI / 2);
    cell.decor.geometry = decor.surface;
    cell.decorLines.geometry = decor.lines;
    cell.decor.rotation.y = quarterTurn;
    cell.decor.updateMatrix();

    animal.kind =
      random(4) < theme.animalChance
        ? theme.animals[Math.floor(random(5) * theme.animals.length)]
        : null;
    cell.animalMesh.visible = animal.kind !== null;
    if (animal.kind === null) return;
    // 소품이 없는 빈자리에 세운다
    const cos = Math.cos(quarterTurn);
    const sin = Math.sin(quarterTurn);
    animal.pose = 'standing';
    animal.x = decor.freeX * cos + decor.freeZ * sin;
    animal.z = decor.freeZ * cos - decor.freeX * sin;
    animal.baseYaw = (random(6) - 0.5) * 1.6;
    animal.yaw = animal.baseYaw;
    cell.animalMesh.geometry = animals[animal.kind].surface;
    cell.animalLines.geometry = animals[animal.kind].lines;
    placeAnimal(cell);
  }

  // 동물의 상태를 화면에 옮긴다
  function placeAnimal({ animal, animalMesh }) {
    animalMesh.position.set(animal.x, 0, animal.z);
    animalMesh.rotation.y = animal.yaw;
    animalMesh.updateMatrix();
  }

  // 제자리에 선 채, 원래 방향에서 조금만 캐릭터 쪽으로 고개를 돌린다
  function lookAtPlayer(cell, x, z, delta) {
    const { animal } = cell;
    const toPlayer = Math.atan2(
      x - centerX(cell.column) - animal.x,
      z - centerZ(cell.row) - animal.z,
    );
    const away = toPlayer - animal.baseYaw;
    const turn = Math.atan2(Math.sin(away), Math.cos(away));
    const target = animal.baseYaw + Math.min(Math.max(turn, -0.7), 0.7);
    if (Math.abs(target - animal.yaw) < 0.001) return;
    animal.yaw += (target - animal.yaw) * smoothing(4, delta);
    placeAnimal(cell);
  }

  function addCell(column, row, x, z) {
    const cell = pool.pop() ?? createCell();
    const random = cellRandom(column, row);
    cell.column = column;
    cell.row = row;
    cell.opened = false;
    cell.rise = 0;
    cell.unfold = 0;
    cell.delay = random * 1.2; // 한 줄이 동시에 눕지 않고 물결처럼 이어지게 한다
    cell.step = themeStep(column, row);
    cell.mesh.material = looks[cell.step].papers[Math.floor(random * SHADES.length)];
    placeHinge(cell, x, z);
    dressCell(cell);
    cells.set(keyOf(column, row), cell);
    return cell;
  }

  function applyPose(cell) {
    const { mesh, stage, rise } = cell;
    const eased = cell.unfold * cell.unfold * (3 - 2 * cell.unfold);
    mesh.visible = rise > 0;
    mesh.rotation.x = (1 - eased) * (Math.PI / 2);
    mesh.scale.z = Math.max(rise * (2 - rise), 0.001);
    mesh.updateMatrix();
    // 종이가 펼쳐지는 만큼 소품도 납작한 상태에서 일어선다
    stage.visible = eased > 0.02;
    stage.scale.y = Math.max(eased, 0.02);
    stage.updateMatrix();
  }

  // 걷는 방향. 손가락이 조금 흔들려도 앞뒤 판단이 바뀌지 않도록 천천히 따라간다.
  let headingX = 0;
  let headingZ = -1;
  function turnToward(x, z, delta) {
    const length = Math.hypot(x, z);
    const ratio = smoothing(8, delta);
    headingX += (x / length - headingX) * ratio;
    headingZ += (z / length - headingZ) * ratio;
  }

  // 한 축에서 칸을 만들 범위와 남겨 둘 범위 (캐릭터가 있는 칸이 0).
  // 두 범위 사이에 여유를 두어, 경계에서 같은 칸이 생겼다 지워졌다 하지 않게 한다.
  const rangeX = { from: 0, to: 0, keepFrom: 0, keepTo: 0 };
  const rangeZ = { from: 0, to: 0, keepFrom: 0, keepTo: 0 };
  function setRange(range, heading) {
    const forward = heading > 0.5;
    const backward = heading < -0.5;
    range.keepFrom = forward ? -CELLS_BEHIND : -CELLS_AHEAD;
    range.keepTo = backward ? CELLS_BEHIND : CELLS_AHEAD;
    range.from = backward ? -CELLS_AHEAD : heading > 0.3 ? -CELLS_BEHIND : -CELLS_SIDE;
    range.to = forward ? CELLS_AHEAD : heading < -0.3 ? CELLS_BEHIND : CELLS_SIDE;
  }

  function addMissingCells(x, z, column, row) {
    setRange(rangeX, headingX);
    setRange(rangeZ, headingZ);
    for (let c = column + rangeX.from; c <= column + rangeX.to; c++) {
      for (let r = row + rangeZ.from; r <= row + rangeZ.to; r++) {
        if (!cells.has(keyOf(c, r))) addCell(c, r, x, z);
      }
    }
  }

  function update(x, z, delta) {
    const column = Math.floor(x / PANEL_SIZE);
    const row = Math.round(z / PANEL_SIZE);
    addMissingCells(x, z, column, row);

    // 움직임 줄이기 설정이면 접히는 연출 없이 바로 펼쳐진 바닥으로 보여 준다
    const still = reducedMotion.matches;
    const riseStep = still ? 1 : delta / RISE_TIME;
    const unfoldStep = still ? 1 : delta / UNFOLD_TIME;

    for (const [key, cell] of cells) {
      const c = cell.column - column;
      const r = cell.row - row;
      const keep =
        c >= rangeX.keepFrom && c <= rangeX.keepTo && r >= rangeZ.keepFrom && r <= rangeZ.keepTo;
      if (still || distanceTo(cell, x, z) <= OPEN_DISTANCE - cell.delay) cell.opened = true;

      const { rise, unfold } = cell;
      if (keep) {
        cell.rise = Math.min(rise + riseStep, 1);
        if (cell.opened && cell.rise === 1) cell.unfold = Math.min(unfold + unfoldStep, 1);
      } else {
        // 완전히 누워 있을 때는 접는 선을 바꿔도 티가 나지 않는다
        if (unfold === 1) placeHinge(cell, x, z);
        cell.unfold = Math.max(unfold - unfoldStep, 0);
        if (cell.unfold === 0) cell.rise = Math.max(rise - riseStep, 0);
      }
      if (cell.rise !== rise || cell.unfold !== unfold) applyPose(cell);
      if (cell.animal.kind !== null && cell.stage.visible) lookAtPlayer(cell, x, z, delta);

      if (!keep && cell.rise === 0) {
        cells.delete(key);
        pool.push(cell);
      }
    }
  }

  // 첫 화면: 주변은 이미 펼쳐져 있고, 먼 칸은 접힌 채 서 있다
  addMissingCells(0, 0, 0, 0);
  for (const cell of cells.values()) {
    cell.opened = distanceTo(cell, 0, 0) <= OPEN_DISTANCE;
    cell.rise = 1;
    cell.unfold = cell.opened ? 1 : 0;
    applyPose(cell);
  }

  return { group, turnToward, update, themeStepAt, lineMaterials: [foldLine, modelLine] };
}

// 칸 하나의 종이 면. 접는 선이 원점에 오고 종이는 -z 쪽으로 뻗는다.
// quarter는 칸을 90°씩 몇 번 돌려 놓을지로, 돌린 뒤에도 결이 옆 칸과 이어지게 맞춘다.
function createPanelSurface(THREE, quarter) {
  const surface = new THREE.PlaneGeometry(PANEL_SIZE, PANEL_SIZE)
    .rotateX(-Math.PI / 2)
    .translate(0, 0, -PANEL_SIZE / 2);
  const placed = surface.clone().rotateY(quarter * (Math.PI / 2)).attributes.position;
  for (let i = 0; i < placed.count; i++) {
    surface.attributes.uv.setXY(i, placed.getX(i) / GRAIN_SIZE, placed.getZ(i) / GRAIN_SIZE);
  }
  return surface;
}

// 칸 테두리와 대각선 점선. 한 번에 그리도록 색까지 함께 담아 둔다.
function createPanelLines(THREE, slant, dashColor, fold) {
  const half = PANEL_SIZE / 2;
  const points = [];
  const colors = [];
  const addLine = (x1, z1, x2, z2, color) => {
    points.push(x1, 0, z1 - half, x2, 0, z2 - half);
    colors.push(...color.toArray(), ...color.toArray());
  };
  addLine(-half, -half, half, -half, fold);
  addLine(half, -half, half, half, fold);
  addLine(half, half, -half, half, fold);
  addLine(-half, half, -half, -half, fold);

  const dash = 0.16;
  const gap = 0.12;
  const length = PANEL_SIZE * Math.SQRT2;
  for (let at = 0; at < length; at += dash + gap) {
    const from = (at / length) * PANEL_SIZE - half;
    const to = (Math.min(at + dash, length) / length) * PANEL_SIZE - half;
    addLine(from, from * slant, to, to * slant, dashColor);
  }
  const lines = new THREE.BufferGeometry();
  lines.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  lines.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return lines;
}

// 단계 번호에 해당하는 테마 색 (섞이는 칸이면 다음 테마와 섞은 색)
function mixThemeColor(THREE, key, step) {
  const current = THEMES[Math.floor(step / THEME_STEPS)];
  const next = THEMES[(Math.floor(step / THEME_STEPS) + 1) % THEMES.length];
  return new THREE.Color(current[key]).lerp(
    new THREE.Color(next[key]),
    (step % THEME_STEPS) / THEME_STEPS,
  );
}

// 소품과 동물의 모양. 단순 도형에 엣지 라인을 두른 것이다 (눈덩이만 선 없이 매끈하다).
function createModels(THREE) {
  // 도형 하나 = [도형, 색, 위치, 회전, 크기]
  const ball = (radius) => new THREE.IcosahedronGeometry(radius, 1);
  const snowball = (radius) => {
    const geometry = new THREE.IcosahedronGeometry(radius, SNOW_DETAIL);
    geometry.userData.smooth = true; // 각진 면과 모서리 선 없이 둥글게 보이게 한다
    return geometry;
  };
  const stone = (radius) => new THREE.IcosahedronGeometry(radius, 0);
  const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
  const cone = (radius, height, sides) => new THREE.ConeGeometry(radius, height, sides);
  const tube = (top, bottom, height, sides = 6) =>
    new THREE.CylinderGeometry(top, bottom, height, sides);

  const flower = (petal, x, z, height) => [
    [tube(0.03, 0.03, height, 4), '#7fa066', [x, height / 2, z]],
    ...[0, 1, 2, 3, 4].map((i) => {
      const angle = (i / 5) * Math.PI * 2;
      return [
        box(0.17, 0.05, 0.17),
        petal,
        [x + Math.sin(angle) * 0.15, height, z + Math.cos(angle) * 0.15],
        [0.35, angle, 0, 'YXZ'],
      ];
    }),
    [stone(0.09), '#f2c14e', [x, height + 0.04, z]],
  ];
  const tulip = (petal, x, z, height) => [
    [tube(0.03, 0.03, height, 4), '#7fa066', [x, height / 2, z]],
    [tube(0.15, 0.07, 0.24, 5), petal, [x, height + 0.1, z]],
  ];

  const shapes = {
    // 사막
    cactus: [
      [tube(0.17, 0.2, 1.3), '#8fb083', [0, 0.65, 0]],
      [box(0.34, 0.15, 0.15), '#8fb083', [0.28, 0.6, 0]],
      [box(0.15, 0.42, 0.15), '#8fb083', [0.4, 0.82, 0]],
      [box(0.3, 0.14, 0.14), '#8fb083', [-0.26, 0.42, 0]],
      [box(0.14, 0.34, 0.14), '#8fb083', [-0.36, 0.6, 0]],
    ],
    rock: [
      [stone(0.34), '#d3a67c', [0, 0.2, 0], [0.3, 0.4, 0], [1.2, 0.8, 1]],
      [stone(0.18), '#c4946a', [0.4, 0.1, 0.18], [0, 0.9, 0.2]],
    ],
    dune: [[cone(0.55, 0.7, 4), '#efcf98', [0, 0.35, 0], [0, 0.5, 0], [1, 1, 0.75]]],
    // 눈밭
    snowTree: [
      [tube(0.09, 0.11, 0.3), '#b39c86', [0, 0.15, 0]],
      [cone(0.5, 0.75, 6), '#e4eef5', [0, 0.65, 0]],
      [cone(0.36, 0.65, 6), '#f4f9fc', [0, 1.15, 0]],
    ],
    snowman: [
      [snowball(0.32), '#fbfdff', [0, 0.28, 0]],
      [snowball(0.22), '#fbfdff', [0, 0.74, 0]],
      [cone(0.05, 0.2, 4), '#e08a53', [0, 0.75, 0.28], [Math.PI / 2, 0, 0]],
      [tube(0.14, 0.14, 0.18), '#7c8ba3', [0, 1, 0]],
    ],
    ice: [
      [new THREE.OctahedronGeometry(0.3), '#c3dff0', [0, 0.38, 0], [0, 0.3, 0.1], [0.7, 1.5, 0.7]],
      [new THREE.OctahedronGeometry(0.2), '#d6eaf6', [0.3, 0.2, 0.1], [0, 0.8, -0.3], [0.7, 1.4, 0.7]],
    ],
    // 꽃밭
    daisy: [...flower('#ffffff', -0.15, 0.05, 0.6), ...flower('#f7b7c8', 0.28, -0.12, 0.42)],
    tulip: [
      ...tulip('#e98b93', 0, 0, 0.5),
      ...tulip('#f3b46b', 0.3, 0.14, 0.36),
      ...tulip('#b99ad1', -0.26, 0.16, 0.4),
    ],
    bush: [
      [ball(0.32), '#b5cf95', [0, 0.22, 0], [0, 0, 0], [1.2, 0.9, 1]],
      [stone(0.07), '#f29bb1', [0.16, 0.48, 0.12]],
      [stone(0.07), '#ffffff', [-0.2, 0.44, 0.14]],
    ],
    // 소나무 숲
    pine: [
      [tube(0.1, 0.13, 0.35), '#a98868', [0, 0.17, 0]],
      [cone(0.55, 0.7, 7), '#7fa277', [0, 0.65, 0]],
      [cone(0.43, 0.62, 7), '#8bad80', [0, 1.05, 0]],
      [cone(0.3, 0.55, 7), '#98b98b', [0, 1.42, 0]],
    ],
    stump: [
      [tube(0.24, 0.29, 0.28, 7), '#b8946f', [0, 0.14, 0]],
      [tube(0.19, 0.19, 0.03, 7), '#e6cfa8', [0, 0.29, 0]],
    ],
    mushroom: [
      [tube(0.07, 0.09, 0.26), '#f5ecd9', [0, 0.13, 0]],
      [cone(0.23, 0.2, 7), '#d9785f', [0, 0.34, 0]],
      [tube(0.05, 0.06, 0.16), '#f5ecd9', [0.25, 0.08, 0.12]],
      [cone(0.15, 0.14, 7), '#e39a7c', [0.25, 0.22, 0.12]],
    ],
    // 동물 (모두 +z 쪽을 보고 선다)
    bear: [
      [ball(0.46), '#a97e5c', [0, 0.45, 0]],
      [ball(0.14), '#a97e5c', [-0.29, 0.86, 0.04]],
      [ball(0.14), '#a97e5c', [0.29, 0.86, 0.04]],
      [stone(0.17), '#e3c7a3', [0, 0.46, 0.4], [0, 0, 0], [1.1, 0.8, 0.7]],
      ...face(0.15, 0.62, 0.39, 0.52, 0.53),
    ],
    rabbit: [
      [ball(0.32), '#f6f0e6', [0, 0.31, 0]],
      [box(0.11, 0.46, 0.07), '#f6f0e6', [-0.12, 0.8, 0], [0, 0, 0.12]],
      [box(0.11, 0.46, 0.07), '#f6f0e6', [0.12, 0.8, 0], [0, 0, -0.12]],
      [stone(0.1), '#ffffff', [0, 0.2, -0.32]],
      ...face(0.11, 0.42, 0.28, 0.34, 0.32),
    ],
    fox: [
      [ball(0.34), '#e5ab6b', [0, 0.33, 0], [0, 0, 0], [0.95, 0.95, 1.1]],
      [cone(0.18, 0.5, 3), '#e5ab6b', [-0.18, 0.8, 0.02], [0, 0, 0.14], [1, 1, 0.5]],
      [cone(0.18, 0.5, 3), '#e5ab6b', [0.18, 0.8, 0.02], [0, 0, -0.14], [1, 1, 0.5]],
      [cone(0.12, 0.24, 5), '#fbecd2', [0, 0.3, 0.44], [Math.PI / 2, 0, 0]],
      [tube(0.15, 0.06, 0.62, 5), '#e5ab6b', [0, 0.38, -0.58], [-0.95, 0, 0]],
      [cone(0.15, 0.26, 5), '#fbecd2', [0, 0.635, -0.94], [-0.95, 0, 0]],
      ...face(0.13, 0.44, 0.32, 0.3, 0.57),
    ],
  };

  // 눈 두 개와 코: 어느 쪽을 보고 있는지 알 수 있게 한다
  function face(eyeX, eyeY, eyeZ, noseY, noseZ) {
    const dark = '#5a4a40';
    return [
      [box(0.06, 0.07, 0.04), dark, [-eyeX, eyeY, eyeZ]],
      [box(0.06, 0.07, 0.04), dark, [eyeX, eyeY, eyeZ]],
      [box(0.07, 0.05, 0.04), dark, [0, noseY, noseZ]],
    ];
  }

  // 도형들을 면 하나, 선 하나로 합친다. 그래서 소품이 몇 개든 한 칸에 두 번만 그린다.
  function merge(placedShapes) {
    const positions = [];
    const normals = [];
    const colors = [];
    const linePositions = [];
    const lineColors = [];
    const uvs = [];
    for (const { name, matrix } of placedShapes) {
      for (const [geometry, color, position, rotation = [0, 0, 0], scale = [1, 1, 1]] of shapes[name]) {
        const placed = new THREE.Matrix4().compose(
          new THREE.Vector3(...position),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)),
          new THREE.Vector3(...scale),
        );
        const part = (geometry.index ? geometry.toNonIndexed() : geometry.clone())
          .applyMatrix4(placed)
          .applyMatrix4(matrix);
        const { smooth } = geometry.userData;
        if (!smooth) part.computeVertexNormals();
        addGrainUvs(part, uvs);
        const faceColor = new THREE.Color(color);
        const lineColor = faceColor.clone().multiplyScalar(EDGE_TONE);
        for (const value of part.attributes.position.array) positions.push(value);
        for (const value of part.attributes.normal.array) normals.push(value);
        for (let i = 0; i < part.attributes.position.count; i++) colors.push(...faceColor.toArray());
        if (smooth) continue;
        const edges = new THREE.EdgesGeometry(part).attributes.position;
        for (const value of edges.array) linePositions.push(value);
        for (let i = 0; i < edges.count; i++) lineColors.push(...lineColor.toArray());
      }
    }
    const surface = new THREE.BufferGeometry();
    surface.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    surface.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    surface.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    surface.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    const lines = new THREE.BufferGeometry();
    lines.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
    lines.setAttribute('color', new THREE.Float32BufferAttribute(lineColors, 3));
    return { surface, lines };
  }

  // 면마다 가장 정면으로 보이는 방향에서 결을 입혀, 결이 늘어나지 않게 한다
  function addGrainUvs(part, uvs) {
    const { position, normal } = part.attributes;
    // 세모 하나의 세 꼭짓점은 같은 방향에서 입혀야 그 안에서 결이 일그러지지 않는다
    const facing = (get, first) => Math.abs(get(first) + get(first + 1) + get(first + 2));
    for (let first = 0; first < position.count; first += 3) {
      const x = facing((i) => normal.getX(i), first);
      const y = facing((i) => normal.getY(i), first);
      const z = facing((i) => normal.getZ(i), first);
      const fromSide = x > y && x > z;
      const fromTop = !fromSide && y > z;
      for (let i = first; i < first + 3; i++) {
        uvs.push(
          (fromSide ? position.getZ(i) : position.getX(i)) / GRAIN_SIZE,
          (fromTop ? position.getZ(i) : position.getY(i)) / GRAIN_SIZE,
        );
      }
    }
  }

  // 테마마다 소품 2~3개짜리 배치를 여러 벌 만든다.
  // 칸을 넷으로 나눈 자리 중 하나는 항상 비워 두어 동물이 설 수 있게 한다.
  const decors = THEMES.map((theme, themeIndex) =>
    Array.from({ length: DECOR_VARIANTS }, (_, variant) => {
      const random = (salt) => cellRandom(themeIndex, variant, salt + 10);
      const spots = [[-1, -1], [1, 1], [1, -1]].slice(0, variant % 2 === 0 ? 2 : 3);
      const placedShapes = spots.map(([x, z], i) => {
        const size = 0.85 + random(i * 5) * 0.3;
        return {
          name: theme.props[Math.floor(random(i * 5 + 1) * theme.props.length)],
          matrix: new THREE.Matrix4().compose(
            new THREE.Vector3(
              x + (random(i * 5 + 2) - 0.5) * 0.5,
              0,
              z + (random(i * 5 + 3) - 0.5) * 0.5,
            ),
            new THREE.Quaternion().setFromEuler(
              new THREE.Euler(0, (random(i * 5 + 4) - 0.5) * 1.2, 0),
            ),
            new THREE.Vector3(size, size, size),
          ),
        };
      });
      return { ...merge(placedShapes), freeX: -1, freeZ: 1 };
    }),
  );

  const animals = {};
  for (const name of new Set(THEMES.flatMap((theme) => theme.animals))) {
    animals[name] = merge([{ name, matrix: new THREE.Matrix4() }]);
  }
  return { decors, animals };
}

// 햇빛 그림자: 카메라에 보이는 바닥만큼만 좁게 비추고, 캐릭터를 따라 옮긴다.
// 범위가 좁을수록 같은 크기의 그림으로도 그림자가 또렷하다.
function createSunShadow(THREE, sun) {
  const { shadow } = sun;
  sun.castShadow = true;
  shadow.mapSize.set(SHADOW_PIXELS, SHADOW_PIXELS);
  shadow.intensity = SHADOW_STRENGTH;
  shadow.normalBias = 0.03; // 빛을 비껴 받는 면에 얼룩무늬가 생기지 않게 한다

  // 빛에서 바라본 오른쪽·위·뒤쪽 방향
  const distance = 30;
  const offset = sun.position.clone().setLength(distance);
  const right = new THREE.Vector3();
  const up = new THREE.Vector3();
  const back = new THREE.Vector3();
  new THREE.Matrix4()
    .lookAt(offset, new THREE.Vector3(), new THREE.Vector3(0, 1, 0))
    .extractBasis(right, up, back);

  // 캐릭터 기준으로 그림자가 필요한 공간
  const farthest = OPEN_DISTANCE + PANEL_SIZE + 2.5; // 가장 멀리 펼쳐진 칸의 끝 (뒷걸음칠 여유 포함)
  const nearest = 6; // 화면 아래쪽 끝보다 조금 뒤
  const tallest = PANEL_SIZE; // 접혀 올라오는 칸에 실린 소품은 이 높이까지 뜬다
  const margin = 2.5; // 화면 밖 소품이 화면 안으로 드리우는 그림자와 카메라가 늦게 따라오는 몫

  function fit(camera) {
    const [, cameraHeight, cameraBack] = CAMERA_OFFSET;
    const spread = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
    const bounds = new THREE.Box3();
    for (let z = nearest; z >= -farthest; z -= 0.5) {
      const halfWidth = Math.min(Math.hypot(cameraHeight, cameraBack - z) * spread + margin, farthest);
      for (const x of [-halfWidth, halfWidth]) {
        for (const y of [0, tallest]) {
          const point = new THREE.Vector3(x, y, z);
          bounds.expandByPoint(new THREE.Vector3(point.dot(right), point.dot(up), point.dot(back)));
        }
      }
    }
    const view = shadow.camera;
    view.left = bounds.min.x;
    view.right = bounds.max.x;
    view.bottom = bounds.min.y;
    view.top = bounds.max.y;
    view.near = distance - bounds.max.z - 1;
    view.far = distance - bounds.min.z + 1;
    view.updateProjectionMatrix();
  }

  // 그림자 그림의 점 하나 단위로만 옮겨, 걸을 때 그림자 가장자리가 자글거리지 않게 한다
  const center = new THREE.Vector3();
  function follow(x, z) {
    const view = shadow.camera;
    const stepX = (view.right - view.left) / SHADOW_PIXELS;
    const stepY = (view.top - view.bottom) / SHADOW_PIXELS;
    center.set(x, 0, z);
    const alongRight = Math.round(center.dot(right) / stepX) * stepX;
    const alongUp = Math.round(center.dot(up) / stepY) * stepY;
    const alongBack = center.dot(back);
    sun.target.position
      .set(0, 0, 0)
      .addScaledVector(right, alongRight)
      .addScaledVector(up, alongUp)
      .addScaledVector(back, alongBack);
    sun.position.copy(sun.target.position).add(offset);
  }

  return { fit, follow };
}

// 하늘과 빛: 하루의 때와 지금 서 있는 칸의 테마에 맞춰 색을 부드럽게 바꾼다
function createSky(THREE, { scene, light, sun, lineMaterials }) {
  const skies = Array.from({ length: THEMES.length * THEME_STEPS }, (_, step) =>
    mixThemeColor(THREE, 'sky', step),
  );
  const phases = DAY_PHASES.map((phase) => ({
    ...phase,
    sky: new THREE.Color(phase.sky),
    light: new THREE.Color(phase.light),
    sun: new THREE.Color(phase.sun),
    line: new THREE.Color(phase.line),
  }));

  scene.background = skies[0].clone();
  // 서 있는 종이가 하늘을 가리므로, 먼 종이에 하늘색이 옅게 스미게 한다
  scene.fog = new THREE.Fog(scene.background, 11, 30);

  const themeSky = skies[0].clone();
  const laterSky = new THREE.Color();
  let time = 0; // 0에서 시작해 1이 되면 하루가 지난다

  function update(themeStep, delta) {
    time = (time + delta / DAY_SECONDS) % 1;
    const position = time * phases.length;
    const index = Math.floor(position);
    const now = phases[index];
    const later = phases[(index + 1) % phases.length];
    const linear = position - index;
    const ratio = linear * linear * (3 - 2 * linear);

    // 테마의 하늘색은 칸마다 뚝뚝 바뀌지 않게 천천히 따라간다
    themeSky.lerp(skies[themeStep], smoothing(1.2, delta));
    laterSky.copy(themeSky).lerp(later.sky, later.skyMix);
    scene.background.copy(themeSky).lerp(now.sky, now.skyMix).lerp(laterSky, ratio);
    scene.fog.color.copy(scene.background);

    light.color.copy(now.light).lerp(later.light, ratio);
    light.intensity = now.lightPower + (later.lightPower - now.lightPower) * ratio;
    sun.color.copy(now.sun).lerp(later.sun, ratio);
    sun.intensity = now.sunPower + (later.sunPower - now.sunPower) * ratio;
    // 선은 빛을 받지 않으므로 밤에 혼자 밝아 보이지 않게 함께 어둡게 한다
    for (const material of lineMaterials) material.color.copy(now.line).lerp(later.line, ratio);
  }

  return { update };
}

// 칸 위치로 정해지는 0~1 사이 값. 같은 자리로 돌아오면 명암과 소품도 그대로다.
// salt를 다르게 주면 같은 칸에서도 서로 다른 값이 나온다.
function cellRandom(column, row, salt = 0) {
  let hash =
    Math.imul(column, 374761393) + Math.imul(row, 668265263) + Math.imul(salt, 1440662683);
  hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
  return ((hash ^ (hash >>> 16)) >>> 0) / 2 ** 32;
}

// 캐릭터: 종이 상자 몸통 + 앞쪽을 알려 주는 코
function createPlayer(THREE) {
  const player = new THREE.Group();
  const body = new THREE.Group(); // 통통 튀는 움직임은 몸에만 준다
  player.add(body);

  const boxGeometry = new THREE.BoxGeometry(0.6, 0.9, 0.45);
  const box = new THREE.Mesh(
    boxGeometry,
    new THREE.MeshLambertMaterial({
      color: COLORS.body,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    }),
  );
  box.position.y = 0.46;
  box.add(
    new THREE.LineSegments(
      new THREE.EdgesGeometry(boxGeometry),
      new THREE.LineBasicMaterial({ color: COLORS.bodyLine }),
    ),
  );
  body.add(box);

  const nose = new THREE.Mesh(
    new THREE.ConeGeometry(0.1, 0.24, 4).rotateX(Math.PI / 2),
    new THREE.MeshLambertMaterial({ color: COLORS.nose, flatShading: true }),
  );
  nose.position.set(0, 0.62, 0.33);
  body.add(nose);

  for (const part of [box, nose]) {
    part.castShadow = true;
    part.receiveShadow = true;
  }

  return { player, body };
}

start().catch((error) => {
  console.error(error);
  document.querySelector('#help').hidden = true;
  document.querySelector('#error').textContent =
    '화면을 불러오지 못했습니다. 인터넷 연결을 확인한 뒤 새로고침해 주세요.';
});
