
import {
    scene, camera, worldGroup, bricksGroup,
    BRICK_SIZE, PLAYER_HEIGHT, PLAYER_RADIUS,
    state, player
} from './state.js';
import { sound } from './sound.js';

export const brickGeo = new THREE.BoxGeometry(BRICK_SIZE, BRICK_SIZE, BRICK_SIZE);
export const brickMat = new THREE.MeshStandardMaterial({ color: 0xb94a3e, roughness: 0.85, metalness: 0.05 });

const ghostMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.45, wireframe: false });
export const ghostMesh = new THREE.Mesh(brickGeo, ghostMat);
ghostMesh.visible = false;
const ghostWire = new THREE.LineSegments(
    new THREE.EdgesGeometry(brickGeo),
    new THREE.LineBasicMaterial({ color: 0xfde68a })
);
ghostMesh.add(ghostWire);
scene.add(ghostMesh);

const raycaster = new THREE.Raycaster();

export function getAimBuildInfo() {
    raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
    const targets = [...bricksGroup.children, ...worldGroup.children];
    const hits = raycaster.intersectObjects(targets, false);
    for (const h of hits) {
        if (h.distance > 14) break;
        if (h.face) {
            const normal = h.face.normal.clone().transformDirection(h.object.matrixWorld);
            const placePos = h.point.clone().add(normal.multiplyScalar(BRICK_SIZE * 0.45));
            const gx = Math.round(placePos.x / BRICK_SIZE);
            const gy = Math.round(placePos.y / BRICK_SIZE);
            const gz = Math.round(placePos.z / BRICK_SIZE);
            return {
                hit: h,
                gx, gy, gz,
                worldPos: new THREE.Vector3(gx * BRICK_SIZE, gy * BRICK_SIZE, gz * BRICK_SIZE)
            };
        }
    }
    return null;
}

export function placeBrickAt(gx, gy, gz, spawnParticles, updateHUD) {
    if (state.playerBricks <= 0) return;
    const key = `${gx},${gy},${gz}`;
    if (state.brickMap.has(key)) return;

    const wx = gx * BRICK_SIZE;
    const wy = gy * BRICK_SIZE;
    const wz = gz * BRICK_SIZE;

    // Avoid placing directly inside the player's body
    if (
        Math.abs(wx - player.pos.x) < BRICK_SIZE * 0.55 + PLAYER_RADIUS &&
        Math.abs(wz - player.pos.z) < BRICK_SIZE * 0.55 + PLAYER_RADIUS &&
        wy + BRICK_SIZE / 2 > player.pos.y - PLAYER_HEIGHT &&
        wy - BRICK_SIZE / 2 < player.pos.y + 0.2
    ) {
        return;
    }

    const mesh = new THREE.Mesh(brickGeo, brickMat);
    mesh.position.set(wx, wy, wz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData = { isBrick: true, key };
    bricksGroup.add(mesh);
    state.brickMap.set(key, mesh);

    state.playerBricks--;
    sound.placeBrick();
    spawnParticles(new THREE.Vector3(wx, wy, wz), 0xd97706, 6);
    updateHUD();
    }
export function removeAimedBrick(spawnParticles, updateHUD) {
    raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
    const hits = raycaster.intersectObjects(bricksGroup.children, false);
    if (hits.length > 0 && hits[0].distance <= 14) {
        const brick = hits[0].object;
        const key = brick.userData.key;
        bricksGroup.remove(brick);
        state.brickMap.delete(key);
        state.playerBricks++;
        sound.removeBrick();
        spawnParticles(brick.position.clone(), 0xb94a3e, 8);
        updateHUD();
    }
}
