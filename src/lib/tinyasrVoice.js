// বাংলা অফলাইন ভয়েস — tinyasr (https://github.com/dkaraush/tinyasr, Apache-2.0)
// মডেল: TelegramMessenger/TinyASR (HuggingFace) bn + silero-vad।
// প্রথমবার মাইক চাপলেই মডেল নামে (~৩৪ MB + VAD ~২ MB + WASM ~০.৯ MB),
// Cache API-তে সেভ থাকে — এরপর ভয়েস পুরোপুরি offline চলে, অডিও ডিভাইসের বাইরে যায় না।

const MODELS_JSON = 'https://huggingface.co/TelegramMessenger/TinyASR/resolve/main/models.json'
const WASM_URLS = [
  'https://cdn.jsdelivr.net/gh/dkaraush/tinyasr@main/web/tinyasr-relaxed.wasm',
  'https://cdn.jsdelivr.net/gh/dkaraush/tinyasr@main/web/tinyasr.wasm',
]
const CACHE_NAME = 'tinyasr-bn-v1'

// INTEGRATION.md-এর version rule: code অনুযায়ী সর্বোচ্চ version যেটা ≤ library version
export const resolveModel = (entries, code, libVersion) => {
  let best = null
  for (const e of entries || []) {
    if (e.version > libVersion) continue
    const langs = (e.languages || []).map((l) => String(l).toLowerCase().replace(/_/g, '-'))
    if (!langs.includes(code.toLowerCase())) continue
    if (!best || e.version > best.version) best = e
  }
  return best
}

const cacheGet = async (key) => {
  try {
    const cache = await caches.open(CACHE_NAME)
    const res = await cache.match(key)
    return res ? await res.arrayBuffer() : null
  } catch { return null }
}

const cachePut = async (key, buf) => {
  try {
    const cache = await caches.open(CACHE_NAME)
    await cache.put(key, new Response(buf))
  } catch { /* cache না হলেও চলবে */ }
}

export const isModelCached = async () => {
  const [wasm, model, vad] = await Promise.all([
    cacheGet('tinyasr.wasm'), cacheGet('bn-model'), cacheGet('silero-vad'),
  ])
  return Boolean(wasm && model && vad)
}

const downloadWithProgress = async (url, onProgress, signal) => {
  const res = await fetch(url, { signal })
  if (!res.ok) throw new Error(`download failed: ${res.status}`)
  const total = Number(res.headers.get('content-length')) || 0
  if (!res.body?.getReader) return res.arrayBuffer()
  const reader = res.body.getReader()
  const parts = []
  let received = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    parts.push(value)
    received += value.length
    if (onProgress) onProgress(received, total)
  }
  const buf = new Uint8Array(received)
  let off = 0
  for (const p of parts) { buf.set(p, off); off += p.length }
  return buf.buffer
}

const gunzip = async (buf) => {
  const b = new Uint8Array(buf, 0, Math.min(2, buf.byteLength))
  if (b[0] !== 0x1f || b[1] !== 0x8b) return buf
  return new Response(
    new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))
  ).arrayBuffer()
}

let enginePromise = null

// মডেল নামানো + WASM load। onProgress({stage, received, total})
export const loadTinyAsr = ({ onProgress, signal } = {}) => {
  if (enginePromise) return enginePromise
  enginePromise = (async () => {
    // ১) WASM
    let wasmBuf = await cacheGet('tinyasr.wasm')
    if (!wasmBuf) {
      onProgress?.({ stage: 'wasm', received: 0, total: 0 })
      let lastErr = null
      for (const url of WASM_URLS) {
        try {
          const buf = await downloadWithProgress(url, (r, t) => onProgress?.({ stage: 'wasm', received: r, total: t }), signal)
          if (WebAssembly.validate(buf)) { wasmBuf = buf; break }
        } catch (e) { lastErr = e; if (e.name === 'AbortError') throw e }
      }
      if (!wasmBuf) throw lastErr || new Error('WASM download failed')
      await cachePut('tinyasr.wasm', wasmBuf)
    }
    const { instance } = await WebAssembly.instantiate(wasmBuf, {
      env: { now: () => performance.now() / 1000 },
    })
    const x = instance.exports
    const libVersion = x.tinyasr_version()

    // ২) মডেলের ঠিকানা (models.json, cache থাকলে offline-এও)
    let modelBuf = await cacheGet('bn-model')
    let vadBuf = await cacheGet('silero-vad')
    if (!modelBuf || !vadBuf) {
      const res = await fetch(MODELS_JSON, { signal })
      if (!res.ok) throw new Error('models.json download failed')
      const entries = await res.json()
      const bn = resolveModel(entries, 'bn', libVersion)
      const vad = resolveModel(entries, 'silero-vad', libVersion)
      if (!bn || !vad) throw new Error('বাংলা মডেল পাওয়া যায়নি')
      if (!modelBuf) {
        onProgress?.({ stage: 'model', received: 0, total: 0 })
        modelBuf = await gunzip(await downloadWithProgress(
          bn.model, (r, t) => onProgress?.({ stage: 'model', received: r, total: t }), signal
        ))
        await cachePut('bn-model', modelBuf)
      }
      if (!vadBuf) {
        onProgress?.({ stage: 'vad', received: 0, total: 0 })
        vadBuf = await gunzip(await downloadWithProgress(
          vad.model, (r, t) => onProgress?.({ stage: 'vad', received: r, total: t }), signal
        ))
        await cachePut('silero-vad', vadBuf)
      }
    }

    // ৩) মডেল load
    const mem = () => new Uint8Array(x.memory.buffer)
    const str = (p) => {
      if (!p) return null
      const m = mem(); let e = p
      while (m[e]) e++
      return new TextDecoder().decode(m.slice(p, e))
    }
    const put = (buf) => {
      const b = new Uint8Array(buf)
      const p = x.tinyasr_alloc(b.length)
      mem().set(b, p)
      return [p, b.length]
    }
    const a = put(modelBuf); const v = put(vadBuf)
    const err = x.tinyasr_alloc(256); mem().fill(0, err, err + 256)
    const model = x.tinyasr_load(a[0], a[1], v[0], v[1], err, 256)
    const errText = str(err)
    x.tinyasr_dealloc(a[0], a[1]); x.tinyasr_dealloc(v[0], v[1]); x.tinyasr_dealloc(err, 256)
    if (!model) throw new Error(errText || 'মডেল load করা যায়নি')

    return { x, model, mem, str, put }
  })()
  enginePromise.catch(() => { enginePromise = null })
  return enginePromise
}

