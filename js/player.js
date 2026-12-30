
import {
    canvas, camera,
    HALF_WORLD, BRICK_SIZE, PLAYER_HEIGHT, PLAYER_RADIUS,
    state, player, keys
} from './state.js';
import { getTerrainHeight } from './noise.js';
import { sound } from './sound.js';
import { weapons, vmGroup, switchSlot, startReload, handlePrimaryAction } from './weapons.js';
import { removeAimedBrick } from './building.js';
import { spawnParticles } from './enemies.js';
import { setScreen, updateHUD } from './hud.js';

export function requestLock() {
    sound.init();
    canvas.requestPointerLock?.();
}

export function initInput() {
    document.addEventListener('pointerlockchange', () => {
        const locked = document.pointerLockElement === canvas;
        if (locked) {
            setScreen('playing');
        } else if (state.gameState === 'playing') {
            setScreen('paused');
        }
    });

    window.addEventListener('keydown', (e) => {
        keys[e.code] = true;
        if (state.gameState !== 'playing') return;

        if (e.code === 'Digit1') switchSlot(0);
        if (e.code === 'Digit2') switchSlot(1);
        if (e.code === 'Digit3') switchSlot(2);
        if (e.code === 'Digit4') switchSlot(3);
        if (e.code === 'KeyB') switchSlot(state.currentSlot === 3 ? 0 : 3);
        if (e.code === 'KeyR') startReload();
        if (e.code === 'KeyX' && weapons[state.currentSlot].type === 'build') {
            removeAimedBrick(spawnParticles, () => updateHUD(weapons));
        }
    });

    window.addEventListener('keyup', (e) => {
        keys[e.code] = false;
    });

    window.addEventListener('mousemove', (e) => {
        if (state.gameState !== 'playing' || document.pointerLockElement !== canvas) return;
        const sens = state.isAiming ? 0.0012 : 0.0022;
        player.yaw -= e.movementX * sens;
        player.pitch -= e.movementY * sens;
        player.pitch = Math.max(-Math.PI / 2 + 0.04, Math.min(Math.PI / 2 - 0.04, player.pitch));
    });

    window.addEventListener('mousedown', (e) => {
        if (state.gameState !== 'playing' || document.pointerLockElement !== canvas) return;
        if (e.button === 0) {
            state.isMouseDown = true;
            handlePrimaryAction();
        } else if (e.button === 2) {
            if (weapons[state.currentSlot].type === 'build') {
                removeAimedBrick(spawnParticles, () => updateHUD(weapons));
            } else {
                state.isAiming = true;
            }
        }
    });

    window.addEventListener('mouseup', (e) => {
        if (e.button === 0) state.isMouseDown = false;
        if (e.button === 2) state.isAiming = false;
    });

    window.addEventListener('contextmenu', (e) => e.preventDefault());

    window.addEventListener('wheel', (e) => {
        if (state.gameState !== 'playing') return;
        const dir = e.deltaY > 0 ? 1 : -1;
        switchSlot((state.currentSlot + dir + 4) % 4);
    });
}

function getAllColliders() {
    const all = [...state.staticColliders];
    state.brickMap.forEach((mesh) => {
        const p = mesh.position;
        all.push({
            minX: p.x - BRICK_SIZE / 2, maxX: p.x + BRICK_SIZE / 2,
            minY: p.y - BRICK_SIZE / 2, maxY: p.y + BRICK_SIZE / 2,
            minZ: p.z - BRICK_SIZE / 2, maxZ: p.z + BRICK_SIZE / 2
        });
    });
    return all;
}

