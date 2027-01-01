/*
 * Mooko's music, played by the browser itself (no audio files): a short fanfare for a stamp, a grand
 * one with drums for a full card, and a single honk when Mooko is tapped. Open fifths, as on old
 * horns without valves.
 * Browsers only allow sound after the guest has touched the page; until then it stays silent.
 */

/** Start and length in seconds, then the notes (MIDI numbers, 69 = A4). */
type Chord = [at: number, length: number, notes: number[]]
type Tune = { chords: Chord[]; drums: number[]; cymbals: number[] }

/** Starts when the stamp lands. */
export const FANFARE: Tune = {
  chords: [
    [0, 0.12, [67, 74]],
    [0.16, 0.12, [67, 74]],
    [0.32, 0.18, [69, 76]],
    [0.54, 0.17, [72, 79]],
    [0.74, 0.85, [67, 74, 79]],
  ],
  drums: [],
  cymbals: [],
}
export const GRAND: Tune = {
  chords: [
    [0, 0.34, [55, 67, 74]],
    [0.42, 0.1, [67, 74]],
    [0.56, 0.12, [67, 74]],
    [0.72, 0.3, [57, 69, 76]],
    [1.06, 0.3, [60, 72, 79]],
    [1.42, 1.55, [55, 62, 67, 74, 79]],
  ],
  drums: [0, 0.42, 0.56, 0.72, 1.06, 1.24, 1.33, 1.42, 1.78, 2.14, 2.5],
  cymbals: [0, 1.42],
}
const HONK: Tune = { chords: [[0, 0.3, [67, 74]]], drums: [], cymbals: [] }

/** Length in seconds and how fast it dies away. */
const HALL = [1, 2.5] as const
const SKIN = [0.12, 4] as const
const CYMBAL = [1.1, 3] as const

const pitch = (note: number) => 440 * 2 ** ((note - 69) / 12)

const made = new WeakMap<BaseAudioContext, Map<number, AudioBuffer>>()

/** Noise that dies away: an echo, and with a filter also cymbals and drum skins. Made once for each length. */
function noise(ctx: BaseAudioContext, [seconds, fade]: readonly [number, number]) {
  const ready = made.get(ctx) ?? new Map<number, AudioBuffer>()
  made.set(ctx, ready)
  const known = ready.get(seconds)
  if (known) return known
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** fade
  ready.set(seconds, buffer)
  return buffer
}

/** One horn: bright as it is blown, rounder while it is held, and the pitch slides up into place. */
function horn(ctx: BaseAudioContext, out: AudioNode, note: number, start: number, length: number, loud: number) {
  const [hz, end] = [pitch(note), start + length]
  const volume = ctx.createGain()
  volume.gain.setValueAtTime(0, start)
  volume.gain.linearRampToValueAtTime(loud, start + 0.025)
  volume.gain.linearRampToValueAtTime(loud * 0.75, start + Math.min(0.12, length))
  volume.gain.setValueAtTime(loud * 0.75, end)
  volume.gain.linearRampToValueAtTime(0, end + 0.09)
  const tone = ctx.createBiquadFilter()
  tone.type = "lowpass"
  tone.frequency.setValueAtTime(hz * 1.5, start)
  tone.frequency.linearRampToValueAtTime(hz * 6, start + 0.05)
  tone.frequency.exponentialRampToValueAtTime(hz * 3.5, end + 0.05)
  tone.connect(volume).connect(out)
  for (const cents of [-6, 6]) {
    const reed = ctx.createOscillator()
    reed.type = "sawtooth"
    reed.detune.value = cents
    reed.frequency.setValueAtTime(hz * 0.97, start)
    reed.frequency.exponentialRampToValueAtTime(hz, start + 0.04)
    if (length > 0.6) {
      // A long note starts to tremble a little.
      const shake = ctx.createOscillator()
      const depth = ctx.createGain()
      shake.frequency.value = 5.5
      depth.gain.setValueAtTime(0, start + 0.25)
      depth.gain.linearRampToValueAtTime(7, start + 0.6)
      shake.connect(depth).connect(reed.detune)
      shake.start(start)
      shake.stop(end + 0.1)
    }
    reed.connect(tone)
    reed.start(start)
    reed.stop(end + 0.1)
  }
}

