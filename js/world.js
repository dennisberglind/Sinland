
import {
    worldGroup, bricksGroup, enemiesGroup, lootGroup, particlesGroup,
    WORLD_SIZE, BRICK_SIZE, PLAYER_HEIGHT,
    state, player
} from './state.js';
import { worldSeed, seedRandom, rand, valueNoise2D, getTerrainHeight } from './noise.js';
import { spawnEnemy } from './enemies.js';
import { updateHUD } from './hud.js';

function clearGroup(group) {
    while (group.children.length > 0) {
        group.remove(group.children[0]);
    }
}

function addBoxCollider(cx, cy, cz, w, h, d, type = 'solid') {
    state.staticColliders.push({
        minX: cx - w / 2, maxX: cx + w / 2,
        minY: cy - h / 2, maxY: cy + h / 2,
        minZ: cz - d / 2, maxZ: cz + d / 2,
        type
    });
}

function createMeshWithCollider(geo, mat, x, y, z, w, h, d, castShadow = true, receiveShadow = true) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    worldGroup.add(mesh);
    addBoxCollider(x, y, z, w, h, d);
    return mesh;
}

function buildTerrain() {
    const segments = 96;
    const geo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, segments, segments);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = [];
    const color = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const z = pos.getZ(i);
        const y = getTerrainHeight(x, z);
        pos.setY(i, y);

        if (y < -4) color.setHex(0x8d7a5a);
        else if (y < 6) color.setHex(0x4d7c0f);
        else if (y < 11) color.setHex(0x65a30d);
        else color.setHex(0x78716c);

        colors.push(color.r, color.g, color.b);
    }

    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.95,
        metalness: 0.02
    });
    const terrain = new THREE.Mesh(geo, mat);
    terrain.receiveShadow = true;
    worldGroup.add(terrain);
}

function buildTree(x, z) {
    const y = getTerrainHeight(x, z);
    const trunkH = 3.2 + rand() * 2.2;
    const trunkGeo = new THREE.CylinderGeometry(0.28, 0.45, trunkH, 7);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 });
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.set(x, y + trunkH / 2, z);
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    worldGroup.add(trunk);

    addBoxCollider(x, y + trunkH / 2, z, 0.9, trunkH, 0.9, 'tree');

    const foliageMat = new THREE.MeshStandardMaterial({
        color: rand() > 0.5 ? 0x2d6a4f : 0x40916c,
        roughness: 0.85
    });
    for (let i = 0; i < 3; i++) {
        const r = 2.6 - i * 0.65;
        const h = 3.2 - i * 0.3;
        const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), foliageMat);
        cone.position.set(x, y + trunkH + i * 1.65, z);
        cone.castShadow = true;
        cone.receiveShadow = true;
        worldGroup.add(cone);
    }
}

function buildWatchTower(x, z) {
    const baseY = getTerrainHeight(x, z);
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.9 });
    const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.95 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5, metalness: 0.6 });

    const height = 10;
    const width = 5.4;
    const legOffset = width / 2 - 0.3;

    const legGeo = new THREE.BoxGeometry(0.45, height + 2.2, 0.45);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
        createMeshWithCollider(
            legGeo, darkWoodMat,
            x + sx * legOffset, baseY + (height + 2.2) / 2 - 1, z + sz * legOffset,
            0.45, height + 2.2, 0.45
        );
    });

    const platY = baseY + height;
    createMeshWithCollider(
        new THREE.BoxGeometry(width + 0.6, 0.4, width + 0.6),
        woodMat, x, platY, z, width + 0.6, 0.4, width + 0.6
    );

    createMeshWithCollider(new THREE.BoxGeometry(width + 0.4, 1.1, 0.25), woodMat, x, platY + 0.75, z - width / 2, width + 0.4, 1.1, 0.25);
    createMeshWithCollider(new THREE.BoxGeometry(0.25, 1.1, width + 0.4), woodMat, x - width / 2, platY + 0.75, z, 0.25, 1.1, width + 0.4);
    createMeshWithCollider(new THREE.BoxGeometry(0.25, 1.1, width + 0.4), woodMat, x + width / 2, platY + 0.75, z, 0.25, 1.1, width + 0.4);

    const roofY = platY + 3.2;
    const postGeo = new THREE.BoxGeometry(0.28, 3.2, 0.28);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
        const post = new THREE.Mesh(postGeo, darkWoodMat);
        post.position.set(x + sx * (width / 2 - 0.15), platY + 1.6, z + sz * (width / 2 - 0.15));
        post.castShadow = true;
        worldGroup.add(post);
    });
    const roof = new THREE.Mesh(new THREE.ConeGeometry(4.8, 2.2, 4), darkWoodMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.set(x, roofY + 1.1, z);
    roof.castShadow = true;
    worldGroup.add(roof);

    const ladX = x;
    const ladZ = z + width / 2 + 0.35;
    const railGeo = new THREE.BoxGeometry(0.14, height + 0.6, 0.14);
    const rLeft = new THREE.Mesh(railGeo, metalMat);
    rLeft.position.set(ladX - 0.45, baseY + height / 2, ladZ);
    const rRight = new THREE.Mesh(railGeo, metalMat);
    rRight.position.set(ladX + 0.45, baseY + height / 2, ladZ);
    worldGroup.add(rLeft, rRight);

    const rungGeo = new THREE.BoxGeometry(0.9, 0.1, 0.1);
    for (let ry = 0.6; ry <= height; ry += 0.75) {
        const rung = new THREE.Mesh(rungGeo, metalMat);
        rung.position.set(ladX, baseY + ry, ladZ);
        worldGroup.add(rung);
    }
    state.ladders.push({ x: ladX, z: ladZ, minY: baseY, maxY: platY + 0.4, radius: 1.35 });
    state.buildingMarkers.push({ x, z, type: 'tower' });
}

