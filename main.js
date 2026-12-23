// 종이 산책 3단계: 테마·동물·낮밤이 있는, 다가가면 펼쳐지는 종이 지형 걷기

const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.min.js';

// ── 조절하기 쉬운 값들 ─────────────────────────────
const COLORS = {
  penguin: '#3a4b74', // 주인공 펭귄의 남색 종이
  penguinFold: '#2a3759', // 접혀 들어간 면. 이웃한 남색 면과 구별되게 조금 진하다
  penguinCream: '#f6f0e4',
  penguinBeak: '#f7a823', // 부리와 발
  penguinBeakFold: '#e98a1c',
  penguinInk: '#15151a', // 눈
  path: '#a9604a', // 붉은 화산송이 흙길
  pathDark: '#7f4534',
};
const PANEL_SIZE = 4; // 종이 면 한 칸의 크기
const CELLS_AHEAD = 5; // 걷는 방향 앞쪽으로 미리 만들어 둘 칸 수
const CELLS_BEHIND = 2; // 뒤로 이만큼 넘어간 칸은 접어서 지운다
const CELLS_SIDE = 4; // 걷는 방향의 양옆으로 유지할 칸 수
const OPEN_DISTANCE = 8; // 칸의 가장자리가 이 거리 안에 들어오면 펼친다
const UNFOLD_TIME = 0.5; // 세워진 칸이 펼쳐져 눕는 시간(초)
const RISE_TIME = 0.3; // 새 칸이 바닥에서 접힌 채 올라오는 시간(초)
const EDGE_TONE = 0.36; // 바위·얼음·피라미드 모서리 선의 밝기 (그 면의 색의 몇 배인지)
const GRAIN_PIXELS = 256; // 종이 결 그림과 흙 그림의 크기
const GRAIN_SIZE = 2; // 종이 결 그림 한 장이 소품에서 덮는 거리
const GRAIN_FIBERS = 170; // 종이 결 그림 한 장에 그리는 섬유 가닥 수
const SNOW_DETAIL = 5; // 눈사람의 눈덩이를 얼마나 잘게 나눌지 (클수록 동그랗다)
const ROUND_SIDES = 28; // 둥근 기둥·원뿔의 둘레를 몇 면으로 나눌지
const SHADOW_PIXELS = 1024; // 그림자 그림의 크기. 폰이 버거우면 512로 낮춘다
const SHADOW_STRENGTH = 0.85; // 그림자의 진하기 (0 = 없음, 1 = 햇빛이 완전히 가려짐)
const STAND_TIME = 0.6; // 소품 하나가 누운 채로 있다가 일어서서 자리 잡는 시간(초)
const SMALL_DELAY = 0.35; // 큰 소품이 일어나기 시작하고 이만큼 뒤에 작은 소품이 일어난다(초)
const STAND_SPREAD = 0.15; // 같은 크기끼리도 이만큼까지 시차를 둔다(초)
const STAND_TOTAL = SMALL_DELAY + STAND_SPREAD + STAND_TIME; // 칸 하나의 소품이 모두 서는 시간(초)
const KNIT_PIXELS = 64; // 뜨개 코 그림의 한 변(픽셀)
const STITCH = 0.075; // 뜨개 코 하나의 크기
const SNOW_AMOUNT = 35; // 눈이 빽빽한 정도 (폰 화면에서는 이 값의 12배쯤 되는 눈송이가 떠 있다). 버거우면 줄인다
const SNOW_SPEED = 0.85; // 눈송이가 1초에 떨어지는 거리
const SNOW_SIZE = 0.036; // 눈송이의 평균 반지름
const THEME_CELLS = 10; // 이만큼 걸어가면 다음 테마로 바뀐다
const BLEND_CELLS = 3; // 바뀌기 직전, 두 테마가 섞이는 칸 수
const THEME_STEPS = BLEND_CELLS + 1; // 테마 하나가 갖는 색 단계 (본래 색 + 섞인 색)
const ITEMS_PER_CELL = 12; // 한 칸에 놓을 수 있는 소품의 최대 수
const START_CLEARANCE = 2.6; // 출발점에서 이 거리 안에는 큰 소품을 두지 않는다
const PATH_WIDTH = 0.85; // 숲 오솔길 폭의 절반
const PATH_SPACING = 28; // 옆 오솔길까지의 거리. 숲 어디로 들어가도 길이 멀지 않게 한다
const DAY_SECONDS = 180; // 아침→낮→노을→밤 한 바퀴에 걸리는 시간(초)
const WALK_SPEED = 4; // 1초에 움직이는 거리
const PLAYER_RADIUS = 0.34; // 부딪힘을 판정할 때 캐릭터를 둥글게 본 반지름
const SIDESTEP = 0.5; // 정면으로 부딪혔을 때 옆으로 비켜 가는 세기 (0 = 그대로 멈춤)
const MAX_DRAG = 64; // 이만큼(px) 끌면 최고 속도
const CAMERA_OFFSET = [0, 4.22, 8.8]; // 캐릭터 기준 카메라 위치 (좌우, 높이, 뒤쪽). 높이를 낮추면 캐릭터가 화면 위로 간다
const CAMERA_FOV = 52; // 위아래로 보이는 각도
const CAMERA_LOOK = 1.75; // 카메라가 바라보는 높이. 클수록 하늘이 넓어지고 캐릭터가 화면 아래로 간다
const SUN_RISE = -0.12; // 해가 뜨는 때와 지는 때 (하루를 0~1로 본 값, 0 = 아침)
const SUN_SET = 0.62;

// 출발점에서 멀어질수록 이 순서로 바뀌고, 끝나면 처음으로 돌아간다.
//   soil   바닥의 두 가지 색. 얼룩처럼 부드럽게 섞인다
//   haze   먼 곳이 하늘색에 잠기는 정도
//   hills  먼 산의 색(color), 능선의 둥근 정도(round, 0 = 뾰족), 눈 덮인 정도(snow)
//   large  부딪히는 큰 소품. 한 칸의 네 자리 중 fill 비율만큼 채운다
//   small  밟고 지나가는 작은 소품. 한 칸에 sprinkle개까지 흩뿌린다
// 소품 이름은 createModels()에 있는 모양 이름이고, 여러 번 적으면 그만큼 자주 나온다.
const THEMES = [
  {
    name: '사막',
    soil: ['#f0d6a6', '#e2bb82'],
    sky: '#f6cd97',
    haze: 0.032,
    hills: { color: '#c98a58', round: 0.8, snow: 0 },
    large: ['saguaro', 'saguaro', 'barrel', 'barrel', 'prickly', 'prickly', 'rock', 'dune'],
    fill: 0.5,
    small: ['pebbles'],
    sprinkle: 3,
    animals: ['fox'],
    animalChance: 0.16,
  },
  {
    name: '눈밭',
    soil: ['#f6f9fc', '#dde8f1'],
    sky: '#b9d6ec',
    haze: 0.032,
    hills: { color: '#7fa3c4', round: 0, snow: 1 },
    large: ['snowPine', 'snowPine', 'snowman', 'ice'],
    fill: 0.56,
    small: ['snowMound'],
    sprinkle: 2,
    animals: ['deer'],
    animalChance: 0.18,
  },
  {
    name: '꽃밭',
    soil: ['#d3dfa0', '#b5cb80'],
    sky: '#f5c6d3',
    haze: 0.032,
    hills: { color: '#8fb57c', round: 1, snow: 0 },
    large: ['bush'],
    fill: 0.32,
    small: ['daisy', 'daisy', 'tulip', 'tulip', 'grass', 'grass', 'grass'],
    sprinkle: 8,
    animals: [],
    animalChance: 0,
  },
  {
    name: '사려니숲',
    soil: ['#a3b163', '#788a42'],
    sky: '#cfd9a4',
    haze: 0.043,
    hills: { color: '#557f55', round: 0.4, snow: 0 },
    large: ['cedar', 'cedar', 'cedar', 'cedar', 'pine', 'pine', 'mossRock'],
    fill: 1,
    small: ['fern', 'fern', 'fern', 'fern', 'fern', 'grass', 'grass', 'grass', 'pebbles', 'mushroom', 'stump'],
    sprinkle: 8,
    animals: ['bear', 'rabbit', 'deer'],
    animalChance: 0.3,
  },
];
const SNOWFIELD = 1; // 눈이 내리는 테마의 번호
const FOREST = 3; // 오솔길과 햇살이 있는 테마의 번호

const FLAT_SHAPES = new Set(['saguaro', 'prickly', 'snowman']);

// 부딪히는 소품과 동물의 충돌 원 [x, z, 반지름]. 캐릭터 키 높이까지의 모양에 맞춘 값이다.
// 여기에 없는 것(풀, 고사리, 꽃, 자갈, 버섯, 낮은 그루터기)은 그냥 지나갈 수 있다.
const COLLIDERS = {
  saguaro: [0, 0, 0.48],
  barrel: [0, 0, 0.43],
  prickly: [0, 0, 0.46],
  rock: [0.1, 0.06, 0.47],
  dune: [0, 0, 0.45],
  snowPine: [0, 0, 0.5],
  snowman: [0, 0, 0.32],
  ice: [0.12, 0.04, 0.3],
  bush: [0, 0, 0.4],
  cedar: [0, 0, 0.3],
  pine: [0, 0, 0.5],
  mossRock: [0, 0, 0.47],
  bear: [0, 0.08, 0.47],
  rabbit: [0, 0, 0.34],
  deer: [0, 0.03, 0.42],
  fox: [0, 0, 0.56],
};

// 하루의 네 때.
//   sky, skyMix   지평선의 색. 테마의 하늘색에 sky를 skyMix만큼 섞는다
//   top, topMix   높은 하늘의 색. 같은 방식으로 섞는다
//   disk          해나 달, 그 둘레 빛무리의 색
//   hills         먼 산에 입히는 빛깔
//   stars         별이 보이는 정도
//   shafts        숲에 빛줄기가 보이는 정도
const DAY_PHASES = [
  {
    name: '아침',
    sky: '#ffe0c2', skyMix: 0.5,
    top: '#9cc9ea', topMix: 0.8, disk: '#ffe2a6', hills: '#fff0e2', stars: 0, shafts: 0,
    light: '#fff3e4', lightPower: 1.84, sun: '#ffe3c0', sunPower: 1.52, line: '#ffffff',
  },
  {
    name: '낮',
    sky: '#ffffff', skyMix: 0,
    top: '#6db4e4', topMix: 0.85, disk: '#fff6d2', hills: '#ffffff', stars: 0, shafts: 1,
    light: '#ffffff', lightPower: 1.93, sun: '#ffffff', sunPower: 1.6, line: '#ffffff',
  },
  {
    name: '노을',
    sky: '#f0926c', skyMix: 0.65,
    top: '#7a6fb0', topMix: 0.85, disk: '#ffb469', hills: '#d99a92', stars: 0, shafts: 0,
    light: '#ffdcc6', lightPower: 1.63, sun: '#ffab76', sunPower: 1.6, line: '#f3dccf',
  },
  {
    name: '밤',
    sky: '#3f4d78', skyMix: 0.8,
    top: '#141c46', topMix: 0.94, disk: '#fbf3d6', hills: '#4b5a94', stars: 1, shafts: 0,
    light: '#ccd6f6', lightPower: 1.69, sun: '#a3b4ea', sunPower: 0.65, line: '#a3abc8',
  },
];

// 키보드의 물리적 위치(code)를 쓰므로 한글 입력 상태에서도 동작한다
const KEY_DIRECTIONS = {
  KeyW: [0, -1],
  KeyS: [0, 1],
  KeyA: [-1, 0],
  KeyD: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
};

// ── 놀이: 까마귀를 피해 산 정상까지 ──
const GOAL_X = 0; // 산 정상 골인 지점. 출발점에서 앞(화면 위)으로 45칸
const GOAL_Z = -45 * PANEL_SIZE;
const GOAL_REACH = 3.3; // 산 정상의 가운데에서 이 거리 안에 들어오면 도착
const GOAL_CLEARANCE = 6.5; // 산 정상 둘레에는 큰 소품과 동물을 두지 않는다
const SUMMIT_POPUP = 40; // 이 거리 안에 들어오면 산 정상이 팝업북처럼 일어선다
const VILLAIN_DELAY = 3; // 출발하고 이만큼(초) 뒤에 까마귀가 나타난다
const VILLAIN_SPEED = WALK_SPEED * 0.72; // 까마귀는 주인공의 72% 빠르기로 쫓아온다
const VILLAIN_SPAWN = 7; // 까마귀가 나타나는 자리 (주인공 뒤쪽으로 이만큼)
const VILLAIN_CATCH = 0.7; // 까마귀와 주인공의 거리가 이보다 가까우면 잡힌다
const VILLAIN_WARN = 7; // 까마귀가 이 거리 안에 들어오면 화면 가장자리가 붉어진다
const VILLAIN_LEASH = 12; // 까마귀가 뒤에서 이보다 멀어지면 화면 밖 가까운 곳으로 다시 데려온다

async function start() {
  const THREE = await import(THREE_URL);

  const canvas = document.querySelector('#scene');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 1, 100);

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
  const soil = createSoilTexture(THREE);
  soil.anisotropy = Math.min(2, grain.anisotropy);
  // 바닥·나무·빛줄기가 함께 보는 값
  const atmosphere = {
    sunbeam: { value: 0 }, // 숲 바닥에 햇살 조각이 드는 정도
    shafts: 0, // 숲에 빛줄기가 비끼는 정도. 낮에만 0보다 크다
    snowing: { value: 0 }, // 눈이 내리는 정도
    snowTint: { value: new THREE.Color() }, // 하루의 때에 맞춘 눈송이의 색
    sway: { value: 0 }, // 햇살 조각의 흔들림
    playerView: { value: new THREE.Vector3() }, // 카메라에서 본 캐릭터의 위치
  };
  const ground = createGround(THREE, { reducedMotion, grain, soil, atmosphere });
  scene.add(ground.group);
  const { lineMaterial } = ground;
  const backdrop = createBackdrop(THREE, grain);
  scene.add(backdrop.mesh);
  const sky = createSky(THREE, { scene, light, sun, atmosphere, reducedMotion, lineMaterial, backdrop });
  const sunbeams = createSunbeams(THREE, atmosphere);
  scene.add(sunbeams.beams);
  const snowfall = createSnowfall(THREE, { scene, atmosphere, backdrop, reducedMotion });
  scene.add(snowfall.flakes);
  const kit = createPaperKit(THREE, grain); // 주인공·까마귀·산 정상이 함께 쓰는 종이 재질과 접는 방법
  const { player, update: movePlayer, choose: chooseHero } = createPlayer(THREE, { grain, reducedMotion, kit });
  scene.add(player);
  const villain = createVillain(THREE, kit);
  villain.group.visible = false;
  scene.add(villain.group);
  const summit = createSummit(THREE, kit);
  summit.group.position.set(GOAL_X, 0, GOAL_Z);
  scene.add(summit.group);
  const confetti = createConfetti(THREE);
  scene.add(confetti.mesh);
  const footsteps = createFootsteps({ toggle: document.querySelector('#sound') });

  // ── 놀이의 진행 ──
  // ready = 첫 주인공을 고르기 전, playing = 걷는 중, caught = 까마귀에게 잡힘, won = 산 정상 도착
  let phase = 'ready';
  let hero = localStorage.getItem('paperfold-hero');
  if (!(hero in HEROES)) hero = 'penguin';
  chooseHero(hero);
  let villainClock = 0; // 출발하고 흐른 시간. VILLAIN_DELAY를 넘으면 까마귀가 나타난다
  const villainVelocity = new THREE.Vector3();
  const villainLast = new THREE.Vector3(); // 지난 프레임의 까마귀 자리. 막혔는지 알아보는 데 쓴다
  let villainStuck = 0; // 쫓아가려는데 거의 못 움직인 시간
  let detourTime = 0; // 막혀서 옆으로 돌아가는 남은 시간
  let detourSide = 1;
  let celebrate = 0; // 도착하고 축하 창이 뜨기까지 남은 시간

  const hud = createHud({
    onOpen() {
      // 창이 떠 있는 동안 눌려 있던 키나 손가락 때문에 혼자 걷지 않게 한다
      pressed.clear();
      resetDrag();
    },
    onPick(kind) {
      hero = kind in HEROES ? kind : 'penguin';
      chooseHero(hero);
      hud.setHero(hero);
      localStorage.setItem('paperfold-hero', hero);
      // 걷던 중에 바꾸면 그 자리에서 이어 걷고, 처음이거나 끝난 뒤라면 출발점에서 새로 시작한다
      if (phase !== 'playing') restart();
    },
    onAgain: restart,
  });
  hud.setHero(hero);

  function restart() {
    player.position.set(0, 0, 0);
    player.rotation.y = 0;
    velocity.set(0, 0, 0);
    cameraFocus.copy(player.position);
    villain.group.visible = false;
    villainVelocity.set(0, 0, 0);
    villainClock = 0;
    villainStuck = 0;
    detourTime = 0;
    celebrate = 0;
    confetti.clear();
    phase = 'playing';
  }

  // 까마귀가 주인공을 향해 통통 뛰어간다. 나무나 바위에 막히면 잠깐 옆으로 돌아서 비켜 간다.
  function chase(delta, still) {
    const at = villain.group.position;
    if (!villain.group.visible) {
      villainClock += delta;
      if (villainClock < VILLAIN_DELAY) return Infinity;
      // 주인공 뒤쪽(화면 아래 바깥)에서 나타난다
      at.set(player.position.x, 0, player.position.z + VILLAIN_SPAWN);
      villain.group.rotation.y = Math.PI;
      villainVelocity.set(0, 0, 0);
      villain.group.visible = true;
    }
    let dx = player.position.x - at.x;
    let dz = player.position.z - at.z;
    let distance = Math.hypot(dx, dz);
    // 뒤에 너무 처지면 화면 밖 가까운 곳으로 다시 데려와, 멈춰 서면 언제든 따라잡히게 한다
    if (distance > VILLAIN_LEASH && (at.z > player.position.z || distance > VILLAIN_LEASH * 2)) {
      at.set(player.position.x, 0, player.position.z + VILLAIN_SPAWN + 2);
      villainVelocity.set(0, 0, 0);
      dx = player.position.x - at.x;
      dz = player.position.z - at.z;
      distance = Math.hypot(dx, dz);
    }
    if (distance < 0.001) return 0;

    // 가려는 방향. 막혀 있으면 한쪽으로 크게 꺾어 돌아간다
    let wantX = dx / distance;
    let wantZ = dz / distance;
    if (detourTime > 0) {
      detourTime -= delta;
      const cos = Math.cos(1.2 * detourSide);
      const sin = Math.sin(1.2 * detourSide);
      [wantX, wantZ] = [wantX * cos - wantZ * sin, wantX * sin + wantZ * cos];
    }
    villainLast.copy(at);
    villainVelocity.x += (wantX * VILLAIN_SPEED - villainVelocity.x) * smoothing(8, delta);
    villainVelocity.z += (wantZ * VILLAIN_SPEED - villainVelocity.z) * smoothing(8, delta);
    at.addScaledVector(villainVelocity, delta);
    ground.collide(at, villainVelocity);
    const moved = at.distanceTo(villainLast);
    villainStuck = moved < VILLAIN_SPEED * delta * 0.35 ? villainStuck + delta : Math.max(villainStuck - delta, 0);
    if (villainStuck > 0.3 && detourTime <= 0) {
      villainStuck = 0;
      detourTime = 0.9;
      detourSide = Math.random() < 0.5 ? -1 : 1;
    }
    // 가는 쪽을 바라본다
    if (villainVelocity.lengthSq() > 0.01) {
      const turn = Math.atan2(villainVelocity.x, villainVelocity.z) - villain.group.rotation.y;
      villain.group.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * smoothing(10, delta);
    }
    villain.update(true, delta, still);
    return Math.hypot(player.position.x - at.x, player.position.z - at.z);
  }

  // ── 키 입력 ──
  const pressed = new Set();
  window.addEventListener('keydown', (event) => {
    // Ctrl+S 같은 브라우저 단축키는 건드리지 않는다
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    // 창이 떠 있을 때는 방향키가 카드 고르기에 쓰이도록 건드리지 않는다
    if (!(event.code in KEY_DIRECTIONS) || phase !== 'playing' || hud.busy()) return;
    pressed.add(event.code);
    if (event.code.startsWith('Arrow')) event.preventDefault();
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
    backdrop.fit(camera);
    snowfall.fit(camera);
  }
  window.addEventListener('resize', resize);
  resize();

  // 처음 나타나는 순간에 멈칫하지 않도록, 모든 모형을 시작할 때 한 번씩 그려 미리 준비시킨다.
  // 바로 뒤에 첫 화면을 다시 그리므로 이 그림은 보이지 않는다.
  ground.warmUp();
  sunbeams.beams.visible = true;
  snowfall.flakes.visible = true;
  renderer.render(scene, camera);
  ground.draw(camera, player.position.z);
  renderer.render(scene, camera);

  // ── 매 프레임 갱신 ──
  const cameraOffset = new THREE.Vector3(...CAMERA_OFFSET);
  const cameraFocus = player.position.clone(); // 카메라가 바라보는 지점
  const direction = new THREE.Vector3();
  const velocity = new THREE.Vector3();
  const goalStart = Math.hypot(GOAL_X, GOAL_Z) - GOAL_REACH; // 출발점에서 도착까지 걸어야 하는 거리
  let help = document.querySelector('#help');
  let walkedFor = 0;
  let lastTime;
  hud.openPick(hero);

  renderer.setAnimationLoop((now) => {
    // 탭을 오래 떠났다 돌아와도 순간이동하지 않도록 시간 간격을 제한한다
    const delta = Math.min((now - (lastTime ?? now)) / 1000, 0.05);
    lastTime = now;

    const still = reducedMotion.matches;
    const playing = phase === 'playing' && !hud.busy();
    direction.set(0, 0, 0);
    if (!playing) {
      pressed.clear();
      resetDrag();
    }
    for (const code of pressed) {
      direction.x += KEY_DIRECTIONS[code][0];
      direction.z += KEY_DIRECTIONS[code][1];
    }
    direction.normalize(); // 대각선이 더 빨라지지 않게 한다
    direction.x += drag.x;
    direction.z += drag.z;
    direction.clampLength(0, 1); // 키보드와 터치를 함께 써도 최고 속도를 넘지 않는다
    const walking = direction.lengthSq() > 0;
    // 조작 안내는 처음 몇 걸음을 걷고 나면 치운다
    if (walking && help && (walkedFor += delta) > 1.5) {
      help.hidden = true;
      help = null;
    }

    if (walking) ground.turnToward(direction.x, direction.z, delta);
    velocity.lerp(direction.multiplyScalar(WALK_SPEED), smoothing(12, delta));
    player.position.addScaledVector(velocity, delta);
    ground.collide(player.position, velocity);

    ground.update(player.position.x, player.position.z, delta);
    sky.update(ground.themeStepAt(player.position.x, player.position.z), delta);

    if (walking) {
      const turn = Math.atan2(direction.x, direction.z) - player.rotation.y;
      // 항상 가까운 쪽으로 돌도록 각도를 -180°~180°로 맞춘다
      const shortestTurn = Math.atan2(Math.sin(turn), Math.cos(turn));
      player.rotation.y += shortestTurn * smoothing(12, delta);
    }

    const landed = movePlayer(walking, delta);
    if (landed) footsteps.step(landed, atmosphere.snowing.value);

    // 까마귀
    let danger = 0;
    if (playing) {
      const near = chase(delta, still);
      if (near < VILLAIN_CATCH) {
        phase = 'caught';
        hud.openCaught();
      }
      danger = Math.min(Math.max((VILLAIN_WARN - near) / (VILLAIN_WARN - VILLAIN_CATCH), 0), 1);
    } else if (villain.group.visible) {
      villain.update(false, delta, still);
    }
    const villainAt = villain.group.position;
    hud.setDanger(danger, villainAt.x - player.position.x, villainAt.z - player.position.z);

    // 산 정상
    const toGoalX = GOAL_X - player.position.x;
    const toGoalZ = GOAL_Z - player.position.z;
    const goalDistance = Math.hypot(toGoalX, toGoalZ);
    summit.update(goalDistance, delta, still);
    if (phase === 'playing' && goalDistance < GOAL_REACH) {
      phase = 'won';
      celebrate = 1;
      if (!still) confetti.burst(player.position.clone().setY(1.4));
    }
    if (celebrate > 0) {
      celebrate -= delta;
      if (celebrate <= 0 && phase === 'won') hud.openWon();
    }
    confetti.update(delta);
    const remaining = Math.max(goalDistance - GOAL_REACH, 0);
    hud.setGoal(Math.ceil(remaining / PANEL_SIZE), 1 - Math.min(remaining / goalStart, 1), Math.atan2(toGoalX, -toGoalZ));

    cameraFocus.lerp(player.position, smoothing(5, delta));
    camera.position.copy(cameraFocus).add(cameraOffset);
    camera.lookAt(cameraFocus.x, CAMERA_LOOK, cameraFocus.z);
    camera.updateMatrixWorld();
    atmosphere.playerView.value
      .set(player.position.x, 0.5, player.position.z)
      .applyMatrix4(camera.matrixWorldInverse);
    sunShadow.follow(player.position.x, player.position.z);
    sunbeams.update(player.position);
    snowfall.update(cameraFocus, delta);
    backdrop.follow(player.position.x);
    ground.draw(camera, player.position.z);

    renderer.render(scene, camera);
  });
}