function hit(ctx: BaseAudioContext, out: AudioNode, start: number, kind: "drum" | "cymbal") {
  const source = ctx.createBufferSource()
  const filter = ctx.createBiquadFilter()
  const volume = ctx.createGain()
  const drum = kind === "drum"
  source.buffer = noise(ctx, drum ? SKIN : CYMBAL)
  filter.type = drum ? "lowpass" : "highpass"
  filter.frequency.value = drum ? 900 : 5000
  volume.gain.value = drum ? 0.5 : 0.16
  source.connect(filter).connect(volume).connect(out)
  source.start(start)
  if (!drum) return
  const skin = ctx.createOscillator()
  const boom = ctx.createGain()
  skin.frequency.setValueAtTime(150, start)
  skin.frequency.exponentialRampToValueAtTime(75, start + 0.2)
  boom.gain.setValueAtTime(0.9, start)
  boom.gain.exponentialRampToValueAtTime(0.001, start + 0.32)
  skin.connect(boom).connect(out)
  skin.start(start)
  skin.stop(start + 0.34)
}

/** Writes a tune into `ctx`, in a small stone hall. Returns what to call to fade it out early. */
export function perform(ctx: BaseAudioContext, tune: Tune, start: number) {
  const master = ctx.createGain()
  // Drums go around the horns' compressor, or every beat would push the horns down.
  const level = ctx.createDynamicsCompressor()
  const beat = ctx.createGain()
  const hall = ctx.createConvolver()
  const echo = ctx.createGain()
  master.gain.value = 0.42
  beat.gain.value = 0.45
  hall.buffer = noise(ctx, HALL)
  echo.gain.value = 1.3
  level.connect(master)
  beat.connect(master)
  level.connect(hall).connect(echo).connect(master)
  beat.connect(hall)
  master.connect(ctx.destination)
  for (const [at, length, notes] of tune.chords) for (const note of notes) horn(ctx, level, note, start + at, length, 0.5 / Math.sqrt(notes.length))
  for (const at of tune.drums) hit(ctx, beat, start + at, "drum")
  for (const at of tune.cymbals) hit(ctx, beat, start + at, "cymbal")
  return () => {
    master.gain.setValueAtTime(master.gain.value, ctx.currentTime)
    master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.15)
  }
}

let audio: AudioContext | null = null
let lastHonk = 0

function wake() {
  if (!audio) {
    // iPhones: play along with the guest's own music, and stay quiet when the phone is on silent.
    const session = (navigator as { audioSession?: { type: string } }).audioSession
    if (session) session.type = "ambient"
    audio = new AudioContext()
    for (const kind of [HALL, SKIN, CYMBAL]) noise(audio, kind)
  }
  if (audio.state !== "running") void audio.resume().catch(() => {})
  return audio
}

/** Gets sound ready at the guest's first touch, so that the next stamp can play. Returns the clean-up. */
export function allowSound() {
  const stop = new AbortController()
  for (const touch of ["pointerup", "keydown"]) document.addEventListener(touch, wake, { passive: true, signal: stop.signal })
  return () => {
    stop.abort()
    void audio?.close()
    audio = null
  }
}

/** Starts in `wait` seconds, or not at all: music that starts late no longer fits what Mooko does. */
export function playFanfare(grand: boolean, wait = 0.01): () => void {
  // Came here by a tap on another page of ours: that counts as well.
  if (!audio && navigator.userActivation?.hasBeenActive) wake()
  if (audio?.state !== "running") return () => {}
  return perform(audio, grand ? GRAND : FANFARE, audio.currentTime + wait)
}

/** One toot, for a tap on Mooko. */
export function honk() {
  if (performance.now() - lastHonk < 150) return
  lastHonk = performance.now()
  const ctx = wake()
  perform(ctx, HONK, ctx.currentTime + 0.01)
}
