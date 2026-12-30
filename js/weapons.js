
import {
    camera, worldGroup, bricksGroup,
    state, player
} from './state.js';
import { sound } from './sound.js';
import { brickMat, ghostMesh, getAimBuildInfo, placeBrickAt } from './building.js';
import { damageEnemy, spawnParticles } from './enemies.js';
import { updateHUD } from './hud.js';

export const weapons = [
    {
        id: 'pistol', name: 'Pistol', type: 'gun',
        damage: 28, fireRate: 0.22, auto: false,
        magSize: 15, mag: 15, reserve: 120,
        reloadTime: 1.1, spread: 0.012, pellets: 1, range: 120, recoil: 0.04
    },
    {
        id: 'shotgun', name: 'Shotgun', type: 'gun',
        damage: 16, fireRate: 0.72, auto: false,
        magSize: 6, mag: 6, reserve: 48,
        reloadTime: 1.5, spread: 0.085, pellets: 7, range: 45, recoil: 0.14
    },
    {
        id: 'rifle', name: 'Assault Rifle', type: 'gun',
        damage: 20, fireRate: 0.1, auto: true,
        magSize: 30, mag: 30, reserve: 180,
        reloadTime: 1.35, spread: 0.022, pellets: 1, range: 160, recoil: 0.025
    },
    {
        id: 'brick', name: 'Brick Tool', type: 'build',
        fireRate: 0.18
    }
];

export const vmGroup = new THREE.Group();
camera.add(vmGroup);
vmGroup.position.set(0.32, -0.26, -0.45);

const vmMeshes = [];

export const muzzleFlash = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 6, 6),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
);
muzzleFlash.visible = false;
vmGroup.add(muzzleFlash);

const raycaster = new THREE.Raycaster();

export function buildViewmodels() {
    const metalDark = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.7 });
    const metalLight = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.3, metalness: 0.8 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });

    // 0: Pistol
    const pistol = new THREE.Group();
    const pBody = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 0.28), metalDark);
    const pSlide = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.04, 0.24), metalLight);
    pSlide.position.set(0, 0.055, -0.01);
    const pGrip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.08), metalDark);
    pGrip.position.set(0, -0.1, 0.08);
    pGrip.rotation.x = 0.22;
    pistol.add(pBody, pSlide, pGrip);
    vmGroup.add(pistol);
    vmMeshes.push(pistol);

    // 1: Shotgun
    const shotgun = new THREE.Group();
    const sBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.65, 8), metalDark);
    sBarrel.rotation.x = Math.PI / 2;
    sBarrel.position.set(0, 0.02, -0.18);
    const sTube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.5, 8), metalLight);
    sTube.rotation.x = Math.PI / 2;
    sTube.position.set(0, -0.025, -0.12);
    const sStock = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.11, 0.32), woodMat);
    sStock.position.set(0, -0.03, 0.16);
    shotgun.add(sBarrel, sTube, sStock);
    vmGroup.add(shotgun);
    vmMeshes.push(shotgun);

    // 2: Assault Rifle
    const rifle = new THREE.Group();
    const rBody = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.1, 0.42), metalDark);
    const rBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.38, 8), metalLight);
    rBarrel.rotation.x = Math.PI / 2;
    rBarrel.position.set(0, 0.015, -0.34);
    const rMag = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.18, 0.07), metalDark);
    rMag.position.set(0, -0.11, -0.05);
    rMag.rotation.x = 0.2;
    const rSight = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.08), metalLight);
    rSight.position.set(0, 0.07, 0.04);
    rifle.add(rBody, rBarrel, rMag, rSight);
    vmGroup.add(rifle);
    vmMeshes.push(rifle);

    // 3: Brick Tool
    const brickTool = new THREE.Group();
    const btMesh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), brickMat);
    brickTool.add(btMesh);
    vmGroup.add(brickTool);
    vmMeshes.push(brickTool);

    switchSlot(0);
}

export function switchSlot(index) {
    if (index < 0 || index > 3) return;
    state.currentSlot = index;
    state.isReloading = false;
    vmMeshes.forEach((m, i) => { m.visible = (i === state.currentSlot); });

    const isBuild = weapons[state.currentSlot].type === 'build';
    const crosshair = document.getElementById('crosshair');
    const modeInd = document.getElementById('mode-indicator');
    if (isBuild) {
        crosshair.classList.add('build-mode');
        modeInd.classList.remove('hidden');
    } else {
        crosshair.classList.remove('build-mode');
        modeInd.classList.add('hidden');
        ghostMesh.visible = false;
    }

    for (let i = 0; i < 4; i++) {
        const el = document.getElementById(
