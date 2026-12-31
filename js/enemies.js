
import {
    enemiesGroup, lootGroup, particlesGroup,
    HALF_WORLD, BRICK_SIZE, PLAYER_HEIGHT,
    state, player
} from './state.js';
import { getTerrainHeight } from './noise.js';
import { sound } from './sound.js';
import { setScreen } from './hud.js';

export function spawnParticles(pos, colorHex, count = 8) {
    const geo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(geo, mat);
        m.position.copy(pos);
        const vel = new THREE.Vector3(
            (Math.random() - 0.5) * 8,
            Math.random() * 6 + 1,
            (Math.random() - 0.5) * 8
        );
        particlesGroup.add(m);
        state.particles.push({ mesh: m, vel, life: 0.45 + Math.random() * 0.35 });
    }
}

export function spawnEnemy() {
    const angle = Math.random() * Math.PI * 2;
    const dist = 24 + Math.random() * 65;
    const x = Math.max(-HALF_WORLD + 12, Math.min(HALF_WORLD - 12, player.pos.x + Math.cos(angle) * dist));
    const z = Math.max(-HALF_WORLD + 12, Math.min(HALF_WORLD - 12, player.pos.z + Math.sin(angle) * dist));
    const y = getTerrainHeight(x, z);

    const group = new THREE.Group();
    group.position.set(x, y, z);

    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1e1b2e, roughness: 0.6, metalness: 0.3 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff2a55 });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.5, 0.7), bodyMat);
    torso.position.y = 1.25;
    torso.castShadow = true;

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.7), bodyMat);
    head.position.y = 2.35;
    head.castShadow = true;

    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.05), eyeMat);
    eyeL.position.set(-0.16, 2.4, 0.36);
    const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.05), eyeMat);
    eyeR.position.set(0.16, 2.4, 0.36);

    const hitMesh = new THREE.Mesh(
        new THREE.BoxGeometry(1.3, 2.8, 1.1),
        new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.position.y = 1.4;

    group.add(torso, head, eyeL, eyeR, hitMesh);
    enemiesGroup.add(group);

    const enemy = {
        group,
        hitMesh,
        hp: 75,
        speed: 4.5 + Math.random() * 2.0,
        attackCooldown: 0,
        wanderAngle: Math.random() * Math.PI * 2,
        wanderTimer: 1 + Math.random() * 3
    };
    hitMesh.userData.enemy = enemy;
    state.enemies.push({
    group,
    hitMesh,
    hp: 70,
    speed: 4.4 + Math.random() * 1.6,
    aggroed: false,
    wanderAngle: Math.random() * Math.PI * 2,
    wanderTimer: Math.random() * 3,
    attackCooldown: 0
});
}

export function spawnLoot(pos) {
    const isHealth = Math.random() < 0.45;
    const color = isHealth ? 0x22c55e : 0xf59e0b;
    const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.6, 0.6, 0.6),
        new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.4 })
    );
    mesh.position.set(pos.x, getTerrainHeight(pos.x, pos.z) + 0.8, pos.z);
    lootGroup.add(mesh);
    state.lootDrops.push({ mesh, type: isHealth ? 'health' : 'bricks', life: 25 });
}

export function damageEnemy(enemy, dmg, hitPoint, dir, updateHUD) {
    enemy.hp -= dmg;
    enemy.group.position.addScaledVector(new THREE.Vector3(dir.x, 0, dir.z).normalize(), 0.45);
    sound.enemyHit();
    spawnParticles(hitPoint, 0xff2a55, 6);

if (enemy.hp <= 0) {
        enemy.dead = true;
        sound.enemyDie();
        spawnParticles(enemy.group.position.clone().add(new THREE.Vector3(0, 1.4, 0)), 0xff2a55, 14);
        spawnLoot(enemy.group.position.clone());
        if (enemy.hitMesh) {
            enemy.hitMesh.userData.enemy = null;
            enemy.hitMesh.visible = false;
        }
        enemiesGroup.remove(enemy.group);
        state.enemies = state.enemies.filter(e => e !== enemy && !e.dead);
        state.kills++;
        updateHUD();
        setTimeout(() => { if (state.enemies.length < 14) spawnEnemy(); }, 3500);
    }
  }
const ENEMY_RADIUS = 0.65;
const ENEMY_HEIGHT = 2.2;

