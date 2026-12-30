
        class SoundEngine {
            constructor() {
                this.ctx = null;
            }

            init() {
                if (!this.ctx) {
                    const AudioCtx = window.AudioContext || window.webkitAudioContext;
                    if (AudioCtx) this.ctx = new AudioCtx();
                }
                if (this.ctx && this.ctx.state === 'suspended') {
                    this.ctx.resume();
                }
            }

            playNoise(duration, filterFreq, volume, type = 'bandpass') {
                if (!this.ctx) return;
                const bufferSize = Math.floor(this.ctx.sampleRate * duration);
                const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
                const data = buffer.getChannelData(0);
                for (let i = 0; i < bufferSize; i++) {
                    data[i] = Math.random() * 2 - 1;
                }
                const source = this.ctx.createBufferSource();
                source.buffer = buffer;

                const filter = this.ctx.createBiquadFilter();
                filter.type = type;
                filter.frequency.setValueAtTime(filterFreq, this.ctx.currentTime);

                const gain = this.ctx.createGain();
                gain.gain.setValueAtTime(volume, this.ctx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

                source.connect(filter);
                filter.connect(gain);
                gain.connect(this.ctx.destination);
                source.start();
            }

            playTone(freqStart, freqEnd, duration, type = 'sine', volume = 0.15) {
                if (!this.ctx) return;
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = type;
                osc.frequency.setValueAtTime(freqStart, this.ctx.currentTime);
                osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), this.ctx.currentTime + duration);

                gain.gain.setValueAtTime(volume, this.ctx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

                osc.connect(gain);
                gain.connect(this.ctx.destination);
                osc.start();
                osc.stop(this.ctx.currentTime + duration);
            }

            shootPistol() {
                this.playNoise(0.11, 1400, 0.25);
                this.playTone(260, 70, 0.09, 'triangle', 0.22);
            }

            shootShotgun() {
                this.playNoise(0.28, 700, 0.42, 'lowpass');
                this.playTone(160, 40, 0.18, 'sawtooth', 0.28);
            }

            shootRifle() {
                this.playNoise(0.09, 1800, 0.22);
                this.playTone(320, 90, 0.07, 'square', 0.14);
            }

            reload() {
                this.playTone(420, 620, 0.08, 'sine', 0.08);
                setTimeout(() => this.playTone(620, 880, 0.09, 'sine', 0.08), 160);
            }

            placeBrick() {
                this.playTone(220, 110, 0.08, 'square', 0.14);
                this.playNoise(0.07, 900, 0.12);
            }

            removeBrick() {
                this.playNoise(0.12, 600, 0.18, 'bandpass');
                this.playTone(140, 60, 0.1, 'triangle', 0.12);
            }

            enemyHit() {
                this.playTone(520, 240, 0.06, 'sine', 0.12);
            }

            enemyDie() {
                this.playTone(240, 45, 0.25, 'sawtooth', 0.16);
                this.playNoise(0.2, 500, 0.18, 'lowpass');
            }

            playerHurt() {
                this.playTone(150, 55, 0.2, 'sawtooth', 0.22);
            }

            pickup() {
                this.playTone(580, 920, 0.12, 'sine', 0.12);
            }

            footstep() {
                this.playNoise(0.05, 320, 0.05, 'lowpass');
            }
        }
export const sound = new SoundEngine();
