
import {
    enemiesGroup, lootGroup, particlesGroup,
    HALF_WORLD, PLAYER_HEIGHT,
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
    state.enemies.push(enemy);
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
        sound.enemyDie();
        spawnParticles(enemy.group.position.clone().add(new THREE.Vector3(0, 1.4, 0)), 0xff2a55, 14);
        spawnLoot(enemy.group.position.clone());
        enemiesGroup.remove(enemy.group);
        state.enemies = state.enemies.filter(e => e !== enemy);
        state.kills++;
        updateHUD();
        setTimeout(() => { if (state.enemies.length < 14) spawnEnemy(); }, 3500);
    }
}

export function updateEnemies(dt, updateHUD) {
    for (const e of state.enemies) {
        const pos = e.group.position;
        const toPlayer = new THREE.Vector3(player.pos.x - pos.x, 0, player.pos.z - pos.z);
        const dist = toPlayer.length();

        if (dist < 48) {
            toPlayer.normalize();
            pos.x += toPlayer.x * e.speed * dt;
            pos.z += toPlayer.z * e.speed * dt;
            e.group.rotation.y = Math.atan2(toPlayer.x, toPlayer.z);
        } else {
            e.wanderTimer -= dt;
            if (e.wanderTimer <= 0) {
                e.wanderAngle = Math.random() * Math.PI * 2;
                e.wanderTimer = 2 + Math.random() * 3;
            }
            pos.x += Math.sin(e.wanderAngle) * (e.speed * 0.45) * dt;
            pos.z += Math.cos(e.wanderAngle) * (e.speed * 0.45) * dt;
            e.group.rotation.y = e.wanderAngle;
        }

        pos.x = Math.max(-HALF_WORLD + 6, Math.min(HALF_WORLD - 6, pos.x));
        pos.z = Math.max(-HALF_WORLD + 6, Math.min(HALF_WORLD - 6, pos.z));
        pos.y = getTerrainHeight(pos.x, pos.z);

        e.attackCooldown = Math.max(0, e.attackCooldown - dt);
        if (dist < 2.2 && Math.abs(player.pos.y - PLAYER_HEIGHT - pos.y) < 2.6 && e.attackCooldown <= 0) {
            e.attackCooldown = 0.9;
            player.health = Math.max(0, player.health - 12);
            sound.playerHurt();
            const flash = document.getElementById('damage-flash');
            flash.style.opacity = '1';
            setTimeout(() => flash.style.opacity = '0', 140);
            updateHUD();

            if (player.health <= 0) {
                document.getElementById('final-kills').textContent = state.kills;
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