const wordsToText = (words) =>
  (words || []).map((w, i) => (i && !w.join ? ' ' : '') + w.text).join('').trim()

// মাইক থেকে শুনে transcript দেয়। onPartial(text) লাইভ, শেষে resolve(finalText)।
// stop() ডাকলে থামে। Auto-stop: ১২ সেকেন্ড।
export const listenBengali = async (engine, { onPartial } = {}) => {
  const { x, model, mem, str, put } = engine
  const lang = put(new TextEncoder().encode('bn\0'))
  const err = x.tinyasr_alloc(512); mem().fill(0, err, err + 512)
  const session = x.tinyasr_session_new(model, lang[0], x.tinyasr_clock(), 1, 0, err, 512)
  const errText = str(err)
  x.tinyasr_dealloc(lang[0], lang[1]); x.tinyasr_dealloc(err, 512)
  if (!session) throw new Error(errText || 'ভয়েস session শুরু করা যায়নি')

  let committed = []
  let partialText = ''
  const handleEvents = (events) => {
    for (const e of events || []) {
      if (e.type === 'commit') committed = [...committed, ...(e.words || [])]
      else if (e.type === 'replace') committed = e.words || []
      else if (e.type === 'partial') partialText = wordsToText([...(e.open || []), ...(e.tail || [])])
    }
    const text = [wordsToText(committed), partialText].filter(Boolean).join(' ')
    onPartial?.(text)
    return text
  }
  const pushPcm = (pcm) => {
    const p = x.tinyasr_alloc(pcm.length * 4)
    new Float32Array(x.memory.buffer, p, pcm.length).set(pcm)
    try { return handleEvents(JSON.parse(str(x.tinyasr_session_push(session, p, pcm.length)))) }
    finally { x.tinyasr_dealloc(p, pcm.length * 4) }
  }

  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
  })
  const ctx = new AudioContext()
  // tinyasr web demo-র resampler worklet (16kHz mono, 40ms chunk)
  const proc = `class P extends AudioWorkletProcessor{constructor(){super();this.r=sampleRate/16000;this.t=0;this.p=0;this.q=0;this.o=[]}
process(i){const c=i[0][0];if(!c)return true;const r=this.r,n=c.length,x=new Float32Array(n);
for(let j=0;j<n;j++){const a=j>0?c[j-1]:this.p,b=c[j],d=j+1<n?c[j+1]:c[j];x[j]=r>=2?(a+b+d)/3:b}
let t=this.t;while(t<n-1){const k=Math.floor(t),f=t-k,a=k<0?this.q:x[k];this.o.push(a+(x[k+1]-a)*f);t+=r}
this.t=t-n;this.p=c[n-1];this.q=x[n-1];
if(this.o.length>=640){const o=Float32Array.from(this.o);this.o=[];this.port.postMessage(o,[o.buffer])}return true}}
registerProcessor("p",P)`
  await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([proc], { type: 'text/javascript' })))
  const src = ctx.createMediaStreamSource(stream)
  const node = new AudioWorkletNode(ctx, 'p')
  node.port.onmessage = (ev) => { try { pushPcm(ev.data) } catch { /* ignore chunk */ } }
  src.connect(node)
  if (ctx.state === 'suspended') await ctx.resume()

  let stopped = false
  const stop = () => {
    if (stopped) return Promise.resolve('')
    stopped = true
    stream.getTracks().forEach((t) => t.stop())
    ctx.close().catch(() => {})
    let finalText = ''
    try {
      finalText = handleEvents(JSON.parse(str(x.tinyasr_session_finish(session))))
    } catch { finalText = [wordsToText(committed), partialText].filter(Boolean).join(' ') }
    x.tinyasr_session_free(session)
    return Promise.resolve(finalText.trim())
  }
  const timer = setTimeout(() => { stop() }, 12000)
  return { stop: async () => { clearTimeout(timer); return stop() } }
}
