
        let worldSeed = Math.floor(Math.random() * 9000) + 1000;
        let rngState = worldSeed;

        function seedRandom(s) {
            rngState = s % 2147483647;
            if (rngState <= 0) rngState += 2147483646;
        }

        function rand() {
            rngState = (rngState * 16807) % 2147483647;
            return (rngState - 1) / 2147483646;
        }

        function hash2D(ix, iz, seed) {
            let n = Math.imul(ix, 374761393) + Math.imul(iz, 668265263) + Math.imul(seed, 1442695041);
            n = (n ^ (n >>> 13)) * 1274126177;
            return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
        }

        function valueNoise2D(x, z, seed) {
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
