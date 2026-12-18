// Sons gerados na hora com WebAudio (sem arquivos)

export class Sfx {
  ctx: AudioContext | null = null;
  muted = false;
  private noiseBuf: AudioBuffer | null = null;

  ensure() {
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === "suspended") void this.ctx.resume();
  }

  tone(freq: number, dur: number, type: OscillatorType = "square", vol = 0.05, slideTo?: number, delay = 0) {
    if (this.muted || !this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur: number, vol = 0.08, cutoff = 1200, delay = 0) {
    if (this.muted || !this.ctx) return;
    if (!this.noiseBuf) {
      const len = this.ctx.sampleRate;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    const t0 = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = cutoff;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  jump() {
    this.tone(480, 0.13, "square", 0.04, 900);
  }
  die() {
    this.tone(320, 0.55, "sawtooth", 0.06, 50);
    this.tone(160, 0.6, "square", 0.03, 40, 0.05);
  }
  poof() {
    this.tone(1400, 0.3, "triangle", 0.05, 220);
  }
  point() {
    this.tone(880, 0.07, "square", 0.03);
    this.tone(1320, 0.1, "square", 0.03, undefined, 0.07);
  }
  powerup() {
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.12, "square", 0.04, undefined, i * 0.07));
  }
  splat() {
    this.noise(0.18, 0.09, 900);
    this.tone(200, 0.12, "square", 0.03, 70);
  }
  bigSplat() {
    this.noise(0.6, 0.14, 700);
    this.tone(140, 0.5, "sawtooth", 0.05, 40);
  }
  shoot() {
    this.tone(260, 0.12, "square", 0.035, 120);
  }
  boss() {
    [196, 185, 175, 165].forEach((f, i) => this.tone(f, 0.22, "sawtooth", 0.05, undefined, i * 0.2));
  }
  stage() {
    this.tone(660, 0.12, "triangle", 0.05);
    this.tone(990, 0.2, "triangle", 0.05, undefined, 0.12);
  }
  achievement() {
    [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, 0.1, "triangle", 0.05, undefined, i * 0.06));
  }
  /** golinho de cerveja */
  gulp() {
    this.tone(620, 0.06, "sine", 0.06, 300);
    this.tone(540, 0.07, "sine", 0.05, 260, 0.07);
  }
  /** trombone triste: "uóm uóm uóm uóóóm" */
  sad() {
    [392, 370, 349].forEach((f, i) => this.tone(f, 0.28, "sawtooth", 0.045, f * 0.97, i * 0.3));
    this.tone(330, 0.9, "sawtooth", 0.045, 300, 0.9);
  }
  /** algo fugindo rápido */
  whoosh() {
    this.noise(0.35, 0.06, 2600);
    this.tone(300, 0.3, "triangle", 0.03, 1200);
  }
  /** tirinho de estrela */
  pew() {
    this.tone(1100, 0.07, "square", 0.018, 1700);
  }
  /** mordida do Leão */
  chomp() {
    this.tone(150, 0.08, "square", 0.06, 90);
    this.tone(130, 0.1, "square", 0.05, 70, 0.1);
    this.noise(0.1, 0.06, 1500, 0.02);
  }
  /** caixa registradora (pacote chegou) */
  ching() {
    this.tone(1568, 0.06, "triangle", 0.04);
    this.tone(2093, 0.18, "triangle", 0.04, undefined, 0.06);
  }
  /** tiro de AWP: "PAAAU" */
  awp() {
    this.noise(0.5, 0.2, 2400);
    this.noise(0.25, 0.16, 400);
    this.tone(90, 0.35, "sawtooth", 0.07, 35);
  }
  /** ferrolho: tic-tac */
  bolt() {
    this.noise(0.04, 0.08, 4000, 0.35);
    this.tone(700, 0.04, "square", 0.03, 400, 0.38);
    this.noise(0.05, 0.08, 3000, 0.62);
    this.tone(500, 0.05, "square", 0.03, 900, 0.64);
  }
  /** zoom da luneta */
  zoom() {
    this.tone(1800, 0.03, "square", 0.025);
  }
  /** pente vazio / recarga */
  reload() {
    this.noise(0.06, 0.07, 2500);
    this.noise(0.06, 0.07, 2500, 0.9);
    this.tone(400, 0.06, "square", 0.03, 800, 1.6);
  }
  /** flash estourando + o zumbido */
  flashbang(blind: number) {
    this.noise(0.15, 0.18, 5000);
    if (blind > 0) this.tone(3600, Math.max(0.6, blind), "sine", 0.05 * Math.min(1, blind), 3500, 0.1);
  }
  /** pino da flash */
  ping() {
    this.tone(2400, 0.05, "triangle", 0.03);
  }
  /** latido */
  bark() {
    this.tone(420, 0.09, "sawtooth", 0.06, 260);
    this.tone(380, 0.12, "sawtooth", 0.05, 220, 0.14);
  }
  /** resmungo do Vitu */
  grumble() {
    this.tone(110, 0.25, "sawtooth", 0.035, 90);
  }
  /** rebatida */
  bonk() {
    this.tone(180, 0.09, "square", 0.05, 600);
    this.noise(0.08, 0.06, 3000);
  }
}