// 화면 주사율이 달라도 같은 느낌으로 따라가게 하는 비율
function smoothing(rate, delta) {
  return 1 - Math.exp(-rate * delta);
}

// ── 화면 위 안내판과 창 ──
// 산 정상까지 남은 거리, 방향 나침반, 까마귀 경고, 주인공 고르기·잡힘·도착 창을 맡는다.
// 매 프레임 불리므로 값이 실제로 바뀌었을 때만 화면을 고친다.
function createHud({ onOpen, onPick, onAgain }) {
  const find = (selector) => document.querySelector(selector);
  const pick = find('#pick');
  const caught = find('#caught');
  const won = find('#won');
  const dialogs = [pick, caught, won];
  const heroButton = find('#hero-button');
  const heroEmoji = find('#hero-emoji');
  const goalCount = find('#goal-count');
  const goalProgress = find('#goal-progress');
  const compass = find('#compass');
  const danger = find('#danger');
  const dangerArrow = find('#danger-arrow');
  let current = 'penguin';

  const busy = () => dialogs.some((dialog) => dialog.open);
  function open(dialog) {
    if (busy()) return;
    dialog.returnValue = '';
    dialog.showModal();
    onOpen();
  }
  function openPick(kind) {
    const card = pick.querySelector(`input[value="${kind}"]`);
    if (card) card.checked = true;
    open(pick);
  }

  // Esc로 닫아도 그때 골라 둔 친구로 출발한다
  pick.addEventListener('close', () => {
    const kind = new FormData(pick.querySelector('form')).get('hero');
    pick.returnValue = '';
    onPick(kind ?? current);
  });
  caught.addEventListener('close', () => {
    caught.returnValue = '';
    onAgain();
  });
  won.addEventListener('close', () => {
    const choice = won.returnValue;
    won.returnValue = '';
    if (choice === 'pick') openPick(current);
    else onAgain();
  });
  heroButton.addEventListener('click', () => openPick(current));

  function setHero(kind) {
    current = kind;
    heroEmoji.textContent = HEROES[kind].emoji;
  }

  let shownCount = -1;
  let shownPercent = -1;
  let shownAngle = Infinity;
  function setGoal(cells, ratio, angle) {
    if (cells !== shownCount) {
      shownCount = cells;
      goalCount.textContent = cells;
    }
    const percent = Math.round(ratio * 100);
    if (percent !== shownPercent) {
      shownPercent = percent;
      goalProgress.value = percent;
    }
    if (Math.abs(angle - shownAngle) > 0.02) {
      shownAngle = angle;
      compass.style.rotate = `${angle}rad`;
    }
  }

  // level: 0 = 멀리 있음, 1 = 바로 뒤. (dx, dz): 주인공에서 본 까마귀의 방향.
  // 카메라가 돌지 않으므로 땅 위의 오른쪽(+x)은 화면 오른쪽, 뒤(+z)는 화면 아래다.
  let shownLevel = 0;
  function setDanger(level, dx, dz) {
    const rounded = Math.round(level * 50) / 50;
    if (rounded !== shownLevel) {
      shownLevel = rounded;
      danger.style.opacity = rounded;
      dangerArrow.hidden = rounded === 0;
    }
    if (rounded === 0) return;
    // 주인공이 서 있는 화면 위치에서 까마귀 쪽으로 곧게 나아가 화면 가장자리에 닿는 곳에 화살표를 둔다
    const length = Math.hypot(dx, dz) || 1;
    const x = dx / length;
    const y = dz / length;
    const { innerWidth: width, innerHeight: height } = window;
    const margin = 40;
    const originX = width * 0.5;
    const originY = height * 0.635;
    const reachX = x > 0 ? (width - margin - originX) / x : x < 0 ? (margin - originX) / x : Infinity;
    const reachY = y > 0 ? (height - margin - 24 - originY) / y : y < 0 ? (margin + 56 - originY) / y : Infinity;
    const reach = Math.min(reachX, reachY);
    dangerArrow.style.translate = `${originX + x * reach}px ${originY + y * reach}px`;
    dangerArrow.style.rotate = `${Math.atan2(y, x)}rad`;
  }

  return {
    busy,
    openPick,
    openCaught: () => open(caught),
    openWon: () => open(won),
    setHero,
    setGoal,
    setDanger,
  };
}

// 한지처럼 잔알갱이와 짧은 섬유가 섞인 결 그림. 하나만 만들어 바닥과 소품이 함께 쓴다.
// 거의 흰색이라, 곱해지면 종이색은 그대로이고 결만 옅게 남는다.
function createPaperGrain(THREE) {
  const size = GRAIN_PIXELS;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  // 그림을 그래픽 장치가 아닌 일반 메모리에 둔다.
  // 그래야 폰이 그래픽 장치를 껐다 켜도 그림이 지워져 소품이 검게 변하지 않는다.
  const context = canvas.getContext('2d', { willReadFrequently: true });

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

// 뜨개질한 코 하나를 담은 그림. 이어 붙이면 V자 코가 줄줄이 짜인 무늬가 된다.
// 밝을수록 볼록하다. 색(골은 어둡게)과 요철에 이 그림 한 장을 함께 쓴다.
function createKnitTexture(THREE) {
  const size = KNIT_PIXELS;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  // 종이 결처럼 일반 메모리에 두어, 그래픽 장치가 되살아난 뒤에도 남아 있게 한다
  const context = canvas.getContext('2d', { willReadFrequently: true });
  const image = context.createImageData(size, size);
  // 코 하나는 아래로 모이는 실 두 가닥이다. 이웃 코의 실이 넘어오는 것까지 함께 본다.
  const strand = (x, y, side) => {
    const cos = Math.cos(side * 0.42);
    const sin = Math.sin(side * 0.42);
    const along = (x * sin + y * cos) / 0.66;
    const across = (x * cos - y * sin) / 0.25;
    return Math.sqrt(Math.max(1 - along * along - across * across, 0));
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let height = 0;
      for (const shiftX of [-1, 0, 1]) {
        for (const shiftY of [-1, 0, 1]) {
          for (const side of [-1, 1]) {
            const atX = (x + 0.5) / size + shiftX - 0.5 - side * 0.25;
            const atY = 0.5 - (y + 0.5) / size + shiftY;
            height = Math.max(height, strand(atX, atY, side));
          }
        }
      }
      const value = 255 * (0.42 + 0.58 * height);
      image.data.set([value, value, value, 255], (y * size + x) * 4);
    }
  }
  context.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

// 흙·모래·이끼의 결 그림. 색이 아니라 세 가지 무늬를 빨강·초록·파랑 칸에 나눠 담는다.
//   빨강 = 고운 알갱이, 초록 = 구름처럼 큰 얼룩, 파랑 = 드문드문 박힌 부스러기
// 어느 방향으로 이어 붙여도 이음매가 없다.
function createSoilTexture(THREE) {
  const size = GRAIN_PIXELS;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  const image = context.createImageData(size, size);

  // 칸마다 정한 값을 부드럽게 이은 무늬. cells번 반복한 뒤 처음으로 돌아온다.
  const smoothNoise = (x, y, cells, salt) => {
    const px = (x / size) * cells;
    const py = (y / size) * cells;
    const x0 = Math.floor(px);
    const y0 = Math.floor(py);
    const ease = (t) => t * t * (3 - 2 * t);
    const tx = ease(px - x0);
    const ty = ease(py - y0);
    const at = (dx, dy) => cellRandom((x0 + dx) % cells, (y0 + dy) % cells, salt);
    const top = at(0, 0) + (at(1, 0) - at(0, 0)) * tx;
    const bottom = at(0, 1) + (at(1, 1) - at(0, 1)) * tx;
    return top + (bottom - top) * ty;
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const fine = cellRandom(x, y, 70) * 0.5 + smoothNoise(x, y, 64, 71) * 0.5;
      const broad =
        smoothNoise(x, y, 4, 72) * 0.5 + smoothNoise(x, y, 9, 73) * 0.3 + smoothNoise(x, y, 21, 74) * 0.2;
      image.data.set([fine * 255, broad * 255, 0, 255], (y * size + x) * 4);
    }
  }
  // 부스러기는 크기가 다른 둥근 점으로 찍는다. 가장자리를 넘는 점은 반대편에 이어 찍는다.
  for (let i = 0; i < 260; i++) {
    const centerX = cellRandom(i, 0, 75) * size;
    const centerY = cellRandom(i, 1, 75) * size;
    const radius = 0.8 + cellRandom(i, 2, 75) ** 3 * 2.6;
    const reach = Math.ceil(radius);
    for (let dy = -reach; dy <= reach; dy++) {
      for (let dx = -reach; dx <= reach; dx++) {
        const strength = Math.min(Math.max(radius - Math.hypot(dx, dy), 0), 1);
        const x = (Math.round(centerX) + dx + size) % size;
        const y = (Math.round(centerY) + dy + size) % size;
        const index = (y * size + x) * 4 + 2;
        image.data[index] = Math.max(image.data[index], strength * 255);
      }
    }
  }
  context.putImageData(image, 0, 0);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

// 오솔길의 굽이. 같은 식을 바닥을 칠할 때(PATH_GLSL)와 소품을 놓을 때 함께 쓴다.
// 숲으로 들어온 방향(앞뒤 또는 좌우)을 따라 길이 이어진다.
function pathDistance(x, z) {
  const sideways = Math.abs(x) > Math.abs(z);
  const along = sideways ? x : z;
  const across = sideways ? z : x;
  const bend = 1.9 * Math.sin(along * 0.17) + 0.8 * Math.sin(along * 0.39 + 1.3);
  const slope = 0.323 * Math.cos(along * 0.17) + 0.312 * Math.cos(along * 0.39 + 1.3);
  const offset = across - bend;
  const nearest = offset - PATH_SPACING * Math.round(offset / PATH_SPACING);
  return Math.abs(nearest) / Math.hypot(1, slope);
}
const PATH_GLSL = `
  float pathDistance(vec2 spot) {
    vec2 p = abs(spot.x) > abs(spot.y) ? spot.yx : spot;
    float bend = 1.9 * sin(p.y * 0.17) + 0.8 * sin(p.y * 0.39 + 1.3);
    float slope = 0.323 * cos(p.y * 0.17) + 0.312 * cos(p.y * 0.39 + 1.3);
    float offset = p.x - bend;
    offset -= ${PATH_SPACING.toFixed(1)} * floor(offset / ${PATH_SPACING.toFixed(1)} + 0.5);
    return abs(offset) / sqrt(1.0 + slope * slope);
  }`;

// 바닥 재질: 칸마다 색을 정하지 않고 땅 위의 위치로 색을 계산한다.
// 그래서 칸이 몇 개로 나뉘어 있든 경계 없이 하나의 땅으로 이어진다.
function createGroundMaterial(THREE, soil, atmosphere) {
  const material = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  const colorsOf = (index) => THEMES.map((theme) => new THREE.Color(theme.soil[index]));
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      soil: { value: soil },
      soilLight: { value: colorsOf(0) },
      soilDark: { value: colorsOf(1) },
      pathLight: { value: new THREE.Color(COLORS.path) },
      pathDark: { value: new THREE.Color(COLORS.pathDark) },
      sunbeam: atmosphere.sunbeam,
      sway: atmosphere.sway,
    });
    // spot은 칸이 접혀 서 있을 때도, 펼쳤을 때 놓일 땅 위의 위치를 가리킨다
    shader.vertexShader = `
      attribute vec4 hinge;
      varying vec2 spot;
      varying vec4 sheet;
      ${shader.vertexShader}`.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      spot = hinge.xy + vec2(
        position.x * hinge.z + position.z * hinge.w,
        position.z * hinge.z - position.x * hinge.w
      );
      // 접힌 종이의 윗선을 오리는 데 쓰는 값:
      // 접는 선에서 떨어진 비율, 서 있는 정도(0 = 누움, 1 = 수직), 접는 선을 따라 잰 위치, 줄 번호
      vec2 foot = hinge.xy + vec2(position.x * hinge.z, -position.x * hinge.w);
      vec2 axis = abs(hinge.zw);
      sheet = vec4(
        -position.z / ${PANEL_SIZE.toFixed(1)},
        -instanceMatrix[2].y / length(instanceMatrix[2].xyz),
        dot(foot, axis),
        dot(foot, axis.yx) / ${PANEL_SIZE.toFixed(1)}
      );`,
    );
    shader.fragmentShader = `
      uniform sampler2D soil;
      uniform vec3 soilLight[${THEMES.length}];
      uniform vec3 soilDark[${THEMES.length}];
      uniform vec3 pathLight;
      uniform vec3 pathDark;
      uniform float sunbeam;
      uniform float sway;
      varying vec2 spot;
      varying vec4 sheet;
      ${PATH_GLSL}
      ${shader.fragmentShader}`.replace(
      '#include <fog_fragment>',
      `
      // 서 있는 종이는 뒤로 갈수록 하늘색에 더 잠기게 해, 벽이 아니라 겹겹의 언덕으로 보이게 한다
      float sunk = sheet.y * (0.2 + 0.5 * smoothstep(17.0, 34.0, vFogDepth));
      gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, sunk);
      #include <fog_fragment>`,
    ).replace(
      '#include <map_fragment>',
      `
      // 접혀 서 있는 종이는 언덕 모양으로 오려 높이를 다르게 하고, 눕기 시작하면 온전한 네모로 돌아간다.
      // 이웃 칸과 같은 곡선을 나눠 쓰므로 언덕선이 칸 사이에서 끊기지 않는다.
      float standing = smoothstep(0.25, 0.9, sheet.y);
      float hill = 0.46
        + 0.2 * sin(sheet.z * 0.42 + sheet.w * 2.3)
        + 0.07 * sin(sheet.z * 0.95 + sheet.w * 4.1);
      float rim = mix(1.01, hill, standing);
      if (sheet.x > rim) discard;

      // 크기가 다른 얼룩을 겹쳐, 같은 무늬가 되풀이되는 것이 보이지 않게 한다
      float broad = texture2D(soil, spot * 0.061).g * 0.6 + texture2D(soil, spot.yx * 0.023 + 0.37).g * 0.4;
      vec3 close = texture2D(soil, spot * 0.31).rgb;
      float patches = smoothstep(0.36, 0.64, broad + (close.g - 0.5) * 0.3);

      // 출발점에서 떨어진 칸 수로 테마를 정하고, 경계는 얼룩을 따라 들쭉날쭉하게 섞는다
      float away = max(abs(spot.x / ${PANEL_SIZE.toFixed(1)} - 0.5), abs(spot.y / ${PANEL_SIZE.toFixed(1)})) + 0.5;
      away = max(away + (broad - 0.5) * 2.4, 0.0);
      float ring = floor(away / ${THEME_CELLS.toFixed(1)});
      float blend = smoothstep(${(THEME_CELLS - BLEND_CELLS).toFixed(1)}, ${THEME_CELLS.toFixed(1)}, away - ring * ${THEME_CELLS.toFixed(1)});
      int here = int(mod(ring, ${THEMES.length.toFixed(1)}));
      int next = int(mod(ring + 1.0, ${THEMES.length.toFixed(1)}));
      vec3 land = mix(
        mix(soilLight[here], soilDark[here], patches),
        mix(soilLight[next], soilDark[next], patches),
        blend
      );
      float forest = (here == ${FOREST} ? 1.0 - blend : 0.0) + (next == ${FOREST} ? blend : 0.0);

      // 붉은 흙길. 가장자리는 흙이 흩어진 것처럼 흐트러뜨린다
      float edge = pathDistance(spot) + (close.g - 0.5) * 0.55 + (close.r - 0.5) * 0.18;
      float onPath = (1.0 - smoothstep(${(PATH_WIDTH - 0.12).toFixed(2)}, ${(PATH_WIDTH + 0.1).toFixed(2)}, edge)) * smoothstep(0.3, 0.7, forest);
      vec3 trail = mix(pathLight, pathDark, smoothstep(0.35, 0.95, edge) * 0.55 + patches * 0.25);
      land = mix(land, trail, onPath);

      // 고운 알갱이와 부스러기
      land *= 0.91 + close.r * 0.18;
      land *= 1.0 - close.b * 0.2;

      // 나뭇잎 사이로 떨어진 햇살 조각
      float leaves = texture2D(soil, spot * 0.115 + vec2(sway, sway * 0.6)).g;
      land *= 1.0 + smoothstep(0.52, 0.68, leaves) * forest * sunbeam * 0.45;
      // 오려 낸 가장자리에 드러나는 밝은 종이 단면
      land = mix(land, vec3(1.0, 0.98, 0.93), standing * 0.55 * smoothstep(rim - 0.035, rim - 0.015, sheet.x));
      diffuseColor.rgb *= land;`,
    );
  };
  return material;
}

