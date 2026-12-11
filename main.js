// 종이 산책 2단계: 다가가면 펼쳐지는 종이 지형 위를 WASD나 터치로 걷기

const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.min.js';

// ── 조절하기 쉬운 값들 ─────────────────────────────
const COLORS = {
  background: '#e6dcc6',
  paper: '#fbf4e2',
  fold: '#b3aea4',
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
const SHADES = [1, 0.988, 0.976, 0.964]; // 칸마다 섞어 쓰는 옅은 명암
const WALK_SPEED = 4; // 1초에 움직이는 거리
const MAX_DRAG = 64; // 이만큼(px) 끌면 최고 속도
const CAMERA_OFFSET = [0, 5.5, 8]; // 캐릭터 기준 카메라 위치 (좌우, 높이, 뒤쪽)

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
  scene.background = new THREE.Color(COLORS.background);
  const camera = new THREE.PerspectiveCamera(45, 1, 1, 100);

  // 종이 면의 방향 차이만 은은하게 드러나는 빛 (실시간 그림자는 쓰지 않는다)
  scene.add(new THREE.HemisphereLight('#ffffff', '#e8dcc4', 2.2));
  const sun = new THREE.DirectionalLight('#ffffff', 1.1);
  sun.position.set(-4, 8, 5);
  scene.add(sun);

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const ground = createGround(THREE, reducedMotion);
  scene.add(ground.group);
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

    renderer.render(scene, camera);
  });
}

// 화면 주사율이 달라도 같은 느낌으로 따라가게 하는 비율
function smoothing(rate, delta) {
  return 1 - Math.exp(-rate * delta);
}

// 종이 지형: 캐릭터를 따라 칸을 미리 만들고, 다가가면 펼치고, 지나가면 접어서 지운다
//
// 칸 하나의 상태는 숫자 두 개로 나타낸다.
//   rise   0 = 바닥 아래에 숨음, 1 = 접힌 채 다 올라옴
//   unfold 0 = 수직으로 서 있음, 1 = 바닥에 펼쳐져 누움
// 목표만 바꾸면 값이 그쪽으로 움직이므로, 도중에 되돌아 걸어도 튀지 않고 이어진다.
function createGround(THREE, reducedMotion) {
  const group = new THREE.Group();
  const geometries = [createPanelGeometry(THREE, -1), createPanelGeometry(THREE, 1)];
  const papers = SHADES.map(
    (shade) =>
      new THREE.MeshLambertMaterial({
        color: new THREE.Color(COLORS.paper).multiplyScalar(shade),
        side: THREE.DoubleSide,
        // 면을 살짝 뒤로 밀어, 겹쳐 있는 접힌 선이 깜빡이지 않게 한다
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
      }),
  );
  const foldLine = new THREE.LineBasicMaterial({ color: COLORS.fold });

  const cells = new Map(); // 지금 화면에 있는 칸
  const pool = []; // 쉬는 칸. 걷는 중에 새로 만들지 않고 여기서 꺼내 쓴다

  function createCell() {
    const mesh = new THREE.Mesh(geometries[0].surface, papers[0]);
    mesh.rotation.order = 'YXZ'; // 접는 선의 방향을 먼저 맞춘 뒤 그 선을 축으로 세운다
    const lines = new THREE.LineSegments(geometries[0].lines, foldLine);
    mesh.add(lines);
    mesh.visible = false;
    group.add(mesh);
    return { mesh, lines, column: 0, row: 0, opened: false, rise: 0, unfold: 0, delay: 0 };
  }
  const largestArea = (CELLS_AHEAD * 2 + 1) ** 2;
  for (let i = 0; i < largestArea; i++) pool.push(createCell());

  const centerX = (column) => (column + 0.5) * PANEL_SIZE;
  const centerZ = (row) => row * PANEL_SIZE;
  const keyOf = (column, row) => column * 2 ** 21 + row;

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
    // 90° 돌린 칸은 대각선도 같이 돌아가므로 반대 모양을 써서 무늬를 유지한다
    const slant = (cell.column + cell.row) % 2 !== 0;
    const geometry = geometries[slant !== alongX ? 1 : 0];
    cell.mesh.geometry = geometry.surface;
    cell.lines.geometry = geometry.lines;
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
    cell.mesh.material = papers[Math.floor(random * papers.length)];
    placeHinge(cell, x, z);
    cells.set(keyOf(column, row), cell);
    return cell;
  }

  function applyPose(cell) {
    const { mesh, rise } = cell;
    const eased = cell.unfold * cell.unfold * (3 - 2 * cell.unfold);
    mesh.visible = rise > 0;
    mesh.rotation.x = (1 - eased) * (Math.PI / 2);
    mesh.scale.z = Math.max(rise * (2 - rise), 0.001);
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

  return { group, turnToward, update };
}

// 칸 하나의 종이 면과 접힌 선. 접는 선이 원점에 오고 종이는 -z 쪽으로 뻗는다.
function createPanelGeometry(THREE, slant) {
  const half = PANEL_SIZE / 2;
  const surface = new THREE.PlaneGeometry(PANEL_SIZE, PANEL_SIZE)
    .rotateX(-Math.PI / 2)
    .translate(0, 0, -half);

  const points = [];
  const addLine = (x1, z1, x2, z2) => points.push(x1, 0, z1 - half, x2, 0, z2 - half);
  addLine(-half, -half, half, -half);
  addLine(half, -half, half, half);
  addLine(half, half, -half, half);
  addLine(-half, half, -half, -half);

  // 대각선 점선: 테두리와 한 번에 그리도록 짧은 선들로 미리 나눠 둔다
  const dash = 0.16;
  const gap = 0.12;
  const length = PANEL_SIZE * Math.SQRT2;
  for (let at = 0; at < length; at += dash + gap) {
    const from = (at / length) * PANEL_SIZE - half;
    const to = (Math.min(at + dash, length) / length) * PANEL_SIZE - half;
    addLine(from, from * slant, to, to * slant);
  }
  const lines = new THREE.BufferGeometry();
  lines.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  return { surface, lines };
}

// 칸 위치로 정해지는 0~1 사이 값. 같은 자리로 돌아오면 명암도 그대로다.
function cellRandom(column, row) {
  let hash = Math.imul(column, 374761393) + Math.imul(row, 668265263);
  hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
  return ((hash ^ (hash >>> 16)) >>> 0) / 2 ** 32;
}

// 캐릭터: 종이 상자 몸통 + 앞쪽을 알려 주는 코 + 발밑의 옅은 얼룩
function createPlayer(THREE) {
  const player = new THREE.Group();
  const body = new THREE.Group(); // 통통 튈 때 얼룩은 바닥에 남도록 몸만 묶는다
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

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.46, 32).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      color: '#6b604c',
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    }),
  );
  shadow.position.y = 0.01;
  player.add(shadow);

  return { player, body };
}

start().catch((error) => {
  console.error(error);
  document.querySelector('#help').hidden = true;
  document.querySelector('#error').textContent =
    '화면을 불러오지 못했습니다. 인터넷 연결을 확인한 뒤 새로고침해 주세요.';
});
