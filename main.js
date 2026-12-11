// 종이 산책 1단계: 평평한 종이 지형 위를 WASD나 터치로 걷기

const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.min.js';

// ── 조절하기 쉬운 값들 ─────────────────────────────
const COLORS = {
  background: '#e6dcc6',
  paper: '#fbf4e2',
  paperEdge: '#d9ccb0',
  fold: '#b3aea4',
  body: '#fffdf6',
  bodyLine: '#8a857c',
  nose: '#d9785f',
};
const PANEL_SIZE = 4; // 종이 면 한 칸의 크기
const COLUMNS = 6; // 가로 칸 수
const ROWS = 5; // 세로 칸 수
const WALK_SPEED = 4; // 1초에 움직이는 거리
const MAX_DRAG = 64; // 이만큼(px) 끌면 최고 속도
const EDGE_MARGIN = 0.5; // 종이 끝에서 멈추는 여유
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

  scene.add(createGround(THREE));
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
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const limitX = (COLUMNS * PANEL_SIZE) / 2 - EDGE_MARGIN;
  const limitZ = (ROWS * PANEL_SIZE) / 2 - EDGE_MARGIN;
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

    velocity.lerp(direction.multiplyScalar(WALK_SPEED), smoothing(12, delta));
    player.position.addScaledVector(velocity, delta);
    player.position.x = THREE.MathUtils.clamp(player.position.x, -limitX, limitX);
    player.position.z = THREE.MathUtils.clamp(player.position.z, -limitZ, limitZ);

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

// 종이 지형: 2단계에서 따로 접을 수 있도록 면을 한 칸씩 나눠 만든다
function createGround(THREE) {
  const ground = new THREE.Group();
  const paper = new THREE.MeshLambertMaterial({
    color: COLORS.paper,
    side: THREE.DoubleSide,
    // 면을 살짝 뒤로 밀어, 겹쳐 있는 접힌 선이 깜빡이지 않게 한다
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  const solidLine = new THREE.LineBasicMaterial({ color: COLORS.fold });
  const dashedLine = new THREE.LineDashedMaterial({
    color: COLORS.fold,
    dashSize: 0.16,
    gapSize: 0.12,
  });

  const half = PANEL_SIZE / 2;
  const panelGeometry = new THREE.PlaneGeometry(PANEL_SIZE, PANEL_SIZE).rotateX(-Math.PI / 2);
  const outlineGeometry = new THREE.EdgesGeometry(panelGeometry);

  for (let row = 0; row < ROWS; row++) {
    for (let column = 0; column < COLUMNS; column++) {
      const panel = new THREE.Mesh(panelGeometry, paper);
      panel.position.set(
        (column - (COLUMNS - 1) / 2) * PANEL_SIZE,
        0,
        (row - (ROWS - 1) / 2) * PANEL_SIZE,
      );
      panel.add(new THREE.LineSegments(outlineGeometry, solidLine));

      // 대각선 점선: 칸마다 방향을 번갈아 종이접기 도면처럼 보이게 한다
      const slant = (row + column) % 2 === 0 ? 1 : -1;
      const diagonal = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(-half, 0, -half * slant),
          new THREE.Vector3(half, 0, half * slant),
        ]),
        dashedLine,
      );
      diagonal.computeLineDistances();
      panel.add(diagonal);
      ground.add(panel);
    }
  }

  // 종이 두께
  const thickness = 0.12;
  const slab = new THREE.Mesh(
    new THREE.BoxGeometry(COLUMNS * PANEL_SIZE, thickness, ROWS * PANEL_SIZE),
    new THREE.MeshLambertMaterial({
      color: COLORS.paperEdge,
      // 바닥 면과 똑같이 밀어야 멀리서 이 판이 바닥을 뚫고 보이지 않는다
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    }),
  );
  slab.position.y = -thickness / 2 - 0.02;
  ground.add(slab);

  return ground;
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