// 종이 지형: 캐릭터를 따라 칸을 미리 만들고, 다가가면 펼치고, 지나가면 접어서 지운다
//
// 칸 하나의 상태는 숫자 세 개로 나타낸다.
//   rise   0 = 바닥 아래에 숨음, 1 = 접힌 채 다 올라옴
//   unfold 0 = 수직으로 서 있음, 1 = 바닥에 펼쳐져 누움
//   stand  소품이 일어선 시간(초). 바닥이 다 펴진 뒤에 흐르고, 접을 때는 거꾸로 흐른다
// 목표만 바꾸면 값이 그쪽으로 움직이므로, 도중에 되돌아 걸어도 튀지 않고 이어진다.
//
// 칸과 소품은 위치(행렬)만 갖고 있고, 그리는 일은 종류마다 하나뿐인 모형이 맡는다.
// 매 프레임 draw()가 화면에 보이는 것의 위치를 모아 넘기면 종류마다 한 번에 그려진다.
function createGround(THREE, { reducedMotion, grain, soil, atmosphere }) {
  const group = new THREE.Group();
  const models = createModels(THREE, grain, atmosphere);
  for (const { all } of Object.values(models)) group.add(...all);

  // 칸의 종이 면. 접는 선이 원점에 오고 종이는 -z 쪽으로 뻗는다.
  // 아주 조금 크게 만들어, 칸 사이로 실금이 비치지 않게 한다.
  const panel = new THREE.PlaneGeometry(PANEL_SIZE + 0.01, PANEL_SIZE + 0.01)
    .rotateX(-Math.PI / 2)
    .translate(0, 0, -PANEL_SIZE / 2);
  const largestArea = (CELLS_AHEAD * 2 + 1) ** 2;
  const mostPanels = largestArea * 2; // 접혀 사라지는 칸까지 한꺼번에 보여도 넘치지 않을 개수
  const hinges = new THREE.InstancedBufferAttribute(new Float32Array(mostPanels * 4), 4);
  hinges.setUsage(THREE.DynamicDrawUsage);
  panel.setAttribute('hinge', hinges);
  const land = new THREE.InstancedMesh(
    panel,
    createGroundMaterial(THREE, soil, atmosphere),
    mostPanels,
  );
  land.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  land.frustumCulled = false;
  land.receiveShadow = true;
  group.add(land);

  const cells = new Map(); // 지금 화면에 있는 칸
  const pool = []; // 쉬는 칸. 걷는 중에 새로 만들지 않고 여기서 꺼내 쓴다

  // 소품 하나: x, z는 칸 한가운데 기준의 자리, shape는 제자리에 선 방향과 크기, world는 화면에 그릴 자세
  const createItem = () => ({
    model: null,
    x: 0,
    z: 0,
    delay: 0, // 바닥이 펴진 뒤 일어서기 시작할 때까지의 시간(초)
    shown: false,
    shape: new THREE.Matrix4(),
    world: new THREE.Matrix4(),
    tint: new THREE.Color(),
  });
  function createCell() {
    return {
      column: 0, row: 0, step: 0, opened: false, rise: 0, unfold: 0, stand: 0, delay: 0,
      hingeX: 0, hingeZ: 0, hingeYaw: 0,
      pose: new THREE.Matrix4(), // 종이 면의 자세
      items: Array.from({ length: ITEMS_PER_CELL }, createItem),
      itemCount: 0,
      colliders: [], // 땅 위 위치로 적은 충돌 원 [x, z, 반지름]
      // 동물의 상태만 따로 둔다. 나중에 움직임을 붙일 때는 이 값만 바꾸면 된다.
      animal: { kind: null, pose: 'standing', x: 0, z: 0, baseYaw: 0, yaw: 0, item: createItem() },
    };
  }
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
    cell.hingeX = centerX(cell.column) - (outX * PANEL_SIZE) / 2;
    cell.hingeZ = centerZ(cell.row) - (outZ * PANEL_SIZE) / 2;
    cell.hingeYaw = Math.atan2(-outX, -outZ);
  }

  // 소품 하나를 칸에 올린다. x, z는 칸 한가운데 기준이다.
  const position = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const upward = new THREE.Vector3(0, 1, 0);
  const origin = new THREE.Vector3();
  function addItem(cell, name, x, z, yaw, size, shade, delay) {
    if (cell.itemCount === ITEMS_PER_CELL) return;
    const item = cell.items[cell.itemCount++];
    item.model = models[name];
    item.x = x;
    item.z = z;
    item.delay = delay;
    item.shape.compose(origin, rotation.setFromAxisAngle(upward, yaw), scale.setScalar(size));
    // 같은 모형이라도 조금씩 다른 색조를 띠게 한다
    item.tint.setRGB(0.93 + shade * 0.1, 0.95 + shade * 0.05, 0.98 - shade * 0.08);
  }

  // 칸을 넷으로 나눈 자리. 이웃 칸의 자리와도 2씩 떨어져 있다.
  const spots = [[-1, -1], [1, -1], [-1, 1], [1, 1]];

  // 칸에 올릴 소품과 동물을 고른다
  function dressCell(cell) {
    const { column, row, animal } = cell;
    const random = (salt) => cellRandom(column, row, salt);
    const cellX = centerX(column);
    const cellZ = centerZ(row);
    // 섞이는 칸에서는 다음 테마의 소품이 점점 자주 나온다
    const mixed = (cell.step % THEME_STEPS) / THEME_STEPS;
    const current = Math.floor(cell.step / THEME_STEPS);
    const following = (current + 1) % THEMES.length;
    const themeFor = (salt) => THEMES[random(salt) < mixed ? following : current];
    const hasPath = current === FOREST || (mixed > 0 && following === FOREST);
    const offPath = (x, z, room) => !hasPath || pathDistance(cellX + x, cellZ + z) > PATH_WIDTH + room;
    cell.itemCount = 0;
    cell.colliders.length = 0;
    animal.kind = null;

    // 네 자리 중 하나에는 큰 소품 대신 동물이 설 수 있다
    const animalSpot = Math.floor(random(3) * 4);
    for (const [index, [spotX, spotZ]] of spots.entries()) {
      const salt = 100 + index * 10;
      if (Math.hypot(cellX + spotX, cellZ + spotZ) < START_CLEARANCE) continue;
      if (Math.hypot(cellX + spotX - GOAL_X, cellZ + spotZ - GOAL_Z) < GOAL_CLEARANCE) continue;
      const theme = themeFor(salt);
      if (index === animalSpot && random(4) < theme.animalChance && offPath(spotX, spotZ, 0.5)) {
        animal.kind = theme.animals[Math.floor(random(5) * theme.animals.length)];
        animal.pose = 'standing';
        animal.x = spotX;
        animal.z = spotZ;
        animal.baseYaw = (random(6) - 0.5) * 1.6;
        animal.yaw = animal.baseYaw;
        animal.item.model = models[animal.kind];
        animal.item.delay = SMALL_DELAY + random(salt + 8) * STAND_SPREAD;
        continue;
      }
      if (random(salt + 1) > theme.fill) continue;

      const name = theme.large[Math.floor(random(salt + 2) * theme.large.length)];
      const size = 0.8 + random(salt + 3) * 0.4;
      // 앞뒤로 납작한 것은 옆모습만 보이지 않게 조금만 돌린다
      const yaw = (random(salt + 4) - 0.5) * (FLAT_SHAPES.has(name) ? 1.4 : Math.PI * 2);
      const [offsetX, offsetZ, baseRadius] = COLLIDERS[name];
      const radius = baseRadius * size;
      // 충돌 원이 이 범위를 넘지 않으면 어느 소품 사이든 캐릭터가 지나갈 틈이 남는다
      const room = Math.max(1 - PLAYER_RADIUS - 0.02 - radius, 0);
      const x = spotX + (random(salt + 5) * 2 - 1) * room;
      const z = spotZ + (random(salt + 6) * 2 - 1) * room;
      if (!offPath(x, z, radius + 0.1)) continue;
      cell.colliders.push([cellX + x, cellZ + z, radius]);
      // 충돌 원의 중심이 (x, z)에 오도록 소품을 놓는다
      const shiftX = (offsetX * Math.cos(yaw) + offsetZ * Math.sin(yaw)) * size;
      const shiftZ = (offsetZ * Math.cos(yaw) - offsetX * Math.sin(yaw)) * size;
      addItem(cell, name, x - shiftX, z - shiftZ, yaw, size, random(salt + 7), random(salt + 8) * STAND_SPREAD);
    }

    for (let i = 0; i < 8; i++) {
      const salt = 200 + i * 10;
      const theme = themeFor(salt);
      if (i >= theme.sprinkle) continue;
      const x = (random(salt + 1) - 0.5) * (PANEL_SIZE - 0.2);
      const z = (random(salt + 2) - 0.5) * (PANEL_SIZE - 0.2);
      if (!offPath(x, z, 0.2)) continue;
      if (Math.hypot(cellX + x - GOAL_X, cellZ + z - GOAL_Z) < GOAL_CLEARANCE - 1.5) continue;
      const name = theme.small[Math.floor(random(salt + 3) * theme.small.length)];
      addItem(cell, name, x, z, random(salt + 4) * Math.PI * 2, 0.75 + random(salt + 5) * 0.5, random(salt + 6), SMALL_DELAY + random(salt + 7) * STAND_SPREAD);
    }
  }

  // 소품이 눕고 선 정도. 0 = 바깥쪽으로 90도 누움, 1 = 똑바로 섬.
  // 1을 살짝 넘겼다가 되돌아오며 자리 잡아, 종이가 탁 펴지며 통통 튀는 느낌을 낸다.
  function standing(progress) {
    const p = progress ** 1.3;
    return 1 - Math.exp(-6 * p) * Math.cos(p * Math.PI * 2.5);
  }

  // 소품을 밑동을 축으로 세운다. 누울 때는 접는 선의 반대쪽(캐릭터에게서 먼 쪽)으로 눕는다.
  // 늘이거나 누르지 않고 돌리기만 한다. 다만 누워 있는 동안에는 책장에 낀 종이처럼 두께가 얇다.
  const tilt = new THREE.Matrix4();
  const fallAxis = new THREE.Vector3();
  function placeItem(cell, item) {
    const progress = Math.min((cell.stand - item.delay) / STAND_TIME, 1);
    item.shown = progress > 0;
    if (!item.shown) return;
    if (progress === 1) {
      item.world.copy(item.shape);
    } else {
      const outX = -Math.sin(cell.hingeYaw);
      const outZ = -Math.cos(cell.hingeYaw);
      const thick = 0.06 + 0.94 * Math.min(progress / 0.45, 1) ** 2;
      item.world
        .makeRotationAxis(fallAxis.set(outZ, 0, -outX), (1 - standing(progress)) * (Math.PI / 2))
        .multiply(tilt.makeScale(1 + (thick - 1) * Math.abs(outX), 1, 1 + (thick - 1) * Math.abs(outZ)))
        .multiply(item.shape);
    }
    item.world.setPosition(centerX(cell.column) + item.x, 0, centerZ(cell.row) + item.z);
  }

  // 동물의 상태를 화면에 옮긴다
  function placeAnimal(cell) {
    const { x, z, yaw, item } = cell.animal;
    item.x = x;
    item.z = z;
    item.shape.makeRotationY(yaw);
    placeItem(cell, item);
  }

  function placeItems(cell) {
    for (let i = 0; i < cell.itemCount; i++) placeItem(cell, cell.items[i]);
    if (cell.animal.kind !== null) placeAnimal(cell);
  }

  // 캐릭터를 소품과 동물의 바깥으로 밀어내고, 닿은 면을 따라 미끄러지게 한다.
  // 소품 사이에는 늘 지나갈 틈이 있으므로(dressCell 참고) 한 번에 하나씩만 보면 된다.
  function pushOut(player, velocity, x, z, radius) {
    const dx = player.x - x;
    const dz = player.z - z;
    const reach = radius + PLAYER_RADIUS;
    const distance = Math.hypot(dx, dz);
    if (distance >= reach) return;
    // 원의 중심에서 캐릭터 쪽을 가리키는 방향
    const normalX = distance > 0 ? dx / distance : 1;
    const normalZ = distance > 0 ? dz / distance : 0;
    player.x += normalX * (reach - distance);
    player.z += normalZ * (reach - distance);

    const into = -(velocity.x * normalX + velocity.z * normalZ);
    if (into <= 0) return;
    // 파고드는 속도는 없애고, 일부를 옆으로 돌려 정면으로 부딪혀도 비켜 가게 한다
    const side = velocity.z * normalX - velocity.x * normalZ < 0 ? -1 : 1;
    velocity.x += (normalX - normalZ * side * SIDESTEP) * into;
    velocity.z += (normalZ + normalX * side * SIDESTEP) * into;
    velocity.clampLength(0, WALK_SPEED);
  }
  function collide(player, velocity) {
    const column = Math.floor(player.x / PANEL_SIZE);
    const row = Math.round(player.z / PANEL_SIZE);
    for (let c = column - 1; c <= column + 1; c++) {
      for (let r = row - 1; r <= row + 1; r++) {
        const cell = cells.get(keyOf(c, r));
        if (!cell) continue;
        for (const [x, z, radius] of cell.colliders) pushOut(player, velocity, x, z, radius);
        const { animal } = cell;
        if (animal.kind === null) continue;
        const [offsetX, offsetZ, radius] = COLLIDERS[animal.kind];
        const cos = Math.cos(animal.yaw);
        const sin = Math.sin(animal.yaw);
        pushOut(
          player,
          velocity,
          centerX(c) + animal.x + offsetX * cos + offsetZ * sin,
          centerZ(r) + animal.z + offsetZ * cos - offsetX * sin,
          radius,
        );
      }
    }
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
    cell.column = column;
    cell.row = row;
    cell.opened = false;
    cell.rise = 0;
    cell.unfold = 0;
    cell.stand = 0;
    cell.delay = cellRandom(column, row) * 1.2; // 한 줄이 동시에 눕지 않고 물결처럼 이어지게 한다
    cell.step = themeStep(column, row);
    placeHinge(cell, x, z);
    dressCell(cell);
    cells.set(keyOf(column, row), cell);
    return cell;
  }

  const euler = new THREE.Euler(0, 0, 0, 'YXZ'); // 접는 선의 방향을 먼저 맞춘 뒤 그 선을 축으로 세운다
  function applyPose(cell) {
    const { rise, unfold } = cell;
    const eased = unfold * unfold * (3 - 2 * unfold);
    cell.pose.compose(
      position.set(cell.hingeX, 0, cell.hingeZ),
      rotation.setFromEuler(euler.set((1 - eased) * (Math.PI / 2), cell.hingeYaw, 0)),
      scale.set(1, 1, Math.max(rise * (2 - rise), 0.001)),
    );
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
    const standStep = still ? STAND_TOTAL : delta;

    for (const [key, cell] of cells) {
      const c = cell.column - column;
      const r = cell.row - row;
      const keep =
        c >= rangeX.keepFrom && c <= rangeX.keepTo && r >= rangeZ.keepFrom && r <= rangeZ.keepTo;
      if (still || distanceTo(cell, x, z) <= OPEN_DISTANCE - cell.delay) cell.opened = true;

      const { rise, unfold, stand } = cell;
      if (keep) {
        cell.rise = Math.min(rise + riseStep, 1);
        if (cell.opened && cell.rise === 1) cell.unfold = Math.min(unfold + unfoldStep, 1);
        if (cell.unfold === 1) cell.stand = Math.min(stand + standStep, STAND_TOTAL);
      } else {
        // 바닥이 완전히 누워 있고 소품도 다 서 있을 때는 접는 선을 바꿔도 티가 나지 않는다
        if (unfold === 1 && stand === STAND_TOTAL) placeHinge(cell, x, z);
        // 소품을 먼저 눕히고, 바닥을 세우고, 아래로 넣는다. 접을 때는 펼칠 때보다 두 배 빠르다.
        cell.stand = Math.max(stand - standStep * 2, 0);
        if (cell.stand === 0) cell.unfold = Math.max(unfold - unfoldStep, 0);
        if (cell.unfold === 0) cell.rise = Math.max(rise - riseStep, 0);
      }
      if (cell.rise !== rise || cell.unfold !== unfold) applyPose(cell);
      if (cell.stand !== stand) placeItems(cell);
      if (cell.animal.kind !== null && cell.stand > 0) lookAtPlayer(cell, x, z, delta);

      if (!keep && cell.rise === 0) {
        cells.delete(key);
        pool.push(cell);
      }
    }
  }

  // 화면에 보이는 칸과 소품의 위치를 모아 모형마다 넘긴다
  const frustum = new THREE.Frustum();
  const viewProjection = new THREE.Matrix4();
  const bounds = new THREE.Sphere(new THREE.Vector3(), 5.5); // 칸 하나와 거기서 뻗은 그림자까지
  function write(mesh, item) {
    const index = mesh.count;
    if (index === mesh.instanceMatrix.count) return;
    item.world.toArray(mesh.instanceMatrix.array, index * 16);
    item.tint.toArray(mesh.instanceColor.array, index * 3);
    mesh.count = index + 1;
  }
  function stamp(item, playerZ) {
    if (!item.shown) return;
    const { meshes, front } = item.model;
    const inFront = front !== null && item.world.elements[14] > playerZ - 1.5;
    if (inFront) write(front, item);
    else for (const mesh of meshes) write(mesh, item);
  }
  function upload(attribute, count) {
    attribute.clearUpdateRanges();
    attribute.addUpdateRange(0, count * attribute.itemSize);
    attribute.needsUpdate = true;
  }
  function warmUp() {
    for (const { all } of Object.values(models)) {
      for (const mesh of all) {
        mesh.count = 1;
        mesh.visible = true;
      }
    }
  }
  function draw(camera, playerZ) {
    frustum.setFromProjectionMatrix(
      viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    for (const { all } of Object.values(models)) for (const mesh of all) mesh.count = 0;
    land.count = 0;
    for (const cell of cells.values()) {
      if (cell.rise === 0) continue;
      bounds.center.set(centerX(cell.column), 2, centerZ(cell.row));
      if (!frustum.intersectsSphere(bounds)) continue;
      cell.pose.toArray(land.instanceMatrix.array, land.count * 16);
      hinges.setXYZW(land.count, cell.hingeX, cell.hingeZ, Math.cos(cell.hingeYaw), Math.sin(cell.hingeYaw));
      land.count += 1;
      if (cell.stand === 0) continue;
      for (let i = 0; i < cell.itemCount; i++) stamp(cell.items[i], playerZ);
      if (cell.animal.kind !== null) stamp(cell.animal.item, playerZ);
    }
    upload(land.instanceMatrix, land.count);
    upload(hinges, land.count);
    for (const { all } of Object.values(models)) {
      for (const mesh of all) {
        mesh.visible = mesh.count > 0;
        if (!mesh.visible) continue;
        upload(mesh.instanceMatrix, mesh.count);
        upload(mesh.instanceColor, mesh.count);
      }
    }
  }

  // 첫 화면: 주변은 이미 펼쳐져 있고, 먼 칸은 접힌 채 서 있다
  addMissingCells(0, 0, 0, 0);
  for (const cell of cells.values()) {
    cell.opened = distanceTo(cell, 0, 0) <= OPEN_DISTANCE;
    cell.rise = 1;
    cell.unfold = cell.opened ? 1 : 0;
    cell.stand = cell.opened ? STAND_TOTAL : 0;
    applyPose(cell);
    placeItems(cell);
  }

  return { group, turnToward, update, collide, warmUp, draw, themeStepAt, lineMaterial: models.rock.meshes[1].material };
}

// 단계 번호에 해당하는 하늘색 (섞이는 칸이면 다음 테마와 섞은 색)
function mixThemeSky(THREE, step) {
  const current = THEMES[Math.floor(step / THEME_STEPS)];
  const next = THEMES[(Math.floor(step / THEME_STEPS) + 1) % THEMES.length];
  return new THREE.Color(current.sky).lerp(new THREE.Color(next.sky), (step % THEME_STEPS) / THEME_STEPS);
}

