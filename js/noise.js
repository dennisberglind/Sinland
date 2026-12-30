
        export let worldSeed = Math.floor(Math.random() * 9000) + 1000;
        let rngState = worldSeed;

        export function seedRandom(s) {
            rngState = s % 2147483647;
            if (rngState <= 0) rngState += 2147483646;
        }

        export function rand() {
            rngState = (rngState * 16807) % 2147483647;
            return (rngState - 1) / 2147483646;
        }

        function hash2D(ix, iz, seed) {
            let n = Math.imul(ix, 374761393) + Math.imul(iz, 668265263) + Math.imul(seed, 1442695041);
            n = (n ^ (n >>> 13)) * 1274126177;
            return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
        }

        export function valueNoise2D(x, z, seed) {
            const ix = Math.floor(x);
            const iz = Math.floor(z);
            const fx = x - ix;
            const fz = z - iz;
            const ux = fx * fx * (3 - 2 * fx);
            const uz = fz * fz * (3 - 2 * fz);

            const a = hash2D(ix, iz, seed);
            const b = hash2D(ix + 1, iz, seed);
            const c = hash2D(ix, iz + 1, seed);
            const d = hash2D(ix + 1, iz + 1, seed);

            return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
        }
        export function getTerrainHeight(x, z) {
            const n1 = valueNoise2D(x * 0.015, z * 0.015) * 14;
            const n2 = valueNoise2D(x * 0.05 + 100, z * 0.05 + 100) * 3.5;
            const n3 = valueNoise2D(x * 0.14 - 50, z * 0.14 - 50) * 1.1;
            const distFromCenter = Math.hypot(x, z);
            const flatten = Math.min(1, Math.max(0, (distFromCenter - 10) / 28));
            return (n1 + n2 + n3 - 6.5) * (0.25 + 0.75 * flatten);
        }
