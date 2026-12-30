
import { state, player } from './state.js';

const radarCanvas = document.getElementById('radar-canvas');
const radarCtx = radarCanvas.getContext('2d');

export function setScreen(screenName) {
    state.gameState = screenName;
    document.getElementById('start-screen').classList.toggle('hidden', screenName !== 'menu');
    document.getElementById('pause-screen').classList.toggle('hidden', screenName !== 'paused');
    document.getElementById('gameover-screen').classList.toggle('hidden', screenName !== 'gameover');
    document.getElementById('hud').classList.toggle('hidden', screenName !== 'playing');
    document.getElementById('crosshair').classList.toggle('hidden', screenName !== 'playing');
}

export function updateRadar() {
    const w = radarCanvas.width;
    const h = radarCanvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const r = w / 2 - 4;
    const scale = r / 85;

    radarCtx.clearRect(0, 0, w, h);

    radarCtx.strokeStyle = 'rgba(255,255,255,0.12)';
    radarCtx.lineWidth = 1;
    radarCtx.beginPath();
    radarCtx.arc(cx, cy, r * 0.5, 0, Math.PI * 2);
    radarCtx.stroke();

    const sin = Math.sin(player.yaw);
    const cos = Math.cos(player.yaw);
    const toRadar = (wx, wz) => {
        const dx = wx - player.pos.x;
        const dz = wz - player.pos.z;
        const rx = dx * cos - dz * sin;
        const rz = dx * sin + dz * cos;
        return { x: cx + rx * scale, y: cy + rz * scale, dist: Math.hypot(dx, dz) };
    };

    for (const b of state.buildingMarkers) {
        const pt = toRadar(b.x, b.z);
        if (pt.dist < 82) {
            radarCtx.fillStyle = b.type === 'tower' ? '#f59e0b' : '#38bdf8';
            radarCtx.fillRect(pt.x - 3, pt.y - 3, 6, 6);
        }
    }

    radarCtx.fillStyle = '#ef4444';
    for (const e of state.enemies) {
        const pt = toRadar(e.group.position.x, e.group.position.z);
        if (pt.dist < 82) {
            radarCtx.beginPath();
            radarCtx.arc(pt.x, pt.y, 3, 0, Math.PI * 2);
            radarCtx.fill();
        }
    }

    radarCtx.fillStyle = '#ffffff';
    radarCtx.beginPath();
    radarCtx.moveTo(cx, cy - 5);
    radarCtx.lineTo(cx - 4, cy + 4);
    radarCtx.lineTo(cx + 4, cy + 4);
    radarCtx.closePath();
    radarCtx.fill();

    const deg = ((Math.round((-player.yaw * 180) / Math.PI) % 360) + 360) % 360;
    const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const dirName = dirs[Math.round(deg / 45) % 8];
    document.getElementById('compass-text').textContent = `${dirName} ${deg}°`;
}

export function updateHUD(weapons) {
    document.getElementById('health-text').textContent = Math.ceil(player.health);
    const hBar = document.getElementById('health-bar');
    hBar.style.width = `${(player.health / player.maxHealth) * 100}%`;
    hBar.className = player.health > 35
        ? 'h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-150'
        : 'h-full bg-gradient-to-r from-red-600 to-orange-500 transition-all duration-150';

    document.getElementById('kill-count').textContent = state.kills;
    const w = weapons[state.currentSlot];
    document.getElementById('weapon-name').textContent = w.name;
    if (w.type === 'build') {
        document.getElementById('ammo-current').textContent = state.playerBricks;
        document.getElementById('ammo-sep').textContent = '';
        document.getElementById('ammo-reserve').textContent = 'BRICKS';
        document.getElementById('reload-hint').textContent = 'LMB Place • RMB / X Break';
    } else {
        document.getElementById('ammo-current').textContent = w.mag;
        document.getElementById('ammo-sep').textContent = '/';
        document.getElementById('ammo-reserve').textContent = w.reserve;
        document.getElementById('reload-hint').textContent = state.isReloading
            ? 'Reloading...'
            : (w.mag === 0 ? 'Press [R] to reload!' : 'Press [R] to reload');
    }
    document.getElementById('pos-text').textContent = `X:${Math.round(player.pos.x)} Y:${Math.round(player.pos.y)} Z:${Math.round(player.pos.z)}`;
}