// 소품과 동물의 모형. 종류마다 하나씩만 만들고, 같은 종류는 한 번에 그린다.
function createModels(THREE, grain, atmosphere) {
  const { Color, Vector3 } = THREE;
  const mix = (from, to, ratio) =>
    new Color(from).lerp(new Color(to), Math.min(Math.max(ratio, 0), 1));

  // ── 기본 도형 ──
  // edged = 각진 면에 모서리 선을 두른다, smooth = 면을 둥글게 이어 보이게 한다, 그 밖에는 각진 면만 남긴다
  const edged = (geometry) => {
    geometry.userData.edged = true;
    return geometry;
  };
  const smooth = (geometry) => {
    geometry.userData.smooth = true;
    return geometry;
  };
  const stone = (radius) => edged(new THREE.IcosahedronGeometry(radius, 0));
  const crystal = (radius) => edged(new THREE.OctahedronGeometry(radius));
  const snowball = (radius) => smooth(new THREE.IcosahedronGeometry(radius, SNOW_DETAIL));
  // 눈·코처럼 작은 공은 덜 잘게 나눠도 둥글어 보인다
  const orb = (radius) =>
    smooth(new THREE.IcosahedronGeometry(radius, radius < 0.1 ? 2 : 4));
  const knob = (radius) => smooth(new THREE.IcosahedronGeometry(radius, 3)); // 자주 나오는 소품용
  const bead = (radius) => smooth(new THREE.SphereGeometry(radius, 8, 4));
  const thorn = (radius) => new THREE.TetrahedronGeometry(radius);
  const stem = (radius, height) =>
    smooth(new THREE.CylinderGeometry(radius, radius, height, 6, 1, true));
  const roundCone = (radius, height) => smooth(new THREE.ConeGeometry(radius, height, ROUND_SIDES));
  const roundTube = (top, bottom, height) =>
    smooth(new THREE.CylinderGeometry(top, bottom, height, ROUND_SIDES));
  // 양 끝이 둥근 기둥. length는 둥근 끝을 뺀 길이다.
  const pill = (radius, length) =>
    smooth(new THREE.CapsuleGeometry(radius, length, 4, ROUND_SIDES));
  // 뜨개 무늬를 두를 공과 기둥. knit는 한 바퀴의 코 수와, 높이를 코의 줄 수로 바꾸는 법이다.
  const knitted = (geometry, radius, rowAt) => {
    geometry.userData.knit = { around: Math.round((radius * Math.PI * 2) / STITCH), rowAt };
    return geometry;
  };
  const woolBall = (radius) =>
    knitted(radius < 0.2 ? knob(radius) : orb(radius), radius, (x, y, z) => (Math.atan2(y, Math.hypot(x, z)) * radius) / STITCH);
  const woolPill = (radius, length) => knitted(pill(radius, length), radius, (x, y) => y / STITCH);
  // 두 점을 잇는 둥근 막대 (앞에서 본 평면 위에서만)
  const rod = ([x, y], [toX, toY], radius, color, z) => [
    pill(radius, Math.hypot(toX - x, toY - y)),
    color,
    [(x + toX) / 2, (y + toY) / 2, z],
    [0, 0, Math.atan2(x - toX, toY - y)],
  ];
  // 귀·팔·다리처럼 좌우로 하나씩 있는 것 (side는 -1 또는 1)
  const pair = (make) => [-1, 1].flatMap(make);

  // 그물처럼 짠 면. place(i, j)가 위치를, paint(i, j)가 색을 정한다.
  // i는 바깥에서 볼 때 오른쪽, j는 위쪽으로 커진다. closed면 좌우 끝을 이어 둥글게 닫는다.
  function sheet(columns, rows, closed, place, paint) {
    const positions = [];
    const colors = [];
    const indices = [];
    const width = closed ? columns : columns + 1;
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i < width; i++) {
        positions.push(...place(i, j));
        colors.push(...paint(i, j).toArray());
      }
    }
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < columns; i++) {
        const a = j * width + i;
        const b = j * width + ((i + 1) % width);
        indices.push(a, b, a + width, b, b + width, a + width);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return smooth(geometry);
  }

  // 완성된 도형의 색을 위치와 면의 방향에 따라 다시 칠한다
  function painted(geometry, paint) {
    const { position, normal } = geometry.attributes;
    const colors = [];
    for (let i = 0; i < position.count; i++) {
      const color = paint(position.getX(i), position.getY(i), position.getZ(i), normal.getY(i));
      colors.push(...color.toArray());
    }
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    return geometry;
  }

  // ── 침엽수: 둥근 잎 덩어리가 부채꼴로 겹친 단을 층층이 쌓는다 ──
  function leafTier({ y, radius, height, petals, twist }, [dark, light], snowy) {
    const across = 4; // 잎 하나를 좌우로 나누는 수
    const inner = radius * 0.16;
    const under = snowy ? mix(dark, '#ffffff', 0.15) : mix(dark, '#1f3320', 0.35);
    return Array.from({ length: petals }, (_, petal) => {
      const long = 0.94 + cellRandom(petal, petals, 40) * 0.12; // 잎마다 길이가 조금씩 다르다
      const place = (i, j) => {
        const s = (i / across) * 2 - 1;
        const angle = ((petal + s * 0.54) / petals) * Math.PI * 2 + twist;
        // 가운데는 길고 양옆은 짧게 해 잎끝을 둥글린다
        const reach = radius * long * (1 - 0.2 * s * s);
        const drop = height * (1 - 0.16 * s * s);
        const puff = (1 - s * s) * radius * 0.09;
        // 아래에서 위로: 잎 안쪽, 도톰한 잎끝의 아랫면과 윗면, 부푼 가운데, 줄기 쪽
        const [out, down] = [
          [reach * 0.4, drop * 0.86],
          [reach * 0.95, drop + radius * 0.1],
          [reach, drop],
          [inner + (reach - inner) * 0.56 + puff * 0.6, drop * 0.45 - puff],
          [inner, 0],
        ][j];
        return [Math.sin(angle) * out, y - down, Math.cos(angle) * out];
      };
      const paint = (i, j) => {
        const s = (i / across) * 2 - 1;
        if (j === 0) return under;
        if (j === 1) return new Color(dark);
        // 잎 가운데와 위쪽은 햇빛을 받은 듯 밝고, 잎 사이 골은 어둡다
        return mix(dark, light, [0, 0, 0.35, 0.75, 0.5][j] + 0.35 - 0.6 * s * s);
      };
      return [sheet(across, 4, false, place, paint)];
    });
  }
  // 밑동이 뿌리로 갈라지며 퍼지는 줄기
  function trunk(radius, height, roots, [dark, light]) {
    const around = 20;
    const levels = [-0.02, 0.03, 0.08, 0.2, 0.36, height]; // 땅에서 잰 높이
    const lobe = (i) => (0.5 + 0.5 * Math.cos((i / around) * Math.PI * 2 * roots)) ** 1.5;
    return sheet(
      around,
      levels.length - 1,
      true,
      (i, j) => {
        const angle = (i / around) * Math.PI * 2;
        const flare = Math.max(1 - Math.max(levels[j], 0) / 0.36, 0) ** 2.4;
        const out = radius * (1 - 0.2 * (levels[j] / height) + flare * (0.2 + 1.25 * lobe(i)));
        return [Math.sin(angle) * out, levels[j], Math.cos(angle) * out];
      },
      (i, j) => mix(dark, light, 0.25 + 0.5 * cellRandom(i, 0, 41) + (j < 2 ? -0.2 : 0)),
    );
  }
  const bark = ['#6f4a33', '#a9744f'];
  const WOOL = '#e8bb8b';
  const ANTLER = '#6b564b';
  // trunkHeight는 가장 아래 잎끝이 놓이는 높이, top은 나무 꼭대기의 높이다
  function conifer({ radius, trunkHeight, trunkRadius, top, tiers, petals, leaves, snowy = false }) {
    const step = (top - trunkHeight) / (tiers + 0.35);
    const layers = Array.from({ length: tiers }, (_, i) => {
      const ratio = i / (tiers - 1);
      const height = step * 1.35;
      // 위로 갈수록 새잎처럼 밝아진다
      const colors = leaves.map((leaf) => mix(leaf, snowy ? '#ffffff' : '#a9c95c', ratio * 0.45));
      const tier = {
        y: trunkHeight + step * i + height,
        radius: radius * (1 - ratio * 0.56),
        height,
        petals: petals - i,
        twist: i * 0.37,
      };
      return leafTier(tier, colors, snowy);
    });
    return [[trunk(trunkRadius, trunkHeight + step, 5, bark)], ...layers.flat()];
  }

  // ── 선인장 ──
  // 세로 주름이 잡힌 기둥. rows는 아래에서 위로 [가로 위치, 높이, 굵기]를 적은 것이다.
  function ribbed(rows, ribs, depth = 0.17) {
    const around = ribs * 4;
    const groove = (i) => Math.cos((i / around) * Math.PI * ribs) ** 4;
    return sheet(
      around,
      rows.length - 1,
      true,
      (i, j) => {
        const [x, y, radius] = rows[j];
        const before = rows[Math.max(j - 1, 0)];
        const after = rows[Math.min(j + 1, rows.length - 1)];
        const length = Math.hypot(after[0] - before[0], after[1] - before[1]);
        // 기둥이 굽은 방향에 맞춰 단면을 기울인다
        const tiltX = (after[1] - before[1]) / length;
        const tiltY = -(after[0] - before[0]) / length;
        const angle = (i / around) * Math.PI * 2;
        const out = radius * (1 - depth * groove(i));
        const side = Math.cos(angle) * out;
        return [x + tiltX * side, y + tiltY * side, -Math.sin(angle) * out];
      },
      (i) => mix('#86ac58', '#4f7a3c', groove(i) * 1.1),
    );
  }
  // 능선을 따라 박힌 가시. ribbed와 같은 rows를 받는다.
  const spines = (rows, ribs, everyRib) =>
    rows.flatMap(([x, y, radius], j) =>
      Array.from({ length: Math.floor(ribs / everyRib) }, (_, i) => {
        const angle = ((i * everyRib + 0.5) / ribs) * Math.PI * 2;
        const at = [x + Math.cos(angle) * radius, y, -Math.sin(angle) * radius];
        return [thorn(0.03), '#f1dfa4', at, [i, j, 1]];
      }),
    );
  // 꽃잎을 두 겹으로 두른 꽃. lean이 클수록 활짝 벌어진다.
  const blossom = (color, heart, [x, y, z], size, petals, lean) => [
    ...[0, 1].flatMap((layer) =>
      Array.from({ length: petals - layer * 2 }, (_, i) => {
        const angle = ((i + layer * 0.5) / (petals - layer * 2)) * Math.PI * 2;
        const tilt = lean * (1 - layer * 0.45);
        const out = size * (0.2 + Math.sin(tilt) * 0.55);
        return [
          bead(size * 0.6),
          mix(color, '#ffffff', layer * 0.16),
          [x + Math.sin(angle) * out, y + Math.cos(tilt) * size * 0.5, z + Math.cos(angle) * out],
          [tilt, angle, 0, 'YXZ'],
          [0.55, 1, 0.2],
        ];
      }),
    ),
    [bead(size * 0.24), heart, [x, y + size * 0.3, z]],
  ];

  const pillarRows = [
    [0, -0.03, 0.2], [0, 0.35, 0.225], [0, 0.75, 0.24], [0, 1.1, 0.235],
    [0, 1.3, 0.205], [0, 1.42, 0.14], [0, 1.47, 0.02],
  ];
  const armRows = (side, low, high) => [
    [side * 0.12, low, 0.09], [side * 0.28, low - 0.01, 0.1], [side * 0.4, low + 0.05, 0.105],
    [side * 0.47, low + 0.18, 0.105], [side * 0.48, high - 0.14, 0.105],
    [side * 0.48, high - 0.04, 0.08], [side * 0.48, high, 0.01],
  ];
  // 둥근 공을 위아래로 조금 누르고 바닥에 묵직하게 앉힌다
  const barrelRows = Array.from({ length: 11 }, (_, j) => {
    const angle = -1.12 + (j / 10) * (Math.PI / 2 + 1.12);
    return [0, 0.35 + Math.sin(angle) * 0.4, Math.max(Math.cos(angle) * 0.46, 0.01)];
  });

  // 백년초의 납작한 잎 [가로, 높이, 폭, 길이, 기울기, 앞뒤]
  const pads = [
    [0.1, 0.26, 0.27, 0.34, -0.2, 0],
    [-0.25, 0.24, 0.18, 0.27, 0.45, 0.05],
    [0.02, 0.7, 0.2, 0.27, 0.15, 0.03],
    [0.36, 0.62, 0.14, 0.2, -0.5, -0.03],
    [-0.19, 0.99, 0.14, 0.2, 0.6, 0.06],
    [0.19, 1.07, 0.16, 0.23, -0.4, -0.02],
  ];
  // 잎 위의 한 점. across와 along은 잎 한가운데에서 잰 폭과 길이의 비율이다.
  const onPad = ([x, y, width, length, lean, z], across, along) => [
    x - Math.sin(lean) * length * along + Math.cos(lean) * width * across,
    y + Math.cos(lean) * length * along + Math.sin(lean) * width * across,
    z,
  ];
  const padDots = [[-0.35, 0.3], [0.3, 0.45], [0, -0.1], [-0.25, -0.5], [0.35, -0.3]];
  // [몇 번째 잎, across, along]
  const padFruits = [
    [1, -0.25, 1.1], [3, -0.35, 1.05], [3, 0.6, 0.85], [4, -0.4, 1.05], [4, 0.6, 0.88],
    [5, -0.4, 1.05], [5, 0.5, 0.95],
  ];

  // ── 풀과 고사리 ──
  // 잎을 양면으로 그린다. 빛은 위에서 받는 것처럼 부드럽게 둔다.
  function blades(list) {
    const positions = [];
    const normals = [];
    const colors = [];
    const triangle = (a, b, c) => {
      for (const corner of [a, b, c, a, c, b]) {
        positions.push(...corner.at);
        normals.push(corner.at[0] * 0.8, 1, corner.at[2] * 0.8);
        colors.push(...corner.color.toArray());
      }
    };
    for (const draw of list) draw(triangle);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.normalizeNormals();
    return smooth(geometry);
  }
  const grassBlade = (angle, length, lean, dark, light) => (triangle) => {
    const at = (t, side) => {
      const out = 0.04 + lean * t * t;
      const width = 0.028 * (1 - t) * side;
      return {
        at: [
          Math.sin(angle) * out + Math.cos(angle) * width,
          length * (t - 0.18 * t * t),
          Math.cos(angle) * out - Math.sin(angle) * width,
        ],
        color: mix(dark, light, t),
      };
    };
    triangle(at(0, -1), at(0, 1), at(0.55, 1));
    triangle(at(0, -1), at(0.55, 1), at(0.55, -1));
    triangle(at(0.55, -1), at(0.55, 1), at(1, 0));
  };
  // 활처럼 휜 줄기 양쪽으로 작은 잎이 마주난다
  const fernFrond = (angle, length, rise, dark, light) => (triangle) => {
    const at = (t, side) => {
      const out = 0.03 + length * t;
      return {
        at: [
          Math.sin(angle) * out + Math.cos(angle) * side,
          0.02 + rise * Math.sin(t * 2.3) - Math.abs(side) * 0.25,
          Math.cos(angle) * out - Math.sin(angle) * side,
        ],
        color: mix(dark, light, t * 0.8 + Math.abs(side) * 2),
      };
    };
    const leaflets = 6;
    for (let k = 0; k < leaflets; k++) {
      const t = 0.08 + (k / leaflets) * 0.8;
      const width = 0.15 * Math.sin((0.25 + (k / leaflets) * 0.75) * Math.PI) + 0.02;
      for (const side of [-1, 1]) triangle(at(t, 0), at(t + 0.17, 0), at(t + 0.13, side * width));
    }
    triangle(at(0.84, -0.02), at(0.84, 0.02), at(1, 0));
  };

  // 울퉁불퉁한 둥근 바위. 위쪽에는 이끼가 앉는다.
  function mossyRock() {
    const geometry = new THREE.IcosahedronGeometry(0.46, 4);
    const { position, normal } = geometry.attributes;
    const outward = new Vector3();
    for (let i = 0; i < position.count; i++) {
      const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
      const bump =
        1 + 0.07 * Math.sin(x * 7 + z * 3) + 0.06 * Math.sin(z * 8 - y * 5) + 0.04 * Math.sin(y * 9 + x * 4);
      position.setXYZ(i, x * bump, y * bump * 0.8, z * bump * 0.94);
      // 둥근 공의 방향을 조금 흔들어 완만한 굴곡의 명암을 준다
      outward.set(x - 0.06 * Math.cos(x * 7 + z * 3), y * 1.25, z - 0.06 * Math.cos(z * 8 - y * 5)).normalize();
      normal.setXYZ(i, outward.x, outward.y, outward.z);
    }
    painted(geometry, (x, y, z, up) => {
      const ragged = up + 0.16 * Math.sin(x * 17) * Math.cos(z * 15);
      return ragged > 0.42
        ? mix('#7c9140', '#b3c468', (ragged - 0.42) * 1.7)
        : mix('#6d6a64', '#a39d92', ragged + 0.45);
    });
    return smooth(geometry);
  }

  const daisy = (petal, x, z, height) => [
    [stem(0.022, height), '#7fa066', [x, height / 2, z]],
    ...Array.from({ length: 7 }, (_, i) => {
      const angle = (i / 7) * Math.PI * 2;
      const at = [x + Math.sin(angle) * 0.13, height, z + Math.cos(angle) * 0.13];
      return [bead(0.1), petal, at, [0.25, angle, 0, 'YXZ'], [0.62, 0.22, 1]];
    }),
    [bead(0.075), '#f2c14e', [x, height + 0.03, z], [0, 0, 0], [1, 0.7, 1]],
  ];
  const tulip = (petal, x, z, height) => [
    [stem(0.022, height), '#7fa066', [x, height / 2, z]],
    ...[0, 1, 2].map((i) => {
      const angle = (i / 3) * Math.PI * 2;
      const at = [x + Math.sin(angle) * 0.055, height + 0.09, z + Math.cos(angle) * 0.055];
      return [bead(0.13), petal, at, [0.12, angle, 0, 'YXZ'], [0.85, 1.15, 0.5]];
    }),
  ];
  const pebble = (radius, x, z, color) => [
    new THREE.IcosahedronGeometry(radius, 0), color,
    [x, radius * 0.35, z], [x * 9, z * 7, 0], [1.2, 0.75, 1],
  ];

  const DARK = '#5a4a40'; // 동물의 눈과 코
  // 도형 하나 = [도형, 색, 위치, 회전, 크기]. 이미 색이 칠해진 도형에는 색 자리에 null을 적는다.
  const shapes = {
    // 사막: 선인장 3종 (기둥형, 원구형, 부채형)
    saguaro: [
      [ribbed(pillarRows, 10)],
      [ribbed(armRows(1, 0.62, 1.2), 7)],
      [ribbed(armRows(-1, 0.46, 1.02), 7)],
      ...spines(pillarRows.slice(1, 5), 10, 2),
      ...spines([[0.48, 0.95, 0.105], [-0.48, 0.8, 0.105]], 7, 2),
      ...blossom('#ee7fa3', '#f7c9d6', [0, 1.45, 0], 0.17, 7, 0.75),
    ],
    barrel: [
      [ribbed(barrelRows, 14, 0.13)],
      ...spines(barrelRows.slice(2, 9), 14, 2),
      ...blossom('#f6c945', '#d9932f', [-0.1, 0.71, 0.05], 0.16, 8, 1),
      ...blossom('#f6c945', '#d9932f', [0.13, 0.7, -0.04], 0.14, 8, 1),
    ],
    prickly: [
      ...pads.map(([x, y, width, length, lean, z], i) => [
        painted(knob(1), (px, py) => mix('#57833f', '#8fb45c', 0.45 + py * 0.35 + (i % 2) * 0.12)),
        null, [x, y, z], [0, 0, lean], [width, length, 0.085],
      ]),
      ...pads.flatMap((pad, i) =>
        padDots.flatMap(([across, along]) =>
          [-1, 1].map((face) => {
            const [x, y, z] = onPad(pad, across, along);
            return [thorn(0.02), '#f1dfa4', [x, y, z + face * 0.075], [i, face, along]];
          }),
        ),
      ),
      ...padFruits.map(([pad, across, along], i) => [
        bead(0.062 + (i % 2) * 0.012), '#d9483f', onPad(pads[pad], across, along), [0, 0, 0], [1, 1.25, 1],
      ]),
    ],
    rock: [
      [stone(0.34), '#d3a67c', [0, 0.2, 0], [0.3, 0.4, 0], [1.2, 0.8, 1]],
      [stone(0.18), '#c4946a', [0.4, 0.1, 0.18], [0, 0.9, 0.2]],
    ],
    dune: [
      [edged(new THREE.ConeGeometry(0.55, 0.7, 4)), '#efcf98', [0, 0.35, 0], [0, 0.5, 0], [1, 1, 0.75]],
    ],
    pebbles: [
      pebble(0.1, 0, 0, '#c9a27a'), pebble(0.065, 0.2, 0.1, '#b98f68'), pebble(0.05, -0.16, 0.13, '#d2b08a'),
    ],
    // 눈밭
    snowPine: conifer({
      radius: 0.6, trunkHeight: 0.32, trunkRadius: 0.12, top: 1.75, tiers: 4, petals: 10,
      leaves: ['#b5cbd3', '#ffffff'], snowy: true,
    }),
    snowman: [
      [snowball(0.32), '#fbfdff', [0, 0.28, 0]],
      [snowball(0.22), '#fbfdff', [0, 0.74, 0]],
      [roundCone(0.05, 0.2), '#e08a53', [0, 0.75, 0.28], [Math.PI / 2, 0, 0]],
      [roundTube(0.14, 0.14, 0.18), '#7c8ba3', [0, 1, 0]],
    ],
    ice: [
      [crystal(0.3), '#c3dff0', [0, 0.38, 0], [0, 0.3, 0.1], [0.7, 1.5, 0.7]],
      [crystal(0.2), '#d6eaf6', [0.3, 0.2, 0.1], [0, 0.8, -0.3], [0.7, 1.4, 0.7]],
    ],
    snowMound: [
      [knob(0.3), '#fbfdff', [0, -0.03, 0], [0, 0, 0], [1.2, 0.4, 1]],
      [knob(0.18), '#fbfdff', [0.27, -0.02, 0.12], [0, 0, 0], [1.2, 0.42, 1]],
    ],
    // 꽃밭
    daisy: [...daisy('#ffffff', -0.15, 0.05, 0.5), ...daisy('#f7b7c8', 0.2, -0.12, 0.36)],
    tulip: [
      ...tulip('#e98b93', 0, 0, 0.42),
      ...tulip('#f3b46b', 0.24, 0.12, 0.3),
      ...tulip('#b99ad1', -0.2, 0.14, 0.34),
    ],
    bush: [
      ...[[0, 0.24, 0, 0.32], [0.2, 0.19, 0.1, 0.23], [-0.2, 0.18, 0.08, 0.22], [0.02, 0.18, -0.2, 0.22]].map(
        ([x, y, z, radius]) => [
          painted(knob(radius), (px, py) => mix('#6f9350', '#b4d088', 0.5 + (py / radius) * 0.55)),
          null, [x, y, z],
        ],
      ),
      ...[[0.14, 0.5, 0.14], [-0.16, 0.44, 0.17], [0.28, 0.36, 0.2], [-0.05, 0.52, -0.1]].map((at, i) => [
        bead(0.05), i % 2 === 0 ? '#f29bb1' : '#ffffff', at,
      ]),
    ],
    // 사려니숲: 키 큰 삼나무 → 소나무와 이끼 바위 → 고사리와 풀
    cedar: conifer({
      radius: 0.66, trunkHeight: 1.35, trunkRadius: 0.15, top: 3.35, tiers: 4, petals: 9,
      leaves: ['#4d7a3f', '#86ad57'],
    }),
    pine: conifer({
      radius: 0.62, trunkHeight: 0.36, trunkRadius: 0.13, top: 1.8, tiers: 4, petals: 10,
      leaves: ['#47753f', '#83ad58'],
    }),
    mossRock: [[mossyRock(), null, [0, 0.2, 0]]],
    fern: [
      [blades(Array.from({ length: 8 }, (_, i) =>
        fernFrond(i * 0.785 + (i % 2) * 0.2, 0.3 + (i % 3) * 0.06, 0.16 + (i % 2) * 0.08, '#4c7a3a', '#9cc05d'),
      ))],
    ],
    grass: [
      [blades(Array.from({ length: 9 }, (_, i) =>
        grassBlade(i * 2.4, 0.2 + (i % 4) * 0.05, 0.06 + (i % 3) * 0.05, '#6d8f3d', '#bcd271'),
      ))],
    ],
    stump: [
      [trunk(0.21, 0.3, 5, bark)],
      [roundTube(0.17, 0.18, 0.02), '#e0c193', [0, 0.3, 0]],
    ],
    mushroom: [
      [roundTube(0.05, 0.07, 0.22), '#f5ecd9', [0, 0.11, 0]],
      [knob(0.17), '#d9785f', [0, 0.22, 0], [0, 0, 0], [1, 0.62, 1]],
      [roundTube(0.035, 0.05, 0.13), '#f5ecd9', [0.2, 0.065, 0.1]],
      [knob(0.11), '#e39a7c', [0.2, 0.14, 0.1], [0, 0, 0], [1, 0.62, 1]],
      ...[[0.07, 0.31, 0.08], [-0.09, 0.29, 0.07], [0, 0.32, -0.06]].map((at) => [bead(0.025), '#fff6e6', at]),
    ],
    // 동물 (모두 +z 쪽을 본다)
    // 아기곰: 다리를 앞으로 뻗고 앉은 자세
    bear: [
      [orb(0.36), '#a97e5c', [0, 0.37, 0], [0, 0, 0], [1, 1.06, 0.92]],
      [orb(0.25), '#e3c7a3', [0, 0.36, 0.18], [0, 0, 0], [1, 1.1, 0.8]],
      [orb(0.3), '#a97e5c', [0, 0.92, 0.04], [0, 0, 0], [1.08, 0.95, 1]],
      [orb(0.13), '#e3c7a3', [0, 0.85, 0.3], [0, 0, 0], [1.15, 0.85, 0.8]],
      [orb(0.045), DARK, [0, 0.9, 0.4]],
      [orb(0.09), '#a97e5c', [0, 0.18, -0.35]],
      ...pair((side) => [
        [orb(0.035), DARK, [side * 0.12, 0.98, 0.31]],
        [orb(0.11), '#a97e5c', [side * 0.23, 1.16, 0], [0, 0, 0], [1, 1, 0.6]],
        [orb(0.065), '#e3c7a3', [side * 0.23, 1.16, 0.055], [0, 0, 0], [1, 1, 0.5]],
        [pill(0.095, 0.2), '#a97e5c', [side * 0.36, 0.52, 0.08], [-0.5, 0, side * 0.45]],
        [pill(0.115, 0.16), '#a97e5c', [side * 0.2, 0.12, 0.34], [Math.PI / 2, 0, side * -0.25]],
        [orb(0.13), '#a97e5c', [side * 0.24, 0.14, 0.5], [0, 0, 0], [1, 1.1, 0.65]],
        [orb(0.07), '#e3c7a3', [side * 0.24, 0.14, 0.57], [0, 0, 0], [1, 1, 0.4]],
      ]),
    ],
    // 토끼: 뒷다리를 접고 앉은 자세
    rabbit: [
      [orb(0.27), '#f6f0e6', [0, 0.28, -0.04], [0, 0, 0], [1, 1.05, 1.1]],
      [orb(0.18), '#ffffff', [0, 0.26, 0.14], [0, 0, 0], [1, 1.1, 0.85]],
      [orb(0.21), '#f6f0e6', [0, 0.62, 0.08], [0, 0, 0], [1.05, 0.95, 1]],
      [orb(0.075), '#ffffff', [0, 0.57, 0.26], [0, 0, 0], [1.3, 0.85, 0.7]],
      [orb(0.025), '#d98b8b', [0, 0.6, 0.31]],
      [orb(0.09), '#ffffff', [0, 0.2, -0.36]],
      ...pair((side) => [
        [orb(0.03), DARK, [side * 0.11, 0.65, 0.255]],
        [pill(0.055, 0.26), '#f6f0e6', [side * 0.09, 0.95, 0.03], [0, 0, side * -0.14], [1, 1, 0.6]],
        [pill(0.032, 0.22), '#f3c3c3', [side * 0.09, 0.95, 0.055], [0, 0, side * -0.14], [1, 1, 0.5]],
        [pill(0.05, 0.12), '#f6f0e6', [side * 0.1, 0.105, 0.22]],
        [orb(0.15), '#f6f0e6', [side * 0.19, 0.16, -0.08], [0, 0, 0], [0.7, 1, 1.1]],
        [orb(0.1), '#f6f0e6', [side * 0.19, 0.06, 0.12], [0, 0, 0], [0.75, 0.6, 1.5]],
      ]),
    ],
    // 아기 사슴: 엉덩이를 대고 앉아 앞발은 가운데로 모으고 뒷발은 양옆으로 내민 뜨개 인형
    deer: [
      [woolBall(0.3), WOOL, [0, 0.27, -0.07], [0, 0, 0], [1, 0.95, 1.05]],
      [woolBall(0.36), WOOL, [0, 0.71, 0.05], [0, 0, 0], [1.06, 0.93, 1]],
      [woolBall(0.22), WOOL, [0, 0.62, 0.22], [0, 0, 0], [1.1, 0.85, 0.95]],
      [orb(0.07), '#f08f9f', [0, 0.625, 0.42], [0, 0, 0], [1.12, 0.92, 0.9]],
      [woolBall(0.085), WOOL, [0, 0.25, -0.41]],
      ...pair((side) => [
        [orb(0.045), '#1f1a18', [side * 0.185, 0.7, 0.36], [0, 0, 0], [1, 1, 0.7]],
        [woolBall(0.15), WOOL, [side * 0.48, 0.83, 0], [0, side * -0.25, side * 0.24], [1.3, 0.72, 0.42]],
        [orb(0.1), '#b08660', [side * 0.49, 0.825, 0.04], [0, side * -0.25, side * 0.24], [1.3, 0.6, 0.4]],
        [woolPill(0.09, 0.17), WOOL, [side * 0.105, 0.17, 0.22], [-0.3, 0, 0]],
        [woolBall(0.17), WOOL, [side * 0.22, 0.18, -0.04], [0, 0, 0], [0.9, 1, 1.15]],
        [woolPill(0.095, 0.24), WOOL, [side * 0.29, 0.095, 0.13], [Math.PI / 2, 0, side * -0.32]],
        // 세 갈래 뿔
        rod([side * 0.18, 0.96], [side * 0.27, 1.15], 0.062, ANTLER, 0),
        rod([side * 0.27, 1.15], [side * 0.385, 1.31], 0.06, ANTLER, 0),
        rod([side * 0.27, 1.15], [side * 0.235, 1.3], 0.052, ANTLER, 0),
        rod([side * 0.28, 1.15], [side * 0.42, 1.155], 0.048, ANTLER, 0),
      ]),
    ],
    // 사막여우: 네 다리로 선 자세
    fox: [
      [pill(0.19, 0.34), '#e5ab6b', [0, 0.42, -0.08], [Math.PI / 2, 0, 0]],
      [orb(0.17), '#fbecd2', [0, 0.41, 0.18], [0, 0, 0], [0.9, 1, 0.9]],
      [orb(0.24), '#e5ab6b', [0, 0.74, 0.3], [0, 0, 0], [1.1, 0.92, 1]],
      [orb(0.11), '#fbecd2', [0, 0.67, 0.5], [0, 0, 0], [0.9, 0.75, 1.4]],
      [orb(0.035), DARK, [0, 0.7, 0.64]],
      // 꼬리는 몸통 뒤 끝에서 위로 부풀어 오른다
      [orb(0.16), '#e5ab6b', [0, 0.68, -0.55], [1, 0, 0], [1, 1, 2]],
      [orb(0.12), '#fbecd2', [0, 0.87, -0.67], [1, 0, 0], [1, 1, 1.35]],
      ...pair((side) => [
        [orb(0.033), DARK, [side * 0.12, 0.78, 0.505]],
        [orb(0.12), '#fbecd2', [side * 0.11, 0.66, 0.41], [0, 0, 0], [1, 0.75, 0.8]],
        [roundCone(0.14, 0.38), '#e5ab6b', [side * 0.16, 1.05, 0.26], [0, 0, side * -0.22], [1, 1, 0.5]],
        [roundCone(0.085, 0.26), '#fbecd2', [side * 0.16, 1.02, 0.3], [0, 0, side * -0.22], [1, 1, 0.45]],
        ...[0.1, -0.32].flatMap((z) => [
          [pill(0.06, 0.16), '#e5ab6b', [side * 0.11, 0.25, z]],
          [pill(0.07, 0.05), '#7a5743', [side * 0.11, 0.09, z + 0.01]],
        ]),
      ]),
    ],
  };

  // ── 도형들을 면 하나(와 선 하나)로 합친다 ──
  function merge(parts, woolly) {
    const positions = [];
    const normals = [];
    const colors = [];
    const uvs = [];
    const linePositions = [];
    const lineColors = [];
    for (const [geometry, color, position = [0, 0, 0], rotation = [0, 0, 0], scale = [1, 1, 1]] of parts) {
      const part = geometry.index ? geometry.toNonIndexed() : geometry.clone();
      if (woolly) addKnitUvs(part, geometry.userData.knit, uvs);
      part.applyMatrix4(
        new THREE.Matrix4().compose(
          new Vector3(...position),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)),
          new Vector3(...scale),
        ),
      );
      if (!geometry.userData.smooth) part.computeVertexNormals();
      if (!woolly) addGrainUvs(part, uvs);
      for (const value of part.attributes.position.array) positions.push(value);
      for (const value of part.attributes.normal.array) normals.push(value);
      if (part.attributes.color) {
        for (const value of part.attributes.color.array) colors.push(value);
      } else {
        const flat = new Color(color).toArray();
        for (let i = 0; i < part.attributes.position.count; i++) colors.push(...flat);
      }
      if (!geometry.userData.edged) continue;
      const edges = new THREE.EdgesGeometry(part).attributes.position;
      const lineColor = new Color(color).multiplyScalar(EDGE_TONE).toArray();
      for (const value of edges.array) linePositions.push(value);
      for (let i = 0; i < edges.count; i++) lineColors.push(...lineColor);
    }
    // 값이 모두 같은 꼭짓점은 하나만 남겨 함께 쓴다. 모양은 그대로이고 계산할 꼭짓점만 줄어든다.
    const build = (attributes) => {
      const known = new Map();
      const indices = [];
      const kept = attributes.map(() => []);
      const count = attributes[0][1].length / attributes[0][2];
      for (let i = 0; i < count; i++) {
        let key = '';
        for (const [, values, size] of attributes) {
          for (let k = i * size; k < (i + 1) * size; k++) key += `${Math.round(values[k] * 1e4)},`;
        }
        let index = known.get(key);
        if (index === undefined) {
          index = known.size;
          known.set(key, index);
          for (const [a, [, values, size]] of attributes.entries()) {
            for (let k = i * size; k < (i + 1) * size; k++) kept[a].push(values[k]);
          }
        }
        indices.push(index);
      }
      const geometry = new THREE.BufferGeometry();
      attributes.forEach(([name, , size], a) => {
        geometry.setAttribute(name, new THREE.Float32BufferAttribute(kept[a], size));
      });
      geometry.setIndex(indices);
      return geometry;
    };
    return {
      surface: build([
        ['position', positions, 3], ['normal', normals, 3], ['color', colors, 3], ['uv', uvs, 2],
      ]),
      lines: linePositions.length > 0
        ? build([['position', linePositions, 3], ['color', lineColors, 3]])
        : null,
    };
  }

  // 뜨개 무늬를 도형 둘레로 감는다. 무늬가 없는 부분(눈, 코, 뿔)은 실의 가장 볼록한 한 점만 써서 매끈하게 둔다.
  function addKnitUvs(part, knit, uvs) {
    const { position } = part.attributes;
    for (let first = 0; first < position.count; first += 3) {
      const corners = [first, first + 1, first + 2].map((i) => {
        if (!knit) return [0.25, 0.5];
        const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
        // 꼭대기와 바닥 점은 방향이 없으므로 나머지 두 꼭짓점의 가운데에 맞춘다
        const turn = Math.hypot(x, z) < 1e-4 ? null : Math.atan2(x, z) / (Math.PI * 2);
        return [turn, knit.rowAt(x, y, z)];
      });
      if (knit) {
        // 한 바퀴가 이어지는 자리에서 무늬가 거꾸로 감기지 않게 한다
        const base = corners.find(([turn]) => turn !== null)[0];
        for (const corner of corners) {
          if (corner[0] !== null) corner[0] -= Math.round(corner[0] - base);
        }
        const known = corners.filter(([turn]) => turn !== null);
        const middle = known.reduce((sum, [turn]) => sum + turn, 0) / known.length;
        for (const corner of corners) corner[0] = (corner[0] ?? middle) * knit.around;
      }
      for (const corner of corners) uvs.push(...corner);
    }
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

  // ── 재질 4개를 모든 모형이 나눠 쓴다 ──
  const paperLook = {
    vertexColors: true,
    map: grain,
    // 면을 살짝 뒤로 밀어, 겹쳐 있는 모서리 선이 깜빡이지 않게 한다
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  };
  const paper = new THREE.MeshLambertMaterial(paperLook);
  const line = new THREE.LineBasicMaterial({ vertexColors: true });
  // 뜨개 인형용: 그림 한 장으로 골을 어둡게 하고 실을 볼록해 보이게 한다
  const stitches = createKnitTexture(THREE);
  stitches.anisotropy = grain.anisotropy;
  const wool = new THREE.MeshLambertMaterial({
    vertexColors: true, map: stitches, bumpMap: stitches, bumpScale: 1.5,
  });
  // 키 큰 나무용: 캐릭터를 가리거나 카메라에 바짝 붙은 부분은 성기게 비워 뒤가 보이게 한다
  const seeThrough = new THREE.MeshLambertMaterial(paperLook);
  seeThrough.onBeforeCompile = (shader) => {
    shader.uniforms.playerView = atmosphere.playerView;
    shader.fragmentShader = `
      uniform vec3 playerView;
      ${shader.fragmentShader}`.replace(
      '#include <map_fragment>',
      `
      vec3 seen = -vViewPosition;
      float depth = -seen.z;
      float playerDepth = -playerView.z;
      float apart = distance(seen.xy / depth, playerView.xy / playerDepth) * playerDepth;
      float solid = smoothstep(3.5, 6.0, depth);
      if (depth < playerDepth - 0.5) solid = min(solid, smoothstep(0.55, 1.25, apart) * 0.88 + 0.12);
      float speckle = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
      if (solid < speckle) discard;
      #include <map_fragment>`,
    );
  };

  const tall = new Set(['cedar', 'pine', 'snowPine']);
  const tiny = new Set(['grass', 'pebbles']); // 그림자가 거의 보이지 않는 것
  const crowded = new Set(['grass', 'fern', 'daisy', 'tulip', 'pebbles', 'cedar', 'pine']);
  const woollen = new Set(['deer']);
  const models = {};
  for (const [name, parts] of Object.entries(shapes)) {
    const { surface, lines } = merge(parts, woollen.has(name));
    const capacity = crowded.has(name) ? 320 : 120; // 한 화면에 그릴 수 있는 최대 개수
    const instanced = (geometry, material) => {
      const mesh = new THREE.InstancedMesh(geometry, material, capacity);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3), 3);
      mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
      mesh.frustumCulled = false; // 보이는 것만 골라 담으므로(draw 참고) 여기서는 따로 거르지 않는다
      return mesh;
    };
    const body = instanced(surface, woollen.has(name) ? wool : paper);
    body.castShadow = !tiny.has(name);
    body.receiveShadow = true;
    const meshes = [body];
    // 성기게 비우는 재질은 무거우므로, 캐릭터보다 앞에 있는 나무만 따로 모아 이 재질로 그린다
    let front = null;
    if (tall.has(name)) {
      front = instanced(surface, seeThrough);
      front.castShadow = true;
      front.receiveShadow = true;
    }
    if (lines) {
      // Three.js에는 선을 한꺼번에 그리는 객체가 없어, 면 대신 선으로 그리도록 종류만 바꿔 준다
      const outline = instanced(lines, line);
      outline.isMesh = false;
      outline.isLine = true;
      outline.isLineSegments = true;
      meshes.push(outline);
    }
    models[name] = { meshes, front, all: front ? [...meshes, front] : meshes };
  }
  return models;
}