function buildHighRise(x, z, floors = 3) {
    const baseY = getTerrainHeight(x, z);
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.9 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.8 });
    const rampMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 });

    const w = 14;
    const d = 14;
    const floorH = 4.2;

    createMeshWithCollider(
        new THREE.BoxGeometry(w + 0.6, 4.0, d + 0.6),
        trimMat, x, baseY - 1.8, z, w + 0.6, 4.0, d + 0.6
    );

    for (let f = 0; f <= floors; f++) {
        const fy = baseY + f * floorH;
        if (f === 0) {
            createMeshWithCollider(new THREE.BoxGeometry(w, 0.4, d), concreteMat, x, fy, z, w, 0.4, d);
        } else {
            createMeshWithCollider(new THREE.BoxGeometry(w - 4.0, 0.4, d), concreteMat, x + 2.0, fy, z, w - 4.0, 0.4, d);
            createMeshWithCollider(new THREE.BoxGeometry(4.0, 0.4, 4.0), concreteMat, x - w / 2 + 2.0, fy, z - d / 2 + 2.0, 4.0, 0.4, 4.0);
            createMeshWithCollider(new THREE.BoxGeometry(4.0, 0.4, 4.0), concreteMat, x - w / 2 + 2.0, fy, z + d / 2 - 2.0, 4.0, 0.4, 4.0);
        }

        if (f < floors) {
            const wallY = fy + floorH / 2;
            const pillarGeo = new THREE.BoxGeometry(2.2, floorH, 0.6);
            createMeshWithCollider(pillarGeo, concreteMat, x - w / 2 + 1.1, wallY, z - d / 2 + 0.3, 2.2, floorH, 0.6);
            createMeshWithCollider(pillarGeo, concreteMat, x + w / 2 - 1.1, wallY, z - d / 2 + 0.3, 2.2, floorH, 0.6);
            createMeshWithCollider(pillarGeo, concreteMat, x - w / 2 + 1.1, wallY, z + d / 2 - 0.3, 2.2, floorH, 0.6);
            createMeshWithCollider(pillarGeo, concreteMat, x + w / 2 - 1.1, wallY, z + d / 2 - 0.3, 2.2, floorH, 0.6);

            createMeshWithCollider(new THREE.BoxGeometry(w - 4.4, 1.0, 0.5), trimMat, x, fy + 0.5, z - d / 2 + 0.25, w - 4.4, 1.0, 0.5);
            if (f > 0) {
                createMeshWithCollider(new THREE.BoxGeometry(w - 4.4, 1.0, 0.5), trimMat, x, fy + 0.5, z + d / 2 - 0.25, w - 4.4, 1.0, 0.5);
            }

            const sidePillar = new THREE.BoxGeometry(0.6, floorH, 2.2);
            createMeshWithCollider(sidePillar, concreteMat, x - w / 2 + 0.3, wallY, z - d / 2 + 1.1, 0.6, floorH, 2.2);
            createMeshWithCollider(sidePillar, concreteMat, x - w / 2 + 0.3, wallY, z + d / 2 - 1.1, 0.6, floorH, 2.2);
            createMeshWithCollider(sidePillar, concreteMat, x + w / 2 - 0.3, wallY, z - d / 2 + 1.1, 0.6, floorH, 2.2);
            createMeshWithCollider(sidePillar, concreteMat, x + w / 2 - 0.3, wallY, z + d / 2 - 1.1, 0.6, floorH, 2.2);

            const rampLen = Math.hypot(d - 6.0, floorH);
            const rampAngle = Math.atan2(floorH, d - 6.0);
            const rampMesh = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.3, rampLen), rampMat);
            const rx = x - w / 2 + 2.0;
            const rz = z;
            rampMesh.position.set(rx, fy + floorH / 2, rz);
            rampMesh.rotation.x = -rampAngle;
            rampMesh.castShadow = true;
            rampMesh.receiveShadow = true;
            worldGroup.add(rampMesh);

            state.ramps.push({
                minX: rx - 1.8, maxX: rx + 1.8,
                minZ: z - (d - 6.0) / 2, maxZ: z + (d - 6.0) / 2,
                yStart: fy + 0.2,
                yEnd: fy + floorH + 0.2,
                axis: 'z',
                dir: -1
            });
        } else {
            createMeshWithCollider(new THREE.BoxGeometry(w, 0.9, 0.4), trimMat, x, fy + 0.65, z - d / 2 + 0.2, w, 0.9, 0.4);
            createMeshWithCollider(new THREE.BoxGeometry(w, 0.9, 0.4), trimMat, x, fy + 0.65, z + d / 2 - 0.2, w, 0.9, 0.4);
            createMeshWithCollider(new THREE.BoxGeometry(0.4, 0.9, d), trimMat, x - w / 2 + 0.2, fy + 0.65, z, 0.4, 0.9, d);
            createMeshWithCollider(new THREE.BoxGeometry(0.4, 0.9, d), trimMat, x + w / 2 - 0.2, fy + 0.65, z, 0.4, 0.9, d);
        }
    }
    state.buildingMarkers.push({ x, z, type: 'highrise' });
}