function getEnemyColliders() {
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

function moveEnemyWithCollision(pos, dx, dz, colliders) {
    const feetY = pos.y;
    const headY = pos.y + ENEMY_HEIGHT;

    // Move X & resolve
    pos.x += dx;
    for (const c of colliders) {
        if (
            feetY < c.maxY - 0.3 &&
            headY > c.minY + 0.1 &&
            pos.z + ENEMY_RADIUS > c.minZ &&
            pos.z - ENEMY_RADIUS < c.maxZ &&
            pos.x + ENEMY_RADIUS > c.minX &&
            pos.x - ENEMY_RADIUS < c.maxX
        ) {
            if (dx > 0) pos.x = c.minX - ENEMY_RADIUS;
            else if (dx < 0) pos.x = c.maxX + ENEMY_RADIUS;
        }
    }

    // Move Z & resolve
    pos.z += dz;
    for (const c of colliders) {
        if (
            feetY < c.maxY - 0.3 &&
            headY > c.minY + 0.1 &&
            pos.x + ENEMY_RADIUS > c.minX &&
            pos.x - ENEMY_RADIUS < c.maxX &&
            pos.z + ENEMY_RADIUS > c.minZ &&
            pos.z - ENEMY_RADIUS < c.maxZ
        ) {
            if (dz > 0) pos.z = c.minZ - ENEMY_RADIUS;
            else if (dz < 0) pos.z = c.maxZ + ENEMY_RADIUS;
        }
    }
}

const AGGRO_RANGE = 28;
const LEASH_RANGE = 42;
const ATTACK_RANGE = 2.2;
const ATTACK_VERTICAL_TOLERANCE = 2.2;

export function updateEnemies(dt, updateHUD) {
    const colliders = getEnemyColliders();
    const playerFeetY = player.pos.y - PLAYER_HEIGHT;

    for (let i = state.enemies.length - 1; i >= 0; i--) {
        const e = state.enemies[i];
        if (!e || e.dead || e.hp <= 0 || e.group?.parent !== enemiesGroup) {
            state.enemies.splice(i, 1);
            continue;
        }

        const pos = e.group.position;
        const dxToPlayer = player.pos.x - pos.x;
        const dzToPlayer = player.pos.z - pos.z;
        const horizDist = Math.hypot(dxToPlayer, dzToPlayer);

        // 1. Update aggro state with hysteresis
        if (!e.aggroed && horizDist <= AGGRO_RANGE) {
            e.aggroed = true;
        } else if (e.aggroed && horizDist > LEASH_RANGE) {
            e.aggroed = false;
        }

        // 2. Movement
        let moveX = 0;
        let moveZ = 0;

        if (e.aggroed && horizDist > 0.001) {
            const nx = dxToPlayer / horizDist;
            const nz = dzToPlayer / horizDist;
            moveX = nx * e.speed * dt;
            moveZ = nz * e.speed * dt;
            e.group.rotation.y = Math.atan2(nx, nz);
        } else {
            e.wanderTimer = (e.wanderTimer ?? 0) - dt;
            if (e.wanderTimer <= 0) {
                e.wanderAngle = Math.random() * Math.PI * 2;
                e.wanderTimer = 2 + Math.random() * 3;
            }
            moveX = Math.sin(e.wanderAngle) * (e.speed * 0.45) * dt;
            moveZ = Math.cos(e.wanderAngle) * (e.speed * 0.45) * dt;
            e.group.rotation.y = e.wanderAngle;
        }

        moveEnemyWithCollision(pos, moveX, moveZ, colliders);

        pos.x = Math.max(-HALF_WORLD + 6, Math.min(HALF_WORLD - 6, pos.x));
        pos.z = Math.max(-HALF_WORLD + 6, Math.min(HALF_WORLD - 6, pos.z));
        pos.y = getTerrainHeight(pos.x, pos.z);

        // 3. Recompute actual post-move distance before attacking
        const afterDist = Math.hypot(player.pos.x - pos.x, player.pos.z - pos.z);
        const verticalDiff = Math.abs(playerFeetY - pos.y);

        e.attackCooldown = Math.max(0, (e.attackCooldown ?? 0) - dt);

        if (
            e.aggroed === true &&
            e.group.visible !== false &&
            afterDist <= ATTACK_RANGE &&
            verticalDiff <= ATTACK_VERTICAL_TOLERANCE &&
            e.attackCooldown <= 0
        ) {
            console.warn('MELEE HIT', {
                index: i,
                hp: e.hp,
                dead: e.dead,
                dist: Number(afterDist.toFixed(2)),
                enemyPos: pos.toArray().map(n => Number(n.toFixed(1))),
                playerPos: [player.pos.x, player.pos.y, player.pos.z].map(n => Number(n.toFixed(1)))
            });

            e.attackCooldown = 0.9;
            player.health = Math.max(0, player.health - 12);
            sound.playerHurt();

            const flash = document.getElementById('damage-flash');
            if (flash) {
                flash.style.opacity = '1';
                setTimeout(() => { flash.style.opacity = '0'; }, 140);
            }
            updateHUD();

            if (player.health <= 0) {
                const finalKills = document.getElementById('final-kills');
                if (finalKills) finalKills.textContent = state.kills;
                document.exitPointerLock?.();
                setScreen('gameover');
            }
        }
    }
}

export function updateLootAndParticles(dt, updateHUD) {
    for (let i = state.lootDrops.length - 1; i >= 0; i--) {
        const l = state.lootDrops[i];
        l.life -= dt;
        l.mesh.rotation.y += dt * 2.5;
        if (l.mesh.position.distanceTo(player.pos) < 2.6) {
            sound.pickup();
            if (l.type === 'health') {
                player.health = Math.min(player.maxHealth, player.health + 25);
                const hf = document.getElementById('heal-flash');
                hf.style.opacity = '1';
                setTimeout(() => hf.style.opacity = '0', 220);
            } else {
                state.playerBricks += 25;
            }
            lootGroup.remove(l.mesh);
            state.lootDrops.splice(i, 1);
            updateHUD();
            continue;
        }
        if (l.life <= 0) {
            lootGroup.remove(l.mesh);
            state.lootDrops.splice(i, 1);
        }
    }

    for (let i = state.particles.length - 1; i >= 0; i--) {
        const p = state.particles[i];
        p.life -= dt;
        p.vel.y -= 18 * dt;
        p.mesh.position.addScaledVector(p.vel, dt);
        if (p.life <= 0) {
            particlesGroup.remove(p.mesh);
            state.particles.splice(i, 1);
        }
    }
}