// 숲에 비껴드는 빛줄기. 캐릭터 둘레의 정해진 자리에 서 있다가, 멀어지면 반대편으로 옮겨 간다.
function createSunbeams(THREE, atmosphere) {
  const height = 8;
  const count = 9;
  const area = 20; // 빛줄기를 두는 네모난 범위의 한 변
  // 가운데가 밝고 가장자리와 위아래 끝으로 갈수록 사라지는 띠. 해가 있는 왼쪽 위로 기울어 있다.
  const positions = [];
  const colors = [];
  for (const [y, glow] of [[0, 0], [0.35, 0.7], [0.65, 0.8], [1, 0]]) {
    for (const [x, soft] of [[-1.1, 0], [-0.5, 0.55], [0, 1], [0.5, 0.55], [1.1, 0]]) {
      positions.push(x - y * height * 0.92, y * height, y * height * 0.38);
      const value = glow * soft;
      colors.push(value, value, value);
    }
  }
  const strip = new THREE.BufferGeometry();
  strip.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  strip.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  strip.setIndex([0, 5, 10].flatMap((row) =>
    [0, 1, 2, 3].flatMap((column) => {
      const i = row + column;
      return [i, i + 1, i + 5, i + 1, i + 6, i + 5];
    }),
  ));
  const beams = new THREE.InstancedMesh(
    strip,
    new THREE.MeshBasicMaterial({
      color: '#ffe9ad',
      vertexColors: true,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    }),
    count,
  );
  beams.frustumCulled = false;
  const matrix = new THREE.Matrix4();
  const shade = new THREE.Color();
  const wrap = (value) => value - area * Math.floor(value / area + 0.5);

  function update(player) {
    const power = atmosphere.shafts;
    beams.visible = power > 0.01;
    if (!beams.visible) return;
    for (let i = 0; i < count; i++) {
      const dx = wrap(cellRandom(i, 1, 60) * area - player.x);
      const dz = wrap(cellRandom(i, 2, 60) * area - player.z);
      // 자리를 옮기는 순간이 보이지 않게, 멀어질수록 옅게 한다
      const near = 1 - Math.max(Math.abs(dx), Math.abs(dz)) / (area / 2);
      const width = 0.5 + cellRandom(i, 3, 60) * 1.1;
      matrix.makeScale(width, 1, 1).setPosition(player.x + dx, 0, player.z + dz - 4);
      beams.setMatrixAt(i, matrix);
      beams.setColorAt(i, shade.setScalar(Math.min(Math.max(near, 0) * 2, 1) * power * 0.01));
    }
    beams.instanceMatrix.needsUpdate = true;
    beams.instanceColor.needsUpdate = true;
  }
  return { beams, update };
}

