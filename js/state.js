
export const WORLD_SIZE = 280;
export const HALF_WORLD = WORLD_SIZE / 2;
export const BRICK_SIZE = 2;
export const PLAYER_HEIGHT = 1.75;
export const PLAYER_RADIUS = 0.5;

// Three.js core objects (initialized in main.js)
export const canvas = document.getElementById('game-canvas');
export const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 450);

// World & entity groups
export const worldGroup = new THREE.Group();
export const bricksGroup = new THREE.Group();
export const enemiesGroup = new THREE.Group();
export const lootGroup = new THREE.Group();
export const particlesGroup = new THREE.Group();

// Shared collision & entity collections
export const state = {
    gameState: 'menu', // 'menu' | 'playing' | 'paused' | 'gameover'
    kills: 0,
    playerBricks: 200,
    currentSlot: 0,
    isReloading: false,
    fireCooldown: 0,
    isMouseDown: false,
    isAiming: false,
    muzzleTimer: 0,
    staticColliders: [],
    ramps: [],
    ladders: [],
    buildingMarkers: [],
    brickMap: new Map(),
    enemies: [],
    lootDrops: [],
    particles: []
};

// Player state
export const player = {
    pos: new THREE.Vector3(0, 5, 0),
    vel: new THREE.Vector3(),
    yaw: 0,
    pitch: 0,
    health: 100,
    maxHealth: 100,
    onGround: false,
    onLadder: false,
    stepTimer: 0,
    bobTimer: 0,
    recoilOffset: 0
};

export const keys = {};
