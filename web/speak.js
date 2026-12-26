// Records a few seconds from the microphone and asks our server what was said.

// GitHub Pages only serves files, so there the server is on another address.
export const API = location.hostname.endsWith('.github.io') ? 'https://anaganaga.onrender.com' : ''
const LONGEST = 5000 // a sign is one word

export const canRecord = () => !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder)

// The free server sleeps when nobody visits, so wake it before it is needed.
export const wake = () => fetch(`${API}/api/health`).catch(() => {})

// Starts at once. `clip` arrives after stop(), or after five seconds.
export async function record() {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
  const recorder = new MediaRecorder(stream, { audioBitsPerSecond: 32000 })
  const parts = []
  recorder.ondataavailable = (e) => parts.push(e.data)
  const clip = new Promise((done) => {
    recorder.onstop = () => {
      stream.getTracks().forEach((t) => t.stop())
      done(new Blob(parts, { type: recorder.mimeType.split(';')[0] }))
    }
  })
  const stop = () => recorder.state === 'recording' && recorder.stop()
  recorder.start()
  setTimeout(stop, LONGEST)
  return { clip, stop }
}

// Saaras makes up a sound when it is sent silence, so check for a voice first.
async function silent(clip) {
  const audio = new AudioContext()
  try {
    const sound = await audio.decodeAudioData(await clip.arrayBuffer())
    return sound.getChannelData(0).every((x) => Math.abs(x) < 0.01)
  } catch {
    return false // this browser can’t check its own recording, so let the server try
  } finally {
    audio.close()
  }
}

export async function hear(clip, lang) {
  if (await silent(clip)) throw new Error('We didn’t hear anything. Check your microphone and try again.')
  let reply
  try {
    reply = await fetch(`${API}/api/hear?lang=${lang}`, {
      method: 'POST', headers: { 'Content-Type': clip.type }, body: clip, signal: AbortSignal.timeout(90000),
    })
  } catch {
    throw new Error('We couldn’t reach the server. Try again in a minute, or show the answer.')
  }
  const { text, detail } = await reply.json().catch(() => ({}))
  if (!reply.ok) throw new Error(typeof detail === 'string' ? detail : 'That didn’t work. Try again, or show the answer.')
  return text
}