// 눈밭에 내리는 눈. 캐릭터 둘레의 네모난 공간에 떠 있고, 한쪽 끝을 벗어난 눈송이는 반대쪽에서 다시 들어온다.
// 자리는 땅을 기준으로 정하므로 걸으면 가까운 눈이 더 빨리 지나가고, 나무나 동물 뒤로 가면 가려진다.
// 움직임은 모두 그래픽 장치가 계산해, 눈송이가 많아도 한 번에 그린다.
function createSnowfall(THREE, { scene, atmosphere, backdrop, reducedMotion }) {
  const near = 6; // 캐릭터에서 카메라 쪽으로 이만큼
  const far = 15; // 먼 쪽으로 이만큼까지 눈을 둔다
  const widest = 30; // 넓은 화면에서도 좌우로는 이만큼까지만 둔다
  const room = new THREE.Vector3(widest, 8.5, near + far);

  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  const seeds = new Float32Array(SNOW_AMOUNT * widest * 4); // 처음 자리 셋과, 크기·빠르기·흔들림을 정하는 값
  for (let i = 0; i < seeds.length; i++) seeds[i] = cellRandom(i, i % 4, 80);
  geometry.setAttribute('seed', new THREE.InstancedBufferAttribute(seeds, 4));

  const uniforms = {
    room: { value: room },
    heart: { value: new THREE.Vector3() }, // 눈이 내리는 공간의 가운데
    drift: { value: new THREE.Vector2() }, // 바람에 밀린 거리
    time: { value: 0 },
    haze: { value: 0 },
    horizon: backdrop.uniforms.horizon,
    snowing: atmosphere.snowing,
    tint: atmosphere.snowTint,
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute vec4 seed;
      uniform vec3 room;
      uniform vec3 heart;
      uniform vec2 drift;
      uniform float time;
      uniform float haze;
      uniform float snowing;
      varying vec2 corner;
      varying float strength;
      varying float blur;
      varying float foggy;
      void main() {
        float other = fract(seed.w * 57.31); // 크기와 상관없이 쓰는 또 하나의 무작위 값
        float fall = ${SNOW_SPEED} * (0.7 + 0.6 * seed.w);
        vec3 spot = seed.xyz * room;
        spot.y -= time * fall;
        spot.xz += drift * (0.7 + 0.6 * other);
        spot.x += 0.22 * sin(time * (0.7 + other) + seed.y * 40.0);
        spot.z += 0.16 * cos(time * (0.6 + other) + seed.x * 40.0);
        // 공간의 끝을 벗어나면 반대쪽에서 이어진다. 그 순간이 보이지 않게 끝으로 갈수록 투명해진다.
        vec3 ratio = fract((spot - heart) / room + 0.5);
        vec3 edge = min(ratio, 1.0 - ratio) * room;
        spot = heart + (ratio - 0.5) * room;

        vec4 seen = viewMatrix * vec4(spot, 1.0);
        float depth = -seen.z;
        // 카메라에 가까운 눈일수록 초점이 나간 사진처럼 크고 흐리고 옅다
        blur = clamp((8.0 - depth) / 6.0, 0.0, 1.0);
        float radius = ${SNOW_SIZE} * (0.6 + 1.1 * seed.w * seed.w) * (1.0 + blur * 0.9);
        seen.xy += position.xy * radius;
        gl_Position = projectionMatrix * seen;

        corner = position.xy;
        // 눈이 시작될 때 한꺼번에 나타나지 않고 한 송이씩 늘어난다
        float arrived = smoothstep(other * 0.8, other * 0.8 + 0.2, snowing);
        strength = arrived * mix(0.95, 0.4, blur) * smoothstep(1.2, 3.0, depth)
          * smoothstep(0.0, 0.35, edge.y) * smoothstep(0.0, 1.5, min(edge.x, edge.z));
        foggy = 1.0 - exp(-haze * haze * depth * depth);
      }`,
    fragmentShader: `
      uniform vec3 horizon;
      uniform vec3 tint;
      varying vec2 corner;
      varying float strength;
      varying float blur;
      varying float foggy;
      void main() {
        float away = length(corner);
        float shape = 1.0 - smoothstep(mix(0.55, 0.0, blur), 1.0, away);
        if (shape * strength < 0.004) discard;
        // 흰 땅 위에서도 보이도록 둘레에 푸른 그늘을 옅게 두른다
        vec3 paper = tint * mix(vec3(1.0), vec3(0.5, 0.64, 0.84), smoothstep(0.3, 0.85, away) * (1.0 - blur));
        gl_FragColor = vec4(mix(paper, horizon, foggy * 0.5), shape * strength);
        #include <colorspace_fragment>
      }`,
  });
  const flakes = new THREE.Mesh(geometry, material);
  flakes.frustumCulled = false;

  // 화면 폭만큼만 눈을 두고 개수도 그에 맞춰, 폰은 가볍게 하고 PC에서도 성기지 않게 한다
  function fit(camera) {
    const spread = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
    room.x = Math.min(Math.max(2 * spread * (CAMERA_OFFSET[2] + far) * 0.85 + 3, 10), widest);
    geometry.instanceCount = Math.round(room.x * SNOW_AMOUNT);
  }

  function update(focus, delta) {
    // 움직임 줄이기 설정이면 화면 가득 움직이는 눈은 내리지 않는다
    flakes.visible = atmosphere.snowing.value > 0.01 && !reducedMotion.matches;
    if (!flakes.visible) return;
    uniforms.time.value += delta;
    const gust = 0.3 + 0.22 * Math.sin(uniforms.time.value * 0.35);
    uniforms.drift.value.x += gust * delta;
    uniforms.drift.value.y += gust * 0.3 * delta;
    uniforms.heart.value.set(focus.x, room.y / 2, focus.z + (near - far) / 2);
    uniforms.haze.value = scene.fog.density;
  }
  return { flakes, fit, update };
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
  const margin = 3.8; // 화면 밖 소품이 화면 안으로 드리우는 그림자와 카메라가 늦게 따라오는 몫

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

// 하늘 배경: 색이 번지는 하늘, 해·달·별, 종이를 오려 겹친 먼 산을 한 번에 그린다.
//
// 카메라를 둘러싼 상자의 안쪽 면에 보는 방향(좌우각·높이각)으로 색을 계산한다.
// 카메라는 늘 같은 쪽을 보므로 하늘은 지평선 위 10도쯤만 보인다. 그래서 색의 번짐과
// 해·달이 지나는 길도 실제 하늘보다 낮게 눌러 그 안에 담는다.
// 햇빛은 왼쪽에서 들기 때문에(그림자가 오른쪽으로 진다) 해와 달도 화면 왼쪽에 둔다.
function createBackdrop(THREE, grain) {
  const color = () => ({ value: new THREE.Color() });
  const uniforms = {
    grain: { value: grain },
    horizon: color(),
    top: color(),
    disk: color(),
    hills: color(),
    land: color(),
    ridge: { value: new THREE.Vector2(THEMES[0].hills.round, THEMES[0].hills.snow) },
    sunSpot: { value: new THREE.Vector2(0, -20) }, // 해의 좌우각과 높이각(도)
    moonSpot: { value: new THREE.Vector2(0, -20) },
    stars: { value: 0 },
    twinkle: { value: 0 },
    walked: { value: 0 }, // 옆으로 걸은 거리. 가까운 산일수록 많이 밀린다
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `
      varying vec3 toward;
      void main() {
        toward = position;
        vec4 spot = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
        gl_Position = vec4(spot.xy, spot.w * 0.999999, spot.w); // 언제나 가장 먼 곳에 그린다
      }`,
    fragmentShader: `
      uniform sampler2D grain;
      uniform vec3 horizon;
      uniform vec3 top;
      uniform vec3 disk;
      uniform vec3 hills;
      uniform vec3 land;
      uniform vec2 ridge;
      uniform vec2 sunSpot;
      uniform vec2 moonSpot;
      uniform float stars;
      uniform float twinkle;
      uniform float walked;
      varying vec3 toward;

      // 계산 오차가 조금 있어도 값이 튀지 않는 무작위 수. 튀면 능선이 계단처럼 끊긴다.
      float chance(float n) {
        n = fract(n * 0.1031);
        n *= n + 33.33;
        return fract(n * (n + n));
      }
      float chance2(vec2 n) { return chance(n.x + n.y * 57.0); }

      // 능선의 높낮이(0~1). 꼭짓점을 곧게 이으면 접은 종이처럼 뾰족하고, 둥글게 이으면 언덕이 된다.
      float bumps(float x, float seed) {
        float i = floor(x);
        float f = x - i;
        f = mix(f, f * f * (3.0 - 2.0 * f), ridge.x);
        return mix(chance(i + seed), chance(i + 1.0 + seed), f);
      }

      void main() {
        vec3 ray = normalize(toward);
        vec2 at = degrees(vec2(atan(ray.x, -ray.z), asin(ray.y)));
        float pixel = fwidth(at.y); // 화면의 점 하나가 차지하는 각도. 가장자리를 매끈하게 하는 데 쓴다

        vec3 color = mix(horizon, top, smoothstep(0.5, 12.0, at.y));

        // 별: 하늘을 칸으로 나눠 몇 칸에만 하나씩 둔다
        if (stars > 0.0) {
          vec2 room = floor(at / 1.15);
          float pick = chance2(room);
          vec2 heart = (room + 0.25 + 0.5 * vec2(chance2(room + 7.0), chance2(room + 13.0))) * 1.15;
          float size = 0.045 + 0.06 * chance2(room + 3.0);
          float glow = 0.75 + 0.25 * sin(twinkle + pick * 60.0);
          float star = 1.0 - smoothstep(size - pixel, size + pixel, distance(at, heart));
          color = mix(color, vec3(1.0, 0.97, 0.86), star * step(0.45, pick) * glow * stars * smoothstep(0.5, 4.0, at.y));
        }

        // 해: 넓고 옅은 빛무리와 작은 원반을 따로 그린다
        float fromSun = distance(at, sunSpot);
        float sunUp = smoothstep(-4.0, 1.0, sunSpot.y);
        color = mix(color, disk, (0.5 * exp(-fromSun * 0.42) + 0.22 * exp(-fromSun * 0.12)) * sunUp);
        color = mix(color, mix(disk, vec3(1.0), 0.35), 1.0 - smoothstep(1.15 - pixel, 1.15 + pixel, fromSun));

        // 달: 둥근 종이에서 조금 비껴 난 원을 오려 낸 초승달
        float fromMoon = distance(at, moonSpot);
        float moonUp = smoothstep(-4.0, 1.0, moonSpot.y);
        color = mix(color, disk, 0.3 * exp(-fromMoon * 0.6) * moonUp);
        float moon = (1.0 - smoothstep(1.05 - pixel, 1.05 + pixel, fromMoon))
          * smoothstep(0.92 - pixel, 0.92 + pixel, distance(at, moonSpot + vec2(0.5, 0.28)));
        color = mix(color, disk, moon);

        // 먼 산 세 겹: 뒤쪽은 지평선색에 가깝고, 앞으로 올수록 낮고 진하다
        for (int i = 0; i < 3; i++) {
          float near = float(i);
          float foot = 1.0 - near * 1.9; // 이 산의 가장 낮은 능선
          float rise = 5.2 - near * 0.9; // 가장 높은 봉우리까지의 높이
          // 앞산에 완전히 가려지는 아래쪽과 봉우리보다 한참 위쪽은 계산하지 않는다
          if (at.y > foot + rise + 1.5 || (i < 2 && at.y < foot - 2.2)) continue;
          float x = at.x + walked * (0.04 + 0.07 * near) + near * 41.0;
          float high = bumps(x / (5.6 - near * 0.7), near * 17.0) * 0.78 + bumps(x / 1.9, near * 31.0 + 5.0) * 0.22;
          float peak = foot + high * rise;
          float above = at.y - peak;

          // 앞 종이가 뒤 종이에 드리우는 옅은 그림자
          color *= 1.0 - 0.13 * exp(-max(above, 0.0) * 2.6);
          vec3 sheet = mix(horizon, hills, 0.3 + 0.2 * near);
          // 높은 봉우리에만 눈을 얹고, 눈 아래 끝은 지그재그로 오린다
          float snowLine = (high - 0.4) * 3.2 + (bumps(x * 1.6, 3.0) - 0.5) * 0.8;
          float snow = ridge.y * (1.0 - smoothstep(snowLine - pixel, snowLine + pixel, -above));
          sheet = mix(sheet, mix(horizon, vec3(1.0), 0.6), snow * 0.75);
          // 산자락은 지평선의 안개에 잠긴다
          sheet = mix(sheet, horizon, 0.6 * smoothstep(1.5, -4.0, at.y));
          // 오려 낸 가장자리의 밝은 단면
          sheet = mix(sheet, mix(horizon, vec3(1.0), 0.5), 0.5 * smoothstep(-0.14, -0.06, above));
          color = mix(color, sheet, 1.0 - smoothstep(-pixel, pixel, above));
        }

        // 종이 언덕 사이로 비치는 아래쪽은 하늘이 아니라 안개 낀 먼 땅으로 채운다
        color = mix(color, mix(horizon, land, 0.6), smoothstep(-1.5, -7.0, at.y));

        color *= 0.97 + 0.03 * texture2D(grain, at * 0.09).r;
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1; // 땅과 소품을 다 그린 뒤, 빈 곳만 채운다

  // 폰처럼 좁은 화면에서도 해와 달이 들어오도록, 자리를 화면 폭에 대한 비율로 정한다
  let halfWidth = 0.5;
  function fit(camera) {
    halfWidth = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
  }
  function follow(x) {
    uniforms.walked.value = x;
  }

  // 뜨는 때부터 지는 때까지 왼쪽에서 가운데 쪽으로 둥글게 지나간다. 그 밖의 때에는 산 아래에 숨는다.
  function place(spot, time, from, to) {
    const passed = (((time - from) % 1) + 1) % 1 / (to - from);
    if (passed >= 1) {
      spot.y = -20;
      return;
    }
    spot.x = THREE.MathUtils.radToDeg(Math.atan(halfWidth * (-0.66 + passed * 0.42)));
    spot.y = -2 + 9.4 * Math.sin(passed * Math.PI) ** 0.6;
  }
  function setTime(time) {
    place(uniforms.sunSpot.value, time, SUN_RISE, SUN_SET);
    place(uniforms.moonSpot.value, time, SUN_SET, 1 + SUN_RISE);
  }

  return { mesh, uniforms, fit, follow, setTime };
}

// 하늘과 빛: 하루의 때와 지금 서 있는 칸의 테마에 맞춰 색을 부드럽게 바꾼다
function createSky(THREE, { scene, light, sun, atmosphere, reducedMotion, lineMaterial, backdrop }) {
  const skies = Array.from({ length: THEMES.length * THEME_STEPS }, (_, step) =>
    mixThemeSky(THREE, step),
  );
  const phases = DAY_PHASES.map((phase) => ({
    ...phase,
    sky: new THREE.Color(phase.sky),
    light: new THREE.Color(phase.light),
    sun: new THREE.Color(phase.sun),
    line: new THREE.Color(phase.line),
    top: new THREE.Color(phase.top),
    disk: new THREE.Color(phase.disk),
    hills: new THREE.Color(phase.hills),
  }));
  const hillColors = THEMES.map((theme) => new THREE.Color(theme.hills.color));
  const landColors = THEMES.map((theme) => new THREE.Color(theme.soil[1]));
  const { uniforms } = backdrop;

  scene.background = skies[0].clone();
  // 서 있는 종이가 하늘을 가리므로, 먼 종이에 하늘색이 옅게 스미게 한다
  scene.fog = new THREE.FogExp2(scene.background, THEMES[0].haze);

  // 숲에서는 햇빛은 따뜻하고 세게, 둘레의 빛은 낮춰 나무 사이로 빛이 드는 느낌을 낸다
  const forestSun = new THREE.Color('#ffdf9c');
  let forest = 0;

  const themeSky = skies[0].clone();
  const themeHills = hillColors[0].clone();
  const themeLand = landColors[0].clone();
  const laterSky = new THREE.Color();
  const wanted = new THREE.Color();
  const daylightColor = new THREE.Color('#ffffff');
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

    const theme = Math.floor(themeStep / THEME_STEPS);
    const mixed = (themeStep % THEME_STEPS) / THEME_STEPS;
    const following = (theme + 1) % THEMES.length;
    const gently = smoothing(1.2, delta);
    const haze = THEMES[theme].haze + (THEMES[following].haze - THEMES[theme].haze) * mixed;
    scene.fog.density += (haze - scene.fog.density) * gently;
    const shareOf = (wantedTheme) =>
      (theme === wantedTheme ? 1 - mixed : 0) + (following === wantedTheme ? mixed : 0);
    forest += (shareOf(FOREST) - forest) * gently;
    atmosphere.snowing.value += (shareOf(SNOWFIELD) - atmosphere.snowing.value) * gently;

    // 하늘 배경: 지평선색은 안개색과 같게 하고, 높은 하늘과 먼 산은 하루의 때와 테마를 함께 따른다
    const { hills } = THEMES[theme];
    const { hills: nextHills } = THEMES[following];
    themeHills.lerp(wanted.copy(hillColors[theme]).lerp(hillColors[following], mixed), gently);
    themeLand.lerp(wanted.copy(landColors[theme]).lerp(landColors[following], mixed), gently);
    uniforms.ridge.value.x += (hills.round + (nextHills.round - hills.round) * mixed - uniforms.ridge.value.x) * gently;
    uniforms.ridge.value.y += (hills.snow + (nextHills.snow - hills.snow) * mixed - uniforms.ridge.value.y) * gently;
    uniforms.horizon.value.copy(scene.background);
    laterSky.copy(themeSky).lerp(later.top, later.topMix);
    uniforms.top.value.copy(themeSky).lerp(now.top, now.topMix).lerp(laterSky, ratio);
    uniforms.disk.value.copy(now.disk).lerp(later.disk, ratio);
    wanted.copy(now.hills).lerp(later.hills, ratio);
    uniforms.hills.value.copy(themeHills).multiply(wanted);
    uniforms.land.value.copy(themeLand).multiply(wanted.lerp(daylightColor, 0.5)); // 땅은 밤에도 산만큼 어두워지지 않는다
    uniforms.stars.value = now.stars + (later.stars - now.stars) * ratio;
    if (!reducedMotion.matches) uniforms.twinkle.value = time * Math.PI * 2 * 60;
    backdrop.setTime(time);

    light.color.copy(now.light).lerp(later.light, ratio);
    light.intensity = now.lightPower + (later.lightPower - now.lightPower) * ratio;
    sun.color.copy(now.sun).lerp(later.sun, ratio);
    sun.intensity = now.sunPower + (later.sunPower - now.sunPower) * ratio;
    const daylight = sun.intensity / 1.6;
    // 눈송이는 둘레의 빛을 고루 받고 햇빛은 절반쯤 받는 흰 종이로 본다
    atmosphere.snowTint.value.copy(light.color).multiplyScalar(light.intensity / Math.PI)
      .add(wanted.copy(sun.color).multiplyScalar((sun.intensity / Math.PI) * 0.7));
    // 노을빛을 그대로 받으면 눈이 아니라 불티처럼 보이므로, 밝기는 두고 빛깔만 흰색 쪽으로 당긴다
    const { r, g, b } = atmosphere.snowTint.value;
    atmosphere.snowTint.value.lerp(wanted.setScalar(Math.max(r, g, b)), 0.65);
    sun.color.lerp(forestSun, forest * 0.5);
    sun.intensity *= 1 + forest * 0.35;
    light.intensity *= 1 - forest * 0.14;
    atmosphere.sunbeam.value = forest * daylight * daylight;
    atmosphere.shafts = forest * (now.shafts + (later.shafts - now.shafts) * ratio);
    if (!reducedMotion.matches) atmosphere.sway.value = Math.sin(time * Math.PI * 48) * 0.02;
    // 선은 빛을 받지 않으므로 밤에 혼자 밝아 보이지 않게 함께 어둡게 한다
    lineMaterial.color.copy(now.line).lerp(later.line, ratio);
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

// ── 종이접기 도구 ──
// 주인공 넷, 악당, 산 정상이 함께 쓰는 종이 재질과 접는 방법
function createPaperKit(THREE, grain) {
  // 소품과 같은 종류의 재질이라 빛이 번들거리지 않는 종이로 보인다
  const paper = new THREE.MeshLambertMaterial({
    vertexColors: true, flatShading: true, map: grain, bumpMap: grain, bumpScale: 5,
  });
  const { Vector3 } = THREE;
  const toRadians = THREE.MathUtils.degToRad;

  // 종이 면을 모아 하나의 모양으로 만든다. 세모는 점 셋, 네모는 점 넷으로 적는다.
  // 면의 앞뒤는 적은 순서와 상관없이 그 조각의 가운데에서 바깥을 보도록 맞춘다.
  function fold(...pieces) {
    const positions = [];
    const colors = [];
    const uvs = [];
    const normal = new Vector3();
    const edge = new Vector3();
    for (const { points, faces } of pieces) {
      const spots = points.map((point) => new Vector3(...point));
      const middle = spots.reduce((sum, spot) => sum.add(spot), new Vector3()).divideScalar(spots.length);
      for (const [color, ...corners] of faces) {
        const { r, g, b } = new THREE.Color(color);
        for (let i = 2; i < corners.length; i++) {
          const triangle = [corners[0], corners[i - 1], corners[i]].map((index) => spots[index]);
          normal.subVectors(triangle[1], triangle[0]).cross(edge.subVectors(triangle[2], triangle[0]));
          if (normal.dot(edge.subVectors(triangle[0], middle)) < 0) {
            triangle.reverse();
            normal.negate();
          }
          // 면이 바라보는 쪽에서 종이 결을 곧게 비춘다. 가까이서 보는 주인공이라 소품보다 결을 촘촘히 입힌다.
          const [nx, ny, nz] = normal.toArray().map(Math.abs);
          for (const { x, y, z } of triangle) {
            positions.push(x, y, z);
            colors.push(r, g, b);
            uvs.push((nx > ny && nx > nz ? z : x) / 1.1, (ny > nx && ny > nz ? z : y) / 1.1);
          }
        }
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.computeVertexNormals();
    return geometry;
  }

  // 동그란 단추 (눈, 코, 볼, 꼬리 방울)
  function button(x, y, z, radius, color) {
    const ball = new THREE.IcosahedronGeometry(radius, 2).attributes.position;
    const points = Array.from({ length: ball.count }, (_, i) => [ball.getX(i) + x, ball.getY(i) + y, ball.getZ(i) + z]);
    const faces = Array.from({ length: ball.count / 3 }, (_, i) => [color, i * 3, i * 3 + 1, i * 3 + 2]);
    return { points, faces };
  }

  // 좌우가 똑같은 조각. 오른쪽 절반만 적으면 왼쪽은 뒤집어 만든다.
  const mirrored = (points, faces) => [-1, 1].map((side) => ({
    points: points.map(([x, y, z]) => [x * side, y, z]),
    faces,
  }));

  // 둥근 종이 덩어리. 위도(latitudes, 도)마다 한 층씩, 앞(0도)에서 뒤(180도)로 돌며(turns, 도)
  // 꼭짓점을 찍은 오른쪽 절반을 만들고 왼쪽은 뒤집어 붙인다.
  // paint(층, 몇 번째 칸, 접혀 들어간 면인지)로 면마다 색을 정한다. 층이 -1이면 바닥, 층 수와 같으면 꼭대기 면이다.
  function round({ x = 0, y = 0, z = 0, wide, tall, front = 1, back = 1, latitudes, turns, paint }) {
    const lats = latitudes.map(toRadians);
    const angles = turns.map(toRadians);
    const columns = angles.length;
    const points = lats.flatMap((latitude) => angles.map((turn) => {
      const ring = wide * Math.cos(latitude);
      const depth = Math.cos(turn) > 0 ? front : back;
      return [x + ring * Math.sin(turn), y + tall * Math.sin(latitude), z + ring * Math.cos(turn) * depth];
    }));
    const faces = [
      [paint(-1, 0, false), ...angles.keys()],
      [paint(lats.length, 0, false), ...angles.map((_, i) => (lats.length - 1) * columns + i)],
    ];
    for (let layer = 0; layer < lats.length - 1; layer++) {
      for (let i = 0; i < columns - 1; i++) {
        const corner = layer * columns + i;
        const [low, lowNext, high, highNext] = [corner, corner + 1, corner + columns, corner + columns + 1];
        // 대각선을 번갈아 접어 종이를 이리저리 접은 결을 낸다
        const [first, second] = (layer + i) % 2 === 0
          ? [[low, lowNext, highNext], [low, highNext, high]]
          : [[low, lowNext, high], [lowNext, highNext, high]];
        faces.push([paint(layer, i, false), ...first], [paint(layer, i, true), ...second]);
      }
    }
    return mirrored(points, faces);
  }

  // 둥근 덩어리 겉면의 한 점 (눈이나 볼을 붙일 자리)
  function onRound({ x = 0, y = 0, z = 0, wide, tall, front = 1 }, latitude, turn, push = 1) {
    const lat = toRadians(latitude);
    const angle = toRadians(turn);
    const ring = wide * Math.cos(lat) * push;
    return [x + ring * Math.sin(angle), y + tall * Math.sin(lat) * push, z + ring * Math.cos(angle) * front];
  }

  // 두께 있는 납작한 종이. outline은 볼록한 모양의 [가로, 세로] 목록이다.
  // sideways면 몸의 옆면에 붙는 방향(앞뒤·위아래 평면)으로 세운다.
  function flat(outline, thick, [frontColor, backColor = frontColor, rimColor = backColor], { at = [0, 0, 0], sideways = false } = {}) {
    const count = outline.length;
    const points = [thick / 2, -thick / 2].flatMap((depth) =>
      outline.map(([a, b]) => (sideways ? [at[0] + depth, at[1] + b, at[2] + a] : [at[0] + a, at[1] + b, at[2] + depth])),
    );
    const faces = [
      [frontColor, ...outline.keys()],
      [backColor, ...outline.map((_, i) => i + count)],
      ...outline.map((_, i) => [rimColor, i, (i + 1) % count, ((i + 1) % count) + count, i + count]),
    ];
    return { points, faces };
  }

  const part = (geometry, parent, position = [0, 0, 0]) => {
    const mesh = new THREE.Mesh(geometry, paper);
    mesh.position.set(...position);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  return { paper, fold, button, mirrored, round, onRound, flat, part };
}

// 누워 있던 종이가 탁 펴지며 1을 살짝 넘겼다가 자리 잡는 정도 (0 = 누움, 1 = 섬)
function springUp(progress) {
  const p = Math.max(progress, 0) ** 1.3;
  return 1 - Math.exp(-6 * p) * Math.cos(p * Math.PI * 2.5);
}

// ── 주인공 넷 ──
// 고르는 화면의 카드에도 같은 이름과 색을 쓴다
const HEROES = {
  penguin: { name: '펭귄', emoji: '🐧' },
  rabbit: { name: '토끼', emoji: '🐰' },
  dog: { name: '강아지', emoji: '🐶' },
  squirrel: { name: '다람쥐', emoji: '🐿️' },
};

// 넷 모두 같은 뼈대다: 뒤뚱거리는 윗몸(몸통·머리·팔)과 땅을 딛는 두 발.
// 귀, 꼬리, 목도리처럼 친구마다 다른 부분만 따로 움직인다.
function createPlayer(THREE, { grain, reducedMotion, kit }) {
  const player = new THREE.Group(); // 게임이 움직이는 자리. 고른 친구 하나만 이 안에 보인다
  const heroes = {
    penguin: buildPenguin(THREE, kit),
    rabbit: buildCritter(THREE, kit, {
      body: '#f7f1e4', bodyFold: '#e7dccb', belly: '#fffaf1', muzzle: '#fffaf1', nose: '#ec8aa1', cheek: '#f6b8c6',
      paw: '#efe4d2', scarf: '#4f8fd6', scarfFold: '#3a72b6', ears: 'tall', earColor: '#f7f1e4', earInner: '#f4a7b9',
      tail: 'puff', muzzleSize: 0.1,
    }),
    dog: buildCritter(THREE, kit, {
      body: '#dca46a', bodyFold: '#c48a51', belly: '#f6e6cb', muzzle: '#f6e6cb', nose: '#2b2326', cheek: '#f0a58f',
      paw: '#f6e6cb', scarf: '#d9443a', scarfFold: '#b3322b', ears: 'floppy', earColor: '#8d5b36', earInner: '#77492a',
      tail: 'wag', muzzleSize: 0.135,
    }),
    squirrel: buildCritter(THREE, kit, {
      body: '#b86b36', bodyFold: '#9b562a', belly: '#f3dcbd', muzzle: '#f3dcbd', nose: '#3a2620', cheek: '#e8957a',
      paw: '#8c4f27', scarf: null, ears: 'pointy', earColor: '#a95f2f', earInner: '#f0b9a0',
      tail: 'curl', tailColor: '#c97c42', tailFold: '#ad6433', tailTip: '#f1d4a8', muzzleSize: 0.11,
    }),
  };
  for (const hero of Object.values(heroes)) {
    hero.root.visible = false;
    player.add(hero.root);
  }
  let hero = heroes.penguin;

  let time = 0;
  let stride = 0; // 걸음의 어디쯤인지
  let pace = 0; // 0 = 멈춤, 1 = 걷는 중. 두 동작이 뚝 끊기지 않게 서서히 오간다
  let beat = 0; // 발소리 박자. 움직임 줄이기 설정이어도 걸으면 같은 빠르기로 흐른다

  function choose(kind) {
    hero.root.visible = false;
    hero = heroes[kind] ?? heroes.penguin;
    hero.root.visible = true;
    stride = 0;
    pace = 0;
    beat = 0;
  }
  choose('penguin');

  function update(walking, delta) {
    // 움직임 줄이기 설정이면 반듯하게 선 채로 이동만 한다
    const still = reducedMotion.matches;
    time += delta;
    pace += ((walking && !still ? 1 : 0) - pace) * smoothing(12, delta);
    stride = pace > 0.01 ? stride + delta * 11 : 0;
    const rest = still ? 0 : 1 - pace;
    const step = Math.sin(stride);
    const breath = Math.sin(time * 2.4);

    // 걸음이 반 바퀴(π)를 넘을 때마다 들려 있던 발이 땅에 닿는다.
    // 프레임이 늦게 와도 넘은 것을 놓치지 않도록, 이전 박자와 지금 박자를 비교한다.
    const lastBeat = beat;
    beat = still ? (walking ? beat + delta * 11 : 0) : stride;
    const steppedHard = still ? walking : pace > 0.3;
    let landed = 0; // -1 = 왼발, 1 = 오른발, 0 = 이번 프레임에는 닿지 않음
    if (steppedHard && Math.floor(beat / Math.PI) > Math.floor(lastBeat / Math.PI)) {
      landed = Math.floor(lastBeat / Math.PI) % 2 === 0 ? 1 : -1;
    }

    // 네 발 친구는 동물마다 다른 걸음새를 스스로 움직인다 (buildCritter의 move)
    if (hero.move) {
      const own = hero.move({ time, stride, pace, rest, breath, still, delta });
      return own ?? landed;
    }

    const { upper, torso, head, arms, feet, footFront, bounce } = hero;
    // 한 발을 들어 앞으로 내딛는 동안 다른 발은 땅을 딛고 뒤로 밀린다
    for (const { side, mesh } of feet) {
      const lift = Math.max(step * side, 0);
      mesh.position.y = 0.005 + lift * 0.085 * pace;
      mesh.position.z = footFront - Math.cos(stride) * side * 0.09 * pace;
      mesh.rotation.x = -lift * 0.35 * pace;
    }

    // 몸은 딛고 있는 발 쪽으로 기울며 뒤뚱거리고, 걸음마다 통통 튄다
    upper.rotation.z = step * 0.13 * pace;
    upper.rotation.y = Math.cos(stride) * 0.1 * pace;
    upper.position.y = Math.abs(step) * bounce * pace + (breath + 1) * 0.008 * rest;
    torso.scale.x = 1 + breath * 0.018 * rest;
    torso.scale.z = 1 + breath * 0.018 * rest;

    // 걸을 때 머리는 몸보다 덜 기울고, 서 있을 때는 천천히 갸웃거린다
    head.rotation.z = -step * 0.06 * pace + Math.sin(time * 0.8) * 0.11 * rest;
    head.rotation.y = -Math.cos(stride) * 0.06 * pace + Math.sin(time * 0.47) * 0.16 * rest;
    head.rotation.x = Math.sin(time * 2.4 - 0.6) * 0.02 * rest;

    for (const { side, mesh } of arms) {
      if (hero.wings) {
        // 펭귄 날개는 옆으로 파닥인다
        const flap = 0.22 + Math.sin(stride * 2) * 0.16 + step * side * 0.14;
        mesh.rotation.z = side * (0.66 + flap * pace + breath * 0.045 * rest);
        mesh.rotation.x = Math.cos(stride) * side * 0.22 * pace;
      } else {
        // 앞발은 걸음과 엇갈려 앞뒤로 흔든다
        mesh.rotation.x = Math.cos(stride) * side * 0.7 * pace;
        mesh.rotation.z = side * (0.18 + breath * 0.03 * rest);
      }
    }
    hero.animate?.({ time, stride, step, pace, rest, breath, still });
    return landed;
  }

  return { player, update, choose };
}

// 아기 펭귄: 공처럼 둥글고 통통하다
function buildPenguin(THREE, { fold, button, mirrored, part }) {
  const {
    penguin: NAVY, penguinFold: FOLD, penguinCream: CREAM, penguinBeak: BEAK, penguinBeakFold: BEAK_FOLD, penguinInk: INK,
  } = COLORS;
  const root = new THREE.Group();
  const upper = new THREE.Group(); // 뒤뚱거리는 윗몸. 발은 땅을 딛고 있도록 따로 둔다
  root.add(upper);

  // 몸통: 키보다 옆으로 넓은 공. 앞은 크림색 배, 옆과 뒤는 남색이다.
  // 공의 위도(아래 -78도 ~ 위 78도)마다 한 층씩, 앞(0도)에서 뒤(180도)로 돌며 꼭짓점을 찍는다.
  // 배 쪽은 동그란 공 그대로 두어 얼굴을 가리지 않고, 옆구리와 등 쪽은 머리 높이까지 봉긋하게 채워
  // 뒤에서 봐도 머리와 몸이 목 없이 한 덩어리로 이어지게 한다.
  const BODY_MIDDLE = 0.33; // 공의 가운데 높이
  const BODY_WIDE = 0.46; // 가장 넓은 곳의 반지름
  const BODY_TALL = 0.335; // 가운데에서 아래 끝, 배 쪽 위 끝까지
  const BACK_TALL = 0.42; // 등 쪽은 가운데에서 위 끝까지 이만큼 올라온다
  const latitudes = [-78, -50, -22, 8, 37, 60, 78].map(THREE.MathUtils.degToRad);
  const turns = [0, 26, 52, 78, 104, 130, 155, 180].map(THREE.MathUtils.degToRad);
  const columns = turns.length;
  const bodyPoints = latitudes.flatMap((latitude, layer) =>
    turns.map((turn, i) => {
      // 배 한가운데의 꼭짓점은 층마다 좌우로 어긋나게 두어, 면이 바둑판처럼 가지런해지지 않게 한다
      const angle = i === 1 ? turn + (layer % 2 === 0 ? 0.24 : -0.24) : turn;
      const back = latitude > 0 ? Math.min(1 - Math.cos(turn), 1) : 0; // 0 = 배 쪽, 1 = 옆구리와 등 쪽
      const y = BODY_MIDDLE + Math.sin(latitude) * (latitude > 0 ? BODY_TALL + (BACK_TALL - BODY_TALL) * back : BODY_TALL);
      const round = BODY_WIDE * Math.cos(latitude) ** (1 - 0.55 * back);
      return [round * Math.sin(angle), y, round * Math.cos(angle) * 0.95];
    }),
  );
  const bodyFaces = [[NAVY, ...turns.keys()], [NAVY, ...turns.map((_, i) => (latitudes.length - 1) * columns + i)]];
  for (let layer = 0; layer < latitudes.length - 1; layer++) {
    for (let i = 0; i < columns - 1; i++) {
      const corner = layer * columns + i;
      const [low, lowNext, high, highNext] = [corner, corner + 1, corner + columns, corner + columns + 1];
      // 대각선을 번갈아 접어 종이를 이리저리 접은 결을 낸다
      const [first, second] = (layer + i) % 2 === 0
        ? [[low, lowNext, highNext], [low, highNext, high]]
        : [[low, lowNext, high], [lowNext, highNext, high]];
      const belly = i < 2;
      bodyFaces.push([belly ? CREAM : NAVY, ...first], [belly ? CREAM : FOLD, ...second]);
    }
  }
  const torso = part(fold(
    ...mirrored(bodyPoints, bodyFaces),
    // 짧은 꽁지
    ...mirrored(
      [[0, 0.23, -0.3], [0.09, 0.14, -0.27], [0, 0.08, -0.25], [0, 0.15, -0.46]],
      [[FOLD, 0, 1, 3], [NAVY, 1, 2, 3], [NAVY, 0, 1, 2]],
    ),
  ), upper, [0, 0, 0]);

  // 머리: 이마의 남색이 부리까지 뾰족하게 내려와 두 볼을 나눈다
  const head = part(fold(
    ...mirrored(
      [
        [0, -0.2, 0.23], [0.2, -0.2, 0.16], [0.28, -0.2, -0.04], [0, -0.2, -0.25], // 0~3 턱
        [0, -0.05, 0.31], [0.29, -0.06, 0.15], [0.36, -0.03, -0.05], [0.21, -0.02, -0.28], [0, -0.02, -0.32], // 4~8 볼
        [0.07, 0.13, 0.285], [0.235, 0.14, 0.185], [0.32, 0.13, -0.01], [0.19, 0.15, -0.24], [0, 0.15, -0.28], // 9~13 이마
        [0, 0.15, 0.3], [0.17, 0.27, 0.11], [0.16, 0.27, -0.12], [0, 0.315, 0.11], [0, 0.31, -0.13], // 14~18 볼록한 정수리
      ],
      [
        [CREAM, 0, 1, 4], [CREAM, 1, 5, 4], [CREAM, 4, 5, 10], [CREAM, 4, 10, 9],
        [NAVY, 4, 9, 14], [FOLD, 14, 9, 15], [NAVY, 14, 15, 17], [NAVY, 9, 10, 15], [FOLD, 10, 11, 15],
        [FOLD, 1, 2, 5], [NAVY, 2, 6, 5], [FOLD, 5, 6, 11], [NAVY, 5, 11, 10],
        [NAVY, 2, 3, 7], [FOLD, 2, 7, 6], [NAVY, 3, 8, 7], [NAVY, 6, 7, 11], [FOLD, 7, 12, 11],
        [NAVY, 7, 8, 13], [FOLD, 7, 13, 12], [NAVY, 11, 12, 16], [FOLD, 11, 16, 15],
        [NAVY, 12, 13, 18], [FOLD, 12, 18, 16], [FOLD, 15, 16, 18, 17], [NAVY, 0, 1, 2, 3],
      ],
    ),
    // 부리: 위아래 색이 조금 다른 네모뿔
    ...mirrored(
      [[0, 0.045, 0.295], [0.09, -0.035, 0.28], [0, -0.1, 0.265], [0, -0.035, 0.44]],
      [[BEAK, 0, 1, 3], [BEAK_FOLD, 1, 2, 3], [BEAK, 0, 1, 2]],
    ),
    ...[-1, 1].flatMap((side) => [
      button(side * 0.165, 0.042, 0.203, 0.062, INK),
      button(side * 0.165 + 0.015, 0.066, 0.254, 0.015, '#ffffff'),
    ]),
  ), upper, [0, 0.66, 0]); // 머리를 몸에 반쯤 파묻어 목 없이 한 덩어리의 공처럼 보이게 한다

  // 날개: 어깨에 매달린 납작한 종이. 끝으로 갈수록 좁아진다.
  const arms = [-1, 1].map((side) => {
    const outline = [[0, 0.03, 0.08], [0, 0.03, -0.08], [0.02, -0.22, -0.1], [0.04, -0.4, -0.06], [0.02, -0.2, 0.07]];
    const points = [0.025, -0.015].flatMap((thick) => outline.map(([x, y, z]) => [side * (x + thick), y, z]));
    return {
      side,
      mesh: part(fold({
        points,
        faces: [
          [NAVY, 0, 1, 2, 4], [FOLD, 2, 3, 4], [FOLD, 5, 6, 7, 9], [NAVY, 7, 8, 9],
          ...[0, 1, 2, 3, 4].map((i) => [FOLD, i, (i + 1) % 5, ((i + 1) % 5) + 5, i + 5]),
        ],
      }), upper, [side * 0.36, 0.5, -0.01]),
    };
  });

  // 발: 가운데가 접힌 발가락 두 갈래를 벌려 붙인 오리발. 한 모양을 양쪽이 함께 쓴다.
  const webbed = fold(...[-0.42, 0.42].map((turn) => ({
    points: [[0, 0, -0.07], [-0.06, 0, 0.13], [0, 0, 0.19], [0.06, 0, 0.13], [0, 0.07, 0.03]]
      .map(([x, y, z]) => [x * Math.cos(turn) + z * Math.sin(turn), y, z * Math.cos(turn) - x * Math.sin(turn)]),
    faces: [[BEAK, 0, 1, 4], [BEAK, 1, 2, 4], [BEAK_FOLD, 2, 3, 4], [BEAK_FOLD, 3, 0, 4], [BEAK_FOLD, 0, 1, 2, 3]],
  })));
  const feet = [-1, 1].map((side) => {
    const mesh = part(webbed, root, [side * 0.19, 0.005, 0.2]);
    mesh.rotation.y = side * 0.3;
    mesh.scale.setScalar(1.15);
    return { side, mesh };
  });

  return { root, upper, torso, head, arms, feet, footFront: 0.2, bounce: 0.035, wings: true };
}

// 토끼·강아지·다람쥐: 네 발로 걷는 둥근 종이 인형. 귀와 꼬리, 목도리로 서로 구별한다.
// 앞(+z)으로 누운 몸통 앞쪽 위에 큰 머리를 얹고, 네 다리는 엉덩이·어깨 높이에 매단다.
function buildCritter(THREE, kit, look) {
  const { fold, button, round, onRound, flat, part } = kit;
  const INK = COLORS.penguinInk;
  const root = new THREE.Group();
  const upper = new THREE.Group();
  root.add(upper);

  // 몸통: 앞뒤로 긴 통통한 달걀. 아랫배와 가슴은 밝은 색, 나머지는 몸 색이다.
  const torso = part(fold(...round({
    y: 0.42, wide: 0.27, tall: 0.24, front: 1.45, back: 1.4,
    latitudes: [-80, -50, -20, 12, 42, 70, 85], turns: [0, 26, 54, 84, 116, 150, 180],
    paint: (layer, i, folded) => (layer <= 0 || (i < 2 && layer <= 2) ? look.belly : folded ? look.bodyFold : look.body),
  })), upper);

  // 머리: 몸통 위에 얹은 공. 앞 아래에 주둥이, 그 끝에 코를 붙인다.
  const skull = { wide: 0.3, tall: 0.27, front: 0.96 };
  const muzzle = { y: -0.075, z: 0.2, wide: look.muzzleSize, tall: look.muzzleSize * 0.72, front: 1.15 };
  const eye = onRound(skull, 14, 31, 0.97);
  const cheek = onRound(skull, -14, 52, 0.95);
  const head = part(fold(
    ...round({
      ...skull, back: 0.92,
      latitudes: [-80, -48, -16, 16, 48, 80], turns: [0, 30, 62, 95, 130, 180],
      paint: (layer, i, folded) => (folded ? look.bodyFold : look.body),
    }),
    ...round({
      ...muzzle, back: 1,
      latitudes: [-70, -28, 14, 56], turns: [0, 45, 90, 135, 180],
      paint: () => look.muzzle,
    }),
    button(0, muzzle.y + muzzle.tall * 0.45, muzzle.z + muzzle.wide * muzzle.front - 0.012, look.muzzleSize * 0.34, look.nose),
    ...[-1, 1].flatMap((side) => [
      button(side * eye[0], eye[1], eye[2], 0.046, INK),
      button(side * eye[0] + side * 0.012, eye[1] + 0.02, eye[2] + 0.036, 0.013, '#ffffff'),
      button(side * cheek[0], cheek[1], cheek[2], 0.04, look.cheek),
    ]),
  ), upper, [0, 0.74, 0.36]);

  // 귀: 머리를 따라 기울도록 머리에 붙인다
  const ears = [-1, 1].map((side) => {
    let mesh;
    if (look.ears === 'tall') {
      // 토끼: 위로 길게 선 귀, 안쪽은 분홍
      mesh = part(fold(
        flat([[-0.06, 0], [0.06, 0], [0.078, 0.2], [0.045, 0.39], [0, 0.44], [-0.045, 0.39], [-0.078, 0.2]], 0.045, [look.earColor, look.bodyFold, look.bodyFold]),
        flat([[-0.035, 0.03], [0.035, 0.03], [0.048, 0.2], [0.025, 0.35], [0, 0.38], [-0.025, 0.35], [-0.048, 0.2]], 0.01, [look.earInner], { at: [0, 0, 0.026] }),
      ), head, [side * 0.12, 0.2, -0.03]);
      mesh.userData.rest = [-0.12, 0, -side * 0.16];
    } else if (look.ears === 'floppy') {
      // 강아지: 머리 옆으로 축 늘어진 복슬귀
      mesh = part(fold(
        flat([[0.07, 0.02], [-0.07, 0.02], [-0.09, -0.13], [-0.04, -0.27], [0.03, -0.28], [0.09, -0.14]], 0.06, [look.earColor, look.earInner, look.earInner], { sideways: true }),
      ), head, [side * 0.27, 0.13, -0.02]);
      mesh.userData.rest = [0, 0, side * 0.22];
    } else {
      // 다람쥐: 작고 뾰족한 귀
      mesh = part(fold(
        flat([[-0.065, 0], [0.065, 0], [0.012, 0.17]], 0.045, [look.earColor, look.bodyFold, look.bodyFold]),
        flat([[-0.035, 0.02], [0.035, 0.02], [0.006, 0.12]], 0.01, [look.earInner], { at: [0, 0, 0.026] }),
      ), head, [side * 0.15, 0.21, -0.05]);
      mesh.userData.rest = [-0.1, 0, -side * 0.28];
    }
    mesh.rotation.set(...mesh.userData.rest);
    return { side, mesh };
  });

  // 다리: 어깨와 엉덩이에 매달아 그 자리를 축으로 앞뒤로 흔든다. 발끝은 발바닥 색이다.
  // 토끼는 뒷다리가 길고 큼직해 깡충 뛰기 좋게 생겼다.
  const legShape = fold(...round({
    y: -0.14, wide: 0.085, tall: 0.15,
    latitudes: [-85, -50, -10, 40, 80], turns: [0, 60, 120, 180],
    paint: (layer, i, folded) => (layer <= 0 ? look.paw : folded ? look.bodyFold : look.body),
  }));
  const legs = [
    [-1, true], [1, true], [-1, false], [1, false],
  ].map(([side, front]) => {
    const mesh = part(legShape, upper, [side * 0.15, 0.29, front ? 0.24 : -0.22]);
    if (!front && look.ears === 'tall') mesh.scale.set(1.25, 1, 1.6);
    return { side, front, mesh };
  });

  // 목도리: 목에 두른 띠와, 앞에 매듭지어 늘어뜨린 두 자락
  const scarfTails = [];
  if (look.scarf) {
    const band = [];
    const bandFaces = [];
    const around = 12;
    for (let i = 0; i < around; i++) {
      const angle = (i / around) * Math.PI * 2;
      band.push([Math.sin(angle) * 0.2, 0.055, Math.cos(angle) * 0.2], [Math.sin(angle) * 0.25, -0.055, Math.cos(angle) * 0.25]);
    }
    for (let i = 0; i < around; i++) {
      const next = (i + 1) % around;
      bandFaces.push([i % 2 ? look.scarfFold : look.scarf, i * 2, next * 2, next * 2 + 1, i * 2 + 1]);
    }
    // 앞으로 기운 목을 따라 띠도 앞쪽이 낮게 기운다
    const collar = part(fold(
      { points: band, faces: bandFaces },
      flat([[-0.06, -0.04], [0.06, -0.04], [0.06, 0.04], [-0.06, 0.04]], 0.06, [look.scarf, look.scarfFold], { at: [0.08, 0, 0.24] }),
    ), upper, [0, 0.56, 0.36]);
    collar.rotation.x = 0.6;
    for (const [x, length, lean] of [[0.06, 0.2, 0.12], [0.12, 0.16, -0.18]]) {
      const tail = part(fold(
        flat([[-0.045, 0], [0.045, 0], [0.05, -length], [-0.05, -length]], 0.03, [look.scarf, look.scarfFold, look.scarfFold]),
      ), upper, [x, 0.43, 0.55]);
      tail.userData.lean = lean;
      tail.rotation.set(-0.25, 0, lean);
      scarfTails.push(tail);
    }
  }

  // 꼬리
  let tail = null;
  if (look.tail === 'puff') {
    // 토끼: 동그란 솜방울
    tail = part(fold(button(0, 0, 0, 0.1, look.belly)), upper, [0, 0.48, -0.38]);
  } else if (look.tail === 'wag') {
    // 강아지: 위로 치켜든 짧은 꼬리. 밑동을 축으로 좌우로 흔든다
    tail = part(fold(...kit.mirrored(
      [[0, 0, 0.045], [0.045, 0, 0], [0, 0, -0.045], [0.012, 0.28, -0.1], [0, 0.29, -0.11]],
      [[look.bodyFold, 0, 1, 3, 4], [look.body, 1, 2, 4, 3], [look.body, 0, 1, 2]],
    )), upper, [0, 0.5, -0.34]);
    tail.rotation.x = -0.55;
  } else if (look.tail === 'curl') {
    // 다람쥐: 등 뒤로 크게 말아 올린 꼬리. 마디마다 따로 접어 붙인다
    const path = [[0, 0, 0], [0, 0.1, -0.16], [0, 0.28, -0.27], [0, 0.48, -0.29], [0, 0.66, -0.22], [0, 0.77, -0.08], [0, 0.76, 0.06], [0, 0.67, 0.13]];
    const sizes = [0.08, 0.13, 0.16, 0.175, 0.17, 0.15, 0.11, 0.05];
    const ring = (index) => {
      const [, y, z] = path[index];
      const before = path[Math.max(index - 1, 0)];
      const after = path[Math.min(index + 1, path.length - 1)];
      const ty = after[1] - before[1];
      const tz = after[2] - before[2];
      const length = Math.hypot(ty, tz);
      // 꼬리가 나아가는 방향에 수직인 고리
      const upY = -tz / length;
      const upZ = ty / length;
      return Array.from({ length: 6 }, (_, k) => {
        const angle = (k / 6) * Math.PI * 2 + 0.3;
        return [Math.cos(angle) * sizes[index] * 0.95, y + Math.sin(angle) * sizes[index] * upY, z + Math.sin(angle) * sizes[index] * upZ];
      });
    };
    const segments = [];
    for (let s = 0; s < path.length - 1; s++) {
      const points = [...ring(s), ...ring(s + 1)];
      const tip = s >= path.length - 3;
      const faces = Array.from({ length: 6 }, (_, k) => [
        tip ? look.tailTip : k % 2 ? look.tailFold : look.tailColor, k, (k + 1) % 6, ((k + 1) % 6) + 6, k + 6,
      ]);
      if (s === path.length - 2) faces.push([look.tailTip, 6, 7, 8, 9, 10, 11]);
      segments.push({ points, faces });
    }
    // 뒤에서 봐도 머리가 보이도록 꼬리를 조금 뒤로 젖힌다
    tail = part(fold(...segments), upper, [0, 0.4, -0.36]);
    tail.userData.lean = -0.3;
    tail.rotation.x = tail.userData.lean;
  }

  // ── 걸음새: 동물마다 실제처럼 ──
  // 강아지: 대각선 두 발씩 종종걸음(트롯). 몸은 좌우로 뒤뚱이지 않고 위아래로만 가볍게 튀며, 발을 들 때 무릎을 접듯 다리가 짧아진다.
  // 토끼: 뒷발로 박차 공중에 떴다가 앞발부터 내려앉고, 뒷발을 앞으로 모아 다시 웅크린다. 뜰 때는 코가 들리고 내려앉을 때는 숙여진다.
  // 다람쥐: 토끼처럼 튀어 나가되 더 빠르고 낮게, 몸을 쭉 늘였다 오므리며 꼬리를 물결처럼 흔든다.
  const gait = look.ears === 'tall' ? 'hop' : look.tail === 'curl' ? 'bound' : 'trot';
  const GAIT = {
    trot: { rate: 1.35 },
    hop: { rate: 0.62, height: 0.24, pitch: 0.32, back: 0.85, front: 0.75 },
    bound: { rate: 0.95, height: 0.12, pitch: 0.22, back: 0.9, front: 0.8 },
  }[gait];
  const TAU = Math.PI * 2;
  let lastCycle = 0;
  let landingSide = 1;
  let air = 0; // 공중에 뜬 정도 (0~1). 귀와 꼬리가 따라 움직인다

  function move({ time, stride, pace, rest, breath, still }) {
    const cycle = stride * GAIT.rate; // 이 동물의 걸음 한 바퀴가 2π
    let landed;
    if (gait === 'trot') {
      air = 0;
      for (const { side, front, mesh } of legs) {
        const phase = cycle + ((side < 0) === front ? 0 : Math.PI);
        // 앞으로 내딛는 동안(스윙)은 발을 들어 다리가 짧아지고, 땅을 딛는 동안은 쭉 펴진 채 뒤로 민다
        const swing = Math.max(Math.cos(phase), 0);
        mesh.rotation.x = -Math.sin(phase) * 0.55 * pace;
        mesh.scale.y = 1 - swing * 0.32 * pace;
      }
      // 한 바퀴에 두 번(대각선 두 쌍이 번갈아 디딜 때마다) 통통
      upper.position.y = (1 - Math.cos(cycle * 2)) * 0.02 * pace + (breath + 1) * 0.006 * rest;
      upper.rotation.x = Math.sin(cycle * 2) * 0.03 * pace;
      upper.rotation.z = 0;
      head.rotation.x = -Math.sin(cycle * 2 + 0.6) * 0.07 * pace;
    } else {
      // t: 한 번 뛰는 동안의 위치 (0 = 박차기, 0~0.5 공중, 약 0.45 앞발 착지, 0.5~1 뒷발을 모으며 웅크림)
      const t = ((cycle / TAU) % 1 + 1) % 1;
      air = Math.max(Math.sin(t * TAU), 0) * pace;
      upper.position.y = air * GAIT.height + (breath + 1) * 0.006 * rest;
      // 뜰 때 코가 들리고(-) 내려앉을 때 숙여진다(+)
      upper.rotation.x = -Math.cos(t * TAU) * GAIT.pitch * pace;
      upper.rotation.z = 0;
      const backAngle = Math.cos((t - 0.12) * TAU) * GAIT.back; // + = 뒤로 쭉 뻗음 (박차기), - = 배 밑으로 모음
      const frontAngle = -Math.sin(t * TAU) * GAIT.front; // - = 앞으로 뻗어 내려앉을 자리를 찾음
      for (const { front, mesh } of legs) {
        mesh.rotation.x = (front ? frontAngle : backAngle) * pace;
        // 웅크릴 때(뒷발을 모을 때) 다리가 접힌다
        mesh.scale.y = 1 - (front ? 0 : Math.max(-backAngle, 0) * 0.35) * pace;
      }
      if (gait === 'bound') torso.scale.z = 1 + (air - 0.3) * 0.16 * pace; // 공중에서는 몸을 쭉 늘인다
      head.rotation.x = Math.cos(t * TAU) * GAIT.pitch * 0.6 * pace; // 머리는 몸보다 덜 끄덕여 앞을 본다
      // 앞발이 땅에 닿는 순간에 발소리
      const lastT = ((lastCycle / TAU) % 1 + 1) % 1;
      if (pace > 0.3 && lastT < 0.45 && t >= 0.45 && cycle > lastCycle) {
        landingSide = -landingSide;
        landed = landingSide;
      } else {
        landed = 0;
      }
      // 움직임 줄이기 설정이면 몸은 가만히 미끄러지므로, 발소리는 기본 박자를 따른다
      if (still) landed = undefined;
    }
    lastCycle = cycle;
    torso.scale.x = 1 + breath * 0.018 * rest;
    head.rotation.z = Math.sin(time * 0.8) * 0.1 * rest;
    head.rotation.y = Math.sin(time * 0.47) * 0.16 * rest;
    animate({ time, cycle, pace, rest, breath, still });
    return landed;
  }

  // 귀, 꼬리, 목도리 자락의 움직임
  function animate({ time, cycle, pace, rest, breath, still }) {
    const bob = Math.abs(Math.sin(cycle * 2));
    for (const { side, mesh } of ears) {
      const [rx, ry, rz] = mesh.userData.rest;
      if (look.ears === 'floppy') {
        // 종종걸음마다 귀가 팔랑팔랑 들썩인다
        mesh.rotation.z = rz + side * (bob * 0.4 * pace + Math.sin(time * 1.7 + side) * 0.05 * rest);
      } else {
        // 뛰어오르면 바람에 귀가 뒤로 젖혀진다
        mesh.rotation.x = rx - air * 0.55 + Math.sin(time * 1.3 + side) * 0.04 * rest;
        mesh.rotation.z = rz;
      }
      mesh.rotation.y = ry;
    }
    if (tail && !still) {
      if (look.tail === 'wag') {
        // 강아지 꼬리는 늘 살랑거리고, 걸을 때는 더 빠르고 크게 흔든다
        tail.rotation.z = Math.sin(time * (8 + pace * 10)) * (0.3 + pace * 0.25);
      } else if (look.tail === 'curl') {
        // 다람쥐 꼬리는 뛸 때 물결치듯 위아래로 출렁인다
        tail.rotation.x = tail.userData.lean + Math.sin(cycle - 1.2) * 0.28 * pace + breath * 0.03 * rest;
        tail.rotation.z = Math.sin(time * 1.2) * 0.06 * rest;
      } else {
        tail.position.y = 0.48 + air * 0.03;
      }
    }
    for (const scarfTail of scarfTails) {
      // 목도리 자락은 몸이 뜰 때 뒤로 날린다
      scarfTail.rotation.x = -0.25 - (air * 0.6 + bob * 0.2) * pace;
      scarfTail.rotation.z = scarfTail.userData.lean + Math.sin(cycle) * 0.08 * pace;
    }
  }

  return { root, upper, torso, head, arms: [], feet: [], legs, move };
}

// ── 악당: 심술 까마귀 ──
// 짙은 차콜색 몸에 빨간 망토와 빨간 눈썹. 두 발을 모아 통통 뛰며 쫓아온다.
const VILLAIN_COLORS = {
  body: '#3a3a43', fold: '#2a2a31', belly: '#53535f', beak: '#eab04b', beakFold: '#c98d2e',
  cape: '#d8383a', capeFold: '#a72a2d', brow: '#d0282f', feet: '#e09a3c',
};
function createVillain(THREE, kit) {
  const { fold, button, round, onRound, flat, part, mirrored } = kit;
  const C = VILLAIN_COLORS;
  const group = new THREE.Group();
  const body = new THREE.Group(); // 뛰어오르고 기우는 부분
  group.add(body);

  part(fold(
    ...round({
      y: 0.4, wide: 0.37, tall: 0.37, front: 0.95, back: 1.08,
      latitudes: [-80, -48, -16, 16, 48, 80], turns: [0, 30, 62, 95, 130, 180],
      paint: (layer, i, folded) => (i < 2 && layer >= 1 && layer <= 2 ? C.belly : folded ? C.fold : C.body),
    }),
    // 뒤로 뻗은 꽁지깃
    ...mirrored([[0, 0.34, -0.34], [0.12, 0.3, -0.36], [0, 0.22, -0.34], [0, 0.42, -0.62]],
      [[C.fold, 0, 1, 3], [C.body, 1, 2, 3], [C.body, 0, 1, 2]]),
  ), body);

  const skull = { wide: 0.27, tall: 0.25, front: 0.96 };
  const eye = onRound(skull, 12, 30, 0.96);
  const head = part(fold(
    ...round({
      ...skull, back: 0.95,
      latitudes: [-80, -45, -10, 25, 58, 82], turns: [0, 32, 64, 98, 135, 180],
      paint: (layer, i, folded) => (folded ? C.fold : C.body),
    }),
    // 앞으로 뾰족한 부리
    ...mirrored([[0, 0.02, 0.22], [0.08, -0.05, 0.2], [0, -0.12, 0.2], [0, -0.05, 0.44]],
      [[C.beak, 0, 1, 3], [C.beakFold, 1, 2, 3], [C.beak, 0, 1, 2]]),
    // 흰 눈에 안쪽으로 몰린 검은 눈동자, 안쪽 끝이 내려간 빨간 눈썹: 심술궂게 째려보는 얼굴
    ...[-1, 1].flatMap((side) => [
      button(side * eye[0], eye[1], eye[2], 0.06, '#fbf7ee'),
      button(side * (eye[0] - 0.018), eye[1] - 0.008, eye[2] + 0.045, 0.03, COLORS.penguinInk),
      flat([[-0.075, -0.01], [0.075, 0.03], [0.075, 0.065], [-0.075, 0.025]].map(([a, b]) => [a * side, b]), 0.035,
        [C.brow, C.capeFold], { at: [side * eye[0], eye[1] + 0.045, eye[2] + 0.015] }),
    ]),
    // 정수리의 삐죽한 깃털
    flat([[-0.04, 0], [0.04, 0], [0.07, 0.15], [0, 0.1], [-0.03, 0.16]], 0.03, [C.body, C.fold], { at: [0, 0.22, -0.02] }),
  ), body, [0, 0.86, 0.02]);

  // 빨간 작은 망토: 목둘레에서 등을 감싸며 내려오고, 아랫단은 뾰족뾰족 접혔다.
  // 쫓아올 때 화면에는 주로 등이 보이므로, 멀리서도 '빨간 망토의 까만 새'로 알아보게 한다.
  const capeTurns = [-75, -50, -25, 0, 25, 50, 75].map(THREE.MathUtils.degToRad);
  const capePoints = capeTurns.flatMap((turn, i) => [
    [Math.sin(turn) * 0.23, 0, -Math.cos(turn) * 0.23],
    [Math.sin(turn) * 0.43, i % 2 ? -0.36 : -0.44, -Math.cos(turn) * 0.43],
  ]);
  const capeFaces = capeTurns.slice(1).map((_, i) => [i % 2 ? C.capeFold : C.cape, i * 2, i * 2 + 2, i * 2 + 3, i * 2 + 1]);
  const cape = part(fold(
    { points: capePoints, faces: capeFaces },
    // 목에 두른 망토 깃
    flat([[-0.17, -0.03], [0.17, -0.03], [0.15, 0.04], [-0.15, 0.04]], 0.05, [C.cape, C.capeFold], { at: [0, 0.01, 0.2] }),
  ), body, [0, 0.72, 0]);

  const wings = [-1, 1].map((side) => {
    const mesh = part(fold(
      flat([[0.08, 0], [-0.1, 0.02], [-0.18, -0.24], [0.02, -0.3]], 0.04, [C.body, C.fold, C.fold], { sideways: true }),
    ), body, [side * 0.36, 0.55, 0]);
    return { side, mesh };
  });

  // 가는 다리와 세 갈래 발
  const foot = fold(
    flat([[-0.018, 0], [0.018, 0], [0.018, 0.2], [-0.018, 0.2]], 0.03, [C.feet, C.beakFold]),
    { points: [[0, 0.01, -0.03], [-0.07, 0.01, 0.1], [0, 0.01, 0.13], [0.07, 0.01, 0.1], [0, 0.04, 0.02]],
      faces: [[C.feet, 0, 1, 4], [C.feet, 1, 2, 4], [C.beakFold, 2, 3, 4], [C.beakFold, 3, 0, 4], [C.beakFold, 0, 1, 2, 3]] },
  );
  for (const side of [-1, 1]) part(foot, group, [side * 0.13, 0, 0.04]);

  let hop = 0;
  let time = 0;
  // moving: 쫓아오는 중인지, still: 움직임 줄이기 설정인지
  function update(moving, delta, still) {
    time += delta;
    if (moving && !still) hop += delta * 9;
    else hop = 0;
    const jump = Math.abs(Math.sin(hop));
    body.position.y = jump * 0.2;
    body.rotation.x = moving && !still ? 0.18 : 0; // 앞으로 몸을 숙이고 달려든다
    body.scale.set(1 + (1 - jump) * 0.06 * (moving ? 1 : 0), 1 - (1 - jump) * 0.08 * (moving ? 1 : 0), 1);
    // 뛸 때는 망토 자락이 뒤로 살짝 날린다
    cape.rotation.x = still ? 0 : (moving ? 0.12 + jump * 0.1 + Math.sin(time * 12) * 0.04 : Math.sin(time * 2) * 0.02);
    for (const { side, mesh } of wings) {
      mesh.rotation.z = side * (0.25 + (still ? 0 : (moving ? Math.abs(Math.sin(hop)) * 0.7 : 0)));
    }
    head.rotation.z = still ? 0 : Math.sin(time * 3) * 0.06;
  }

  return { group, update };
}

// ── 목표: 겹겹이 쌓인 종이 산봉우리와 꼭대기 깃발 ──
function createSummit(THREE, kit) {
  const { fold, flat, part } = kit;
  const group = new THREE.Group();
  const stand = new THREE.Group(); // 다가가면 팝업북처럼 일어서는 부분
  group.add(stand);

  // 산 하나: 밑동 고리, 중턱 고리, 꼭대기. 중턱 위는 눈 덮인 흰 종이다.
  function peak(x, z, radius, height, [color, shade, cap, capShade], seed) {
    const sides = 7;
    const random = (k) => cellRandom(seed, k, 9);
    const points = [];
    for (let i = 0; i < sides; i++) {
      const angle = (i / sides) * Math.PI * 2 + random(i) * 0.3;
      const wobble = 0.85 + random(i + 10) * 0.3;
      points.push([x + Math.sin(angle) * radius * wobble, 0, z + Math.cos(angle) * radius * wobble]);
    }
    for (let i = 0; i < sides; i++) {
      const angle = (i / sides) * Math.PI * 2 + 0.2 + random(i + 20) * 0.3;
      const ring = radius * (0.34 + random(i + 30) * 0.1);
      points.push([x + Math.sin(angle) * ring, height * (0.58 + random(i + 40) * 0.08), z + Math.cos(angle) * ring]);
    }
    points.push([x + (random(50) - 0.5) * 0.2, height, z + (random(51) - 0.5) * 0.2]);
    const faces = [[color, ...Array.from({ length: sides }, (_, i) => i)]];
    for (let i = 0; i < sides; i++) {
      const next = (i + 1) % sides;
      faces.push([i % 2 ? shade : color, i, next, next + sides], [i % 2 ? color : shade, i, next + sides, i + sides]);
      faces.push([i % 2 ? capShade : cap, i + sides, next + sides, sides * 2]);
    }
    return { points, faces };
  }
  const SNOW = ['#ffffff', '#e4ebf2'];
  part(fold(
    peak(0, -1.3, 2.4, 3.9, ['#7aa58a', '#5d8a72', ...SNOW], 1),
    peak(-1.9, 0.1, 1.55, 2.6, ['#8fb7cc', '#6c97b0', ...SNOW], 2),
    peak(1.85, -0.2, 1.65, 2.95, ['#9cc28b', '#7aa56c', ...SNOW], 3),
    peak(0.35, 1.3, 1.05, 1.55, ['#b7cf8f', '#94b26f', ...SNOW], 4),
  ), stand);

  // 꼭대기의 깃대와 작은 종이 깃발
  const top = [0, 3.9, -1.3];
  part(fold(flat([[-0.03, 0], [0.03, 0], [0.03, 1.0], [-0.03, 1.0]], 0.06, ['#8a5a3a', '#6e4630'])), stand, top);
  const flag = part(fold(
    flat([[0, 0], [0, 0.42], [0.62, 0.24]], 0.03, ['#ef5a4d', '#d8433a', '#c23a32']),
    flat([[0.04, 0.1], [0.04, 0.32], [0.36, 0.22]], 0.04, ['#ffd25e', '#f1b93c']),
  ), stand, [top[0] + 0.03, top[1] + 0.55, top[2]]);

  // 따뜻한 노란 빛무리. 안개를 뚫고 멀리서도 보이게 한다
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(255, 236, 160, 1)');
  gradient.addColorStop(0.35, 'rgba(255, 214, 110, 0.55)');
  gradient.addColorStop(1, 'rgba(255, 200, 90, 0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  const glowTexture = new THREE.CanvasTexture(canvas);
  glowTexture.colorSpace = THREE.SRGBColorSpace;
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
  }));
  glow.position.set(top[0], top[1] + 0.7, top[2] - 0.4);
  glow.scale.setScalar(5);
  group.add(glow);

  let standing = 0;
  let time = 0;
  // distance: 캐릭터까지의 거리
  function update(distance, delta, still) {
    time += delta;
    // 가까워지면 일어서고, 멀어지면 다시 눕는다
    const wanted = distance < SUMMIT_POPUP ? 1 : 0;
    standing = still ? wanted : Math.min(Math.max(standing + (wanted ? delta : -delta) / 0.9, 0), 1);
    stand.visible = standing > 0;
    stand.scale.set(1, Math.max(still ? standing : springUp(standing), 0.001), 1);
    flag.rotation.y = still ? 0 : Math.sin(time * 3.2) * 0.3;
    flag.rotation.z = still ? 0 : Math.sin(time * 5.1) * 0.05;
    const pulse = still ? 1 : 1 + Math.sin(time * 2) * 0.08;
    glow.scale.setScalar(5 * pulse);
    // 멀리서는 또렷한 표지, 가까이 서면 산과 깃발이 하얗게 바래지 않도록 은은하게
    glow.material.opacity = 0.75 - 0.35 * standing;
  }

  return { group, update };
}

// ── 종이 꽃가루 ──
function createConfetti(THREE) {
  const COUNT = 220;
  const palette = ['#ef6f6c', '#f7c548', '#6cc3d5', '#9ad27f', '#c79bf2', '#ff9fc4', '#ffffff'].map((c) => new THREE.Color(c));
  const mesh = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(0.13, 0.085),
    new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }),
    COUNT,
  );
  mesh.frustumCulled = false;
  mesh.visible = false;
  for (let i = 0; i < COUNT; i++) mesh.setColorAt(i, palette[i % palette.length]);
  const pieces = Array.from({ length: COUNT }, () => ({
    position: new THREE.Vector3(), velocity: new THREE.Vector3(), spin: new THREE.Vector3(), turn: new THREE.Euler(),
  }));
  const matrix = new THREE.Matrix4();
  const rotation = new THREE.Quaternion();
  const one = new THREE.Vector3(1, 1, 1);
  let life = 0;

  function burst(origin) {
    life = 6;
    mesh.visible = true;
    for (const piece of pieces) {
      const angle = Math.random() * Math.PI * 2;
      const out = 1.5 + Math.random() * 3.5;
      piece.position.copy(origin);
      piece.velocity.set(Math.cos(angle) * out, 4 + Math.random() * 4.5, Math.sin(angle) * out);
      piece.spin.set(Math.random() * 12 - 6, Math.random() * 12 - 6, Math.random() * 12 - 6);
      piece.turn.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    }
  }
  function clear() {
    life = 0;
    mesh.visible = false;
  }
  function update(delta) {
    if (life <= 0) return;
    life -= delta;
    if (life <= 0) {
      clear();
      return;
    }
    pieces.forEach((piece, i) => {
      if (piece.position.y > 0.02) {
        // 종이라 공기에 걸려 천천히 팔랑이며 떨어진다
        piece.velocity.y -= 7 * delta;
        piece.velocity.multiplyScalar(Math.exp(-1.6 * delta));
        piece.velocity.y = Math.max(piece.velocity.y, -1.6);
        piece.position.addScaledVector(piece.velocity, delta);
        piece.turn.x += piece.spin.x * delta;
        piece.turn.y += piece.spin.y * delta;
        piece.turn.z += piece.spin.z * delta;
      } else {
        piece.position.y = 0.02;
        piece.turn.x = -Math.PI / 2; // 바닥에 납작하게 내려앉는다
      }
      matrix.compose(piece.position, rotation.setFromEuler(piece.turn), one);
      mesh.setMatrixAt(i, matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }

  return { mesh, burst, clear, update };
}

// ── 눈 밟는 발소리 ──
// 소리 파일 없이 브라우저가 직접 만든다. 시작할 때 '뽀드득' 네 가지를 한 번만 만들어 두고 번갈아 쓴다.
// 브라우저는 사람이 화면을 누르거나 키를 치기 전에는 소리를 막으므로, 그 첫 순간에 소리 장치를 연다.
const FOOTSTEP_VOLUME = 0.5; // 눈밭 한가운데에서의 발소리 크기
const FOOTSTEP_VOICES = 4; // 동시에 울릴 수 있는 발소리 수

function createFootsteps({ toggle }) {
  const STORAGE_KEY = 'paperfold-sound';
  let enabled = localStorage.getItem(STORAGE_KEY) !== 'off';
  let audio = null;
  let output = null;
  let takes = [];
  let lastTake = -1;
  let voices = 0;

  // 눈을 밟으면 얼음 알갱이 수백 개가 잇달아 부서지며 '뽀드득' 하고, 밑에서는 눈이 눌리며 '푹' 한다
  function makeTake(rate, seed) {
    let random = seed;
    const next = () => {
      random = (random * 16807) % 2147483647;
      return random / 2147483647;
    };
    const length = Math.floor(rate * 0.2);
    const data = new Float32Array(length);
    // 부서지는 알갱이: 밟는 순간 몰렸다가 차츰 줄어드는 작은 딸깍임들
    for (let t = 0; t < 0.17; t += (0.4 + next()) / 1300) {
      const crowd = Math.min(t / 0.012, 1) * Math.exp(-t / 0.055);
      if (next() > crowd * 1.15) continue;
      const start = Math.floor(t * rate);
      const size = Math.floor(rate * (0.0006 + next() * 0.0018));
      const loud = (0.35 + next() * 0.65) * (next() < 0.5 ? -1 : 1);
      let smooth = 0;
      for (let i = 0; i < size && start + i < length; i++) {
        smooth += ((next() * 2 - 1) - smooth) * 0.55; // 너무 날카롭지 않게 살짝 무디게 한다
        data[start + i] += smooth * loud * Math.exp(-i / (size * 0.3));
      }
    }
    // 눌리는 눈: 낮고 둔한 소리
    let low = 0;
    for (let i = 0; i < length; i++) {
      const t = i / rate;
      low += ((next() * 2 - 1) - low) * 0.04;
      data[i] += low * 2.2 * Math.min(t / 0.006, 1) * Math.exp(-t / 0.04);
    }
    // 가장 큰 곳을 맞추고, 끝을 부드럽게 줄여 딸깍 끊기지 않게 한다
    const peak = data.reduce((most, value) => Math.max(most, Math.abs(value)), 0) || 1;
    for (let i = 0; i < length; i++) {
      data[i] = (data[i] / peak) * Math.min((length - i) / (rate * 0.02), 1);
    }
    const buffer = audio.createBuffer(1, length, rate);
    buffer.copyToChannel(data, 0);
    return buffer;
  }

  function open() {
    if (audio || !enabled) {
      if (audio && enabled && audio.state === 'suspended' && !document.hidden) audio.resume();
      return;
    }
    audio = new AudioContext();
    output = audio.createGain();
    output.gain.value = FOOTSTEP_VOLUME;
    output.connect(audio.destination);
    takes = [11, 23, 37, 53].map((seed) => makeTake(audio.sampleRate, seed));
  }

  function show() {
    toggle.setAttribute('aria-pressed', String(enabled));
  }
  show();
  toggle.addEventListener('click', () => {
    enabled = !enabled;
    localStorage.setItem(STORAGE_KEY, enabled ? 'on' : 'off');
    show();
    if (enabled) open();
    else audio?.suspend();
  });
  // 사람이 처음 조작한 순간에 소리 장치를 연다. 폰은 손가락을 댈 때가 아니라 뗄 때를 조작으로 쳐서,
  // 처음 끌어서 걷는 동안은 조용하다가 손을 한 번 떼면 그다음부터 들린다.
  for (const type of ['pointerdown', 'pointerup', 'keydown']) window.addEventListener(type, open, { capture: true });
  // 다른 탭으로 가면 소리 장치를 쉬게 하고, 돌아와도 지난 발소리를 몰아서 내지 않는다
  document.addEventListener('visibilitychange', () => {
    if (!audio || !enabled) return;
    if (document.hidden) audio.suspend();
    else audio.resume();
  });

  // side: -1 = 왼발, 1 = 오른발. snow: 눈밭에 들어온 정도(0~1)
  function step(side, snow) {
    if (!audio || !enabled || audio.state !== 'running' || snow < 0.05 || voices >= FOOTSTEP_VOICES) return;
    // 바로 앞과 같은 소리는 피해서 고른다
    let take = Math.floor(Math.random() * (takes.length - 1));
    if (take >= lastTake) take += 1;
    lastTake = take;
    const source = audio.createBufferSource();
    source.buffer = takes[take];
    source.playbackRate.value = 0.9 + Math.random() * 0.2;
    const gain = audio.createGain();
    gain.gain.value = snow * snow * (0.8 + Math.random() * 0.2);
    const pan = audio.createStereoPanner();
    pan.pan.value = side * 0.12; // 왼발·오른발 소리가 아주 조금 좌우로 갈린다
    source.connect(gain).connect(pan).connect(output);
    voices += 1;
    source.addEventListener('ended', () => {
      voices -= 1;
      source.disconnect();
      gain.disconnect();
      pan.disconnect();
    });
    source.start();
  }

  return { step };
}

start().catch((error) => {
  console.error(error);
  document.querySelector('#help').hidden = true;
  document.querySelector('#error').textContent =
    '화면을 불러오지 못했습니다. 인터넷 연결을 확인한 뒤 새로고침해 주세요.';
});