export function updatePlayer(dt) {
    const forward = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
    const right = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
    const moveDir = new THREE.Vector3();

    if (keys['KeyW']) moveDir.add(forward);
    if (keys['KeyS']) moveDir.sub(forward);
    if (keys['KeyD']) moveDir.add(right);
    if (keys['KeyA']) moveDir.sub(right);
    if (moveDir.lengthSq() > 0) moveDir.normalize();

    const speed = keys['ShiftLeft'] || keys['ShiftRight'] ? 12.5 : 7.8;

    // Check ladder proximity
    player.onLadder = false;
    const feetY = player.pos.y - PLAYER_HEIGHT;
    for (const lad of state.ladders) {
        const d = Math.hypot(player.pos.x - lad.x, player.pos.z - lad.z);
        if (d < lad.radius && feetY >= lad.minY - 0.5 && feetY <= lad.maxY + 0.3) {
            player.onLadder = true;
            break;
        }
    }
    document.getElementById('ladder-prompt').classList.toggle('hidden', !player.onLadder);

    player.vel.x = moveDir.x * speed;
    player.vel.z = moveDir.z * speed;

    if (player.onLadder && (keys['KeyW'] || keys['KeyE'] || keys['Space'])) {
        player.vel.y = 6.2;
    } else if (player.onLadder && keys['KeyS']) {
        player.vel.y = -4.5;
    } else {
        player.vel.y -= 24 * dt;
        if (keys['Space'] && player.onGround) {
            player.vel.y = 9.2;
            player.onGround = false;
        }
    }

    const colliders = getAllColliders();

    // Move X & resolve
    player.pos.x += player.vel.x * dt;
    for (const c of colliders) {
        if (
            player.pos.y - PLAYER_HEIGHT < c.maxY - 0.2 &&
            player.pos.y > c.minY + 0.1 &&
            player.pos.z + PLAYER_RADIUS > c.minZ &&
            player.pos.z - PLAYER_RADIUS < c.maxZ &&
            player.pos.x + PLAYER_RADIUS > c.minX &&
            player.pos.x - PLAYER_RADIUS < c.maxX
        ) {
            if (player.vel.x > 0) player.pos.x = c.minX - PLAYER_RADIUS;
            else if (player.vel.x < 0) player.pos.x = c.maxX + PLAYER_RADIUS;
        }
    }

    // Move Z & resolve
    player.pos.z += player.vel.z * dt;
    for (const c of colliders) {
        if (
            player.pos.y - PLAYER_HEIGHT < c.maxY - 0.2 &&
            player.pos.y > c.minY + 0.1 &&
            player.pos.x + PLAYER_RADIUS > c.minX &&
            player.pos.x - PLAYER_RADIUS < c.maxX &&
            player.pos.z + PLAYER_RADIUS > c.minZ &&
            player.pos.z - PLAYER_RADIUS < c.maxZ
        ) {
            if (player.vel.z > 0) player.pos.z = c.minZ - PLAYER_RADIUS;
            else if (player.vel.z < 0) player.pos.z = c.maxZ + PLAYER_RADIUS;
        }
    }

    // Clamp to world bounds
    player.pos.x = Math.max(-HALF_WORLD + 3, Math.min(HALF_WORLD - 3, player.pos.x));
    player.pos.z = Math.max(-HALF_WORLD + 3, Math.min(HALF_WORLD - 3, player.pos.z));

    // Move Y & resolve against terrain, ramps, and floors
    player.pos.y += player.vel.y * dt;
    let groundY = getTerrainHeight(player.pos.x, player.pos.z);

    for (const r of state.ramps) {
        if (player.pos.x >= r.minX && player.pos.x <= r.maxX && player.pos.z >= r.minZ && player.pos.z <= r.maxZ) {
            const t = r.axis === 'z'
                ? (r.dir === -1 ? (r.maxZ - player.pos.z) / (r.maxZ - r.minZ) : (player.pos.z - r.minZ) / (r.maxZ - r.minZ))
                : (player.pos.x - r.minX) / (r.maxX - r.minX);
            const rampY = r.yStart + Math.max(0, Math.min(1, t)) * (r.yEnd - r.yStart);
            if (rampY <= player.pos.y - PLAYER_HEIGHT + 1.2 && rampY > groundY) {
                groundY = rampY;
            }
        }
    }

    for (const c of colliders) {
        if (
            player.pos.x + PLAYER_RADIUS * 0.8 > c.minX &&
            player.pos.x - PLAYER_RADIUS * 0.8 < c.maxX &&
            player.pos.z + PLAYER_RADIUS * 0.8 > c.minZ &&
            player.pos.z - PLAYER_RADIUS * 0.8 < c.maxZ
        ) {
            if (c.maxY <= player.pos.y - PLAYER_HEIGHT + 0.9 && c.maxY > groundY) {
                groundY = c.maxY;
            }
        }
    }

    if (player.pos.y - PLAYER_HEIGHT <= groundY) {
        player.pos.y = groundY + PLAYER_HEIGHT;
        player.vel.y = 0;
        player.onGround = true;
    } else {
        player.onGround = false;
    }

    // Footstep sound & viewmodel bob
    const moving = moveDir.lengthSq() > 0 && player.onGround;
    if (moving) {
        player.bobTimer += dt * (speed > 10 ? 12 : 8.5);
        player.stepTimer -= dt;
        if (player.stepTimer <= 0) {
            sound.footstep();
            player.stepTimer = speed > 10 ? 0.3 : 0.44;
        }
    }

    // Camera transform & ADS zoom
    camera.position.copy(player.pos);
    camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
    const targetFov = state.isAiming && weapons[state.currentSlot].type === 'gun' ? 52 : 75;
    camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 12);
    camera.updateProjectionMatrix();

    // Viewmodel sway/bob/recoil
    player.recoilOffset *= Math.pow(0.01, dt);
    const bobX = moving ? Math.cos(player.bobTimer) * 0.015 : 0;
    const bobY = moving ? Math.abs(Math.sin(player.bobTimer)) * 0.018 : 0;
    const adsX = state.isAiming && weapons[state.currentSlot].type === 'gun' ? 0.08 : 0.32;
    const adsY = state.isAiming && weapons[state.currentSlot].type === 'gun' ? -0.19 : -0.26;
    vmGroup.position.set(
        vmGroup.position.x + (adsX + bobX - vmGroup.position.x) * Math.min(1, dt * 14),
        vmGroup.position.y + (adsY - bobY - vmGroup.position.y) * Math.min(1, dt * 14),
        -0.45 + player.recoilOffset
    );
    vmGroup.rotation.x = player.recoilOffset * 1.4;
}