export function resetPlayer(weapons) {
    player.pos.set(0, getTerrainHeight(0, 0) + 1.5, 0);
    player.vel.set(0, 0, 0);
    player.yaw = 0;
    player.pitch = 0;
    player.health = player.maxHealth;
    player.onGround = false;
    player.onLadder = false;
    weapons.forEach(w => {
        if (w.type === 'gun') w.mag = w.magSize;
    });
    updateHUD(weapons);
}

export function generateWorld(weapons, newSeed = null) {
    const seed = newSeed !== null ? newSeed : Math.floor(Math.random() * 9000) + 1000;
    seedRandom(seed);

    clearGroup(worldGroup);
    clearGroup(bricksGroup);
    clearGroup(enemiesGroup);
    clearGroup(lootGroup);
    clearGroup(particlesGroup);

    state.staticColliders = [];
    state.ramps = [];
    state.ladders = [];
    state.buildingMarkers = [];
    state.brickMap.clear();
    state.enemies = [];
    state.lootDrops = [];
    state.particles = [];

    document.getElementById('world-seed').textContent = `#${seed}`;
    document.getElementById('pause-seed').textContent = `#${seed}`;

    buildTerrain();

    const towerCoords = [];
    for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2 + rand() * 0.4;
        const dist = 28 + rand() * 55;
        const tx = Math.cos(angle) * dist;
        const tz = Math.sin(angle) * dist;
        buildWatchTower(tx, tz);
        towerCoords.push({ x: tx, z: tz, r: 9 });
    }

    for (let i = 0; i < 4; i++) {
        const angle = (i / 4) * Math.PI * 2 + 0.5 + rand() * 0.4;
        const dist = 42 + rand() * 50;
        const bx = Math.cos(angle) * dist;
        const bz = Math.sin(angle) * dist;
        buildHighRise(bx, bz, 2 + Math.floor(rand() * 2));
        towerCoords.push({ x: bx, z: bz, r: 14 });
    }

    let treeCount = 0;
    for (let i = 0; i < 160 && treeCount < 90; i++) {
        const tx = (rand() - 0.5) * (WORLD_SIZE - 26);
        const tz = (rand() - 0.5) * (WORLD_SIZE - 26);
        if (Math.hypot(tx, tz) < 12) continue;
        let tooClose = false;
        for (const b of towerCoords) {
            if (Math.hypot(tx - b.x, tz - b.z) < b.r) {
                tooClose = true;
                break;
            }
        }
        if (!tooClose) {
            buildTree(tx, tz);
            treeCount++;
        }
    }

    for (let i = 0; i < 14; i++) {
        spawnEnemy();
    }

    resetPlayer(weapons);
}
