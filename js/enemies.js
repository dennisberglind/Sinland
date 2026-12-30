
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
    lootGroup.add(mesh
