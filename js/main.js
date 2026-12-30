
import {
    renderer, scene, camera,
    worldGroup, bricksGroup, enemiesGroup, lootGroup, particlesGroup,
    state, player
} from './state.js';
import { weapons, buildViewmodels, muzzleFlash, handlePrimaryAction } from './weapons.js';
import { ghostMesh, getAimBuildInfo } from './building.js';
import { updateEnemies, updateLootAndParticles } from './enemies.js';
import { generateWorld, resetPlayer } from './world.js';
import { initInput, requestLock, updatePlayer } from './player.js';
import { setScreen, updateRadar, updateHUD } from './hud.js';

// Renderer & Scene setup
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

scene.background = new THREE.Color(0x8ecae6);
scene.fog = new THREE.FogExp2(0x9bd1e8, 0.0062);

camera.rotation.order = 'YXZ';
scene.add(camera);

// Lighting
const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x3f6212, 0.75);
scene.add(hemiLight);

const dirLight = new THREE.DirectionalLight(0xfffbeb, 1.15);
dirLight.position.set(80, 120, 60);
dirLight.castShadow = true;
dirLight.shadow.mapSize.set(2048, 2048);
dirLight.shadow.camera.near = 10;
dirLight.shadow.camera.far = 320;
const d = 120;
dirLight.shadow.camera.left = -d;
dirLight.shadow.camera.right = d;
dirLight.shadow.camera.top = d;
dirLight.shadow.camera.bottom = -d;
dirLight.shadow.bias = -0.0005;
scene.add(dirLight);

scene.add(worldGroup, bricksGroup, enemiesGroup, lootGroup, particlesGroup);

// UI Buttons
document.getElementById('play-btn').addEventListener('click', () => {
    setScreen('playing');
    requestLock();
});
document.getElementById('resume-btn').addEventListener('click', () => {
    requestLock();
});
document.getElementById('regen-btn-pause').addEventListener('click', () => {
    state.kills = 0;
    state.playerBricks = 200;
    generateWorld(weapons);
    requestLock();
});
document.getElementById('respawn-btn').addEventListener('click', () => {
    resetPlayer(weapons);
    requestLock();
});
document.getElementById('regen-btn-over').addEventListener('click', () => {
    state.kills = 0;
    state.playerBricks = 200;
    generateWorld(weapons);
    requestLock();
});

// Resize handler
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// Main loop
let lastTime = performance.now();
let hudTimer = 0;

function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    if (state.gameState === 'playing') {
        state.fireCooldown = Math.max(0, state.fireCooldown - dt);
        if (state.muzzleTimer > 0) {
            state.muzzleTimer -= dt;
            if (state.muzzleTimer <= 0) muzzleFlash.visible = false;
        }

        if (state.isMouseDown && weapons[state.currentSlot].auto && state.fireCooldown <= 0) {
            handlePrimaryAction();
        }

        updatePlayer(dt);
        updateEnemies(dt, () => updateHUD(weapons));
        updateLootAndParticles(dt, () => updateHUD(weapons));

        if (weapons[state.currentSlot].type === 'build') {
            const info = getAimBuildInfo();
            if (info) {
                ghostMesh.position.copy(info.worldPos);
                ghostMesh.visible = true;
            } else {
                ghostMesh.visible = false;
            }
        }

        hudTimer += dt;
        if (hudTimer >= 0.08) {
            hudTimer = 0;
            updateRadar();
            document.getElementById('pos-text').textContent = `X:${Math.round(player.pos.x)} Y:${Math.round(player.pos.y)} Z:${Math.round(player.pos.z)}`;
        }
    }

    renderer.render(scene, camera);
}

// Start game
initInput();
buildViewmodels();
generateWorld(weapons);
setScreen('menu');
lastTime = performance.now();
requestAnimationFrame(animate);
