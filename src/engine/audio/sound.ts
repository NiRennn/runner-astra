const tones = {
  coin: [1080, 1710, 0.094],
  jump: [265, 711, 0.21],
  down: [308, 87, 0.189],
  bonus: [534, 1484, 0.34],
  break: [965, 158, 0.37],
  crash: [170, 35, 0.431],
  click: [442, 697, 0.087],
}
export type SoundKey = keyof typeof tones
export class Sound {
  ctx?: AudioContext
  private music = new Audio()
  private sample = ''
  configure(music: string, collect: string) {
    if (music !== this.music.getAttribute('src')) {
      const playing = !this.music.paused
      this.music.pause()
      if (music) this.music.src = music
      else this.music.removeAttribute('src')
      if (playing) this.soundtrack(true)
    }
    if (this.sample !== collect) {
      this.sample = collect
      this.coin = undefined
      if (this.ctx) this.loadSample(this.ctx)
    }
  }
  private loadSample(ctx: AudioContext) {
    const url = this.sample
    if (!url) return
    fetch(url)
      .then((r) => r.arrayBuffer())
      .then((data) => ctx.decodeAudioData(data))
      .then((buffer) => {
        if (url === this.sample) this.coin = buffer
      })
      .catch(() => {})
  }
  private coin?: AudioBuffer
  voices = new Set<AudioScheduledSourceNode>()
  constructor() {
    this.music.loop = true
    this.music.volume = 0.32
  }
  soundtrack(enabled: boolean) {
    if (!enabled) this.music.pause()
    else if (this.music.paused && this.music.getAttribute('src')) this.music.play().catch(() => {})
  }
  dispose() {
    this.music.pause()
    this.music.removeAttribute('src')
    this.music.load()
    this.ctx?.close()
  }
  unlock() {
    try {
      if (!this.ctx) {
        const ctx = (this.ctx = new AudioContext())
        this.loadSample(ctx)
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {})
    } catch {}
  }
  stop() {
    for (const osc of this.voices) osc.stop()
    this.voices.clear()
    this.ctx?.suspend().catch(() => {})
  }
  play(key: SoundKey) {
    const c = this.ctx
    if (!c || !tones[key]) return
    if (key === 'coin' && this.coin) {
      const source = c.createBufferSource()
      source.buffer = this.coin
      const gain = c.createGain()
      gain.gain.value = 0.01875
      source.connect(gain).connect(c.destination)
      this.voices.add(source)
      source.onended = () => this.voices.delete(source)
      source.start()
      return
    }
    const [from, to, d] = tones[key],
      t = c.currentTime
    const osc = c.createOscillator(),
      gain = c.createGain()
    osc.type = ['crash', 'break', 'down'].includes(key) ? 'triangle' : 'sine'
    osc.frequency.setValueAtTime(from, t)
    osc.frequency.exponentialRampToValueAtTime(to, t + d * 0.8)
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(0.105, t + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + d)
    this.voices.add(osc)
    osc.onended = () => this.voices.delete(osc)
    osc.connect(gain)
    gain.connect(c.destination)
    osc.start()
    osc.stop(t + d)
  }
}
