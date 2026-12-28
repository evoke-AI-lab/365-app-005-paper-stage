import {
  AudioBufferSource,
  BufferTarget,
  CanvasSource,
  Mp4OutputFormat,
  Output,
  WebMOutputFormat,
  canEncodeAudio,
  canEncodeVideo,
} from 'mediabunny'
import { frameCount, length } from './model.js'
import { pad } from '../local-studio.js'
import { audioContext, freeVideo, mixdown } from './media.js'
import { $, btn, dl, panel } from '../dom.js'

export const filename = (s) =>
  s
    .trim()
    .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '-')
    .slice(0, 74) || '我的小電影'
const bitrate = 4_700_000,
  fps = 24
const check = (task) => {
  if (task.cancel) throw new DOMException('已取消匯出。', 'AbortError')
}
async function formats() {
  if (!window.AudioEncoder || !window.VideoEncoder) return []
  const supported = []
  for (const [video, audio] of [
    ['avc', 'aac'],
    ['vp9', 'opus'],
    ['vp8', 'opus'],
  ]) {
    try {
      if (
        (await canEncodeVideo(video, { width: 1280, height: 720, frameRate: fps, bitrate })) &&
        (await canEncodeAudio(audio, { sampleRate: 48000, numberOfChannels: 2, bitrate: 160000 }))
      )
        supported.push({ video, audio })
    } catch {}
  }
  return supported
}
async function encode(p, render, media, canvas, sound, codec, task, progress) {
  const mp4 = codec.video === 'avc',
    ext = mp4 ? 'mp4' : 'webm'
  const target = new BufferTarget()
  const output = new Output({
    format: mp4 ? new Mp4OutputFormat({ fastStart: 'in-memory' }) : new WebMOutputFormat(),
    target,
  })
  const video = new CanvasSource(canvas, { codec: codec.video, bitrate, keyFrameInterval: 2 })
  const audio = new AudioBufferSource({ codec: codec.audio, bitrate: 160000 })
  output.addVideoTrack(video, { frameRate: fps })
  output.addAudioTrack(audio)
  const duration = length(p),
    count = frameCount(duration, fps)
  try {
    await output.start()
    check(task)
    await audio.add(sound)
    audio.close()
    for (let i = 0; i < count; i++) {
      check(task)
      const t = i / fps
      await media.seek(p, t)
      render(canvas, p, t)
      await video.add(t, 1 / fps, { keyFrame: i % (2 * fps) === 0 })
      if (i % 4 === 0) {
        progress((i + 1) / count, ext)
        await new Promise((resolve) => setTimeout(resolve, 0))
      }
    }
    check(task)
    video.close()
    await output.finalize()
    if (!target.buffer?.byteLength) throw Error('影片檔案未完成。')
    return { ext, blob: new Blob([target.buffer], { type: 'video/' + ext }) }
  } catch (e) {
    if (output.state === 'started') await output.cancel().catch(() => {})
    throw e
  }
}
async function record(p, render, media, canvas, sound, task, progress) {
  const mimeType = [
    'video/mp4;codecs=avc1.42E01F,mp4a.40.2',
    'video/mp4',
    'video/webm;codecs=vp8,opus',
    'video/webm',
  ].find((type) => window.MediaRecorder?.isTypeSupported(type))
  if (!mimeType || !canvas.captureStream)
    throw Error('這個瀏覽器無法輸出影片。請儲存工作檔，再用新版 Chrome 或 Safari 匯出。')
  const ext = mimeType.startsWith('video/mp4') ? 'mp4' : 'webm'
  const ac = audioContext()
  await ac.resume()
  await media.seek(p, 0)
  render(canvas, p, 0)
  const stream = canvas.captureStream(fps),
    out = ac.createMediaStreamDestination(),
    src = ac.createBufferSource()
  stream.addTrack(out.stream.getAudioTracks()[0])
  src.buffer = sound
  src.connect(out)
  const chunks = []
  let recorder
  try {
    recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: bitrate, audioBitsPerSecond: 160000 })
    let failure = null
    const stop = new Promise((resolve) => {
      recorder.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data)
      }
      recorder.onstop = resolve
      recorder.onerror = () => {
        failure = Error('錄製中斷，請再試。')
        resolve()
      }
    })
    const total = length(p)
    recorder.start(800)
    const start = ac.currentTime
    src.start()
    while (ac.currentTime - start < total) {
      check(task)
      if (failure) throw failure
      if (document.hidden) throw Error('影片錄製中斷。請把本頁留在前景再試。')
      const t = ac.currentTime - start
      media.sync(p, t, true)
      render(canvas, p, t)
      progress(t / total, ext, true)
      await new Promise((resolve) => setTimeout(resolve, 24))
    }
    recorder.stop()
    await stop
    if (failure || !chunks.length) throw Error('未能完成影片，請再試。')
    return { ext, blob: new Blob(chunks, { type: 'video/' + ext }) }
  } finally {
    if (recorder?.state === 'recording') recorder.stop()
    stream.getTracks().forEach((t) => t.stop())
    try {
      src.stop()
    } catch {}
    media.stopVideos()
  }
}

export async function exportMovie(p, media, render, finished) {
  const task = { cancel: false }
  const canvas = pad(1280, 720)
  const d = panel(
    '匯出影片',
    '<div class="mvOutput"></div><p role="status">正在準備畫面和聲音…</p><progress max="1" value="0" aria-label="匯出進度"></progress><p class="wminor">請保持這個分頁開啟。分享前，請先確認你可以使用片中的圖像和聲音。</p>',
    'mvExport',
    btn('cancelMovie', '取消', 'X', 'ghost'),
    () => {
      task.cancel = true
    },
  )
  $('.mvOutput', d).append(canvas)
  $('[data-w=cancelMovie]', d).onclick = () => d.close()
  const status = $('[role=status]', d)
  const progress = (n, ext, live = false) => {
    $('progress', d).value = n
    status.textContent = (live ? '正在錄製 ' : '正在製作 ') + ext.toUpperCase() + '　' + Math.round(n * 100) + '%'
  }
  try {
    render(canvas, p, 0)
    audioContext()
    const sound = await mixdown(p, media)
    let result
    for (const codec of await formats()) {
      check(task)
      try {
        result = await encode(p, render, media, canvas, sound, codec, task, progress)
        break
      } catch (e) {
        if (e.name === 'AbortError') throw e
      }
    }
    check(task)
    if (!result) result = await record(p, render, media, canvas, sound, task, progress)
    check(task)
    const { blob, ext } = result
    const name = filename(p.name) + '.' + ext
    const url = URL.createObjectURL(blob)
    const v = document.createElement('video')
    v.controls = true
    v.playsInline = true
    v.src = url
    d.addEventListener(
      'close',
      () => {
        freeVideo(v)
        URL.revokeObjectURL(url)
      },
      { once: true },
    )
    canvas.replaceWith(v)
    $('progress', d).value = 1
    status.textContent = '影片已製作完成。' + ext.toUpperCase() + ' · 1280 × 720 · ' + (blob.size / 1e6).toFixed(1) + ' MB。請在下載項目核對檔案。'
    $('.wfoot', d).innerHTML = btn('closeMovie', '返回剪接室') + btn('saveMovie', '再下載', 'Download', 'fill')
    $('[data-w=closeMovie]', d).onclick = () => d.close()
    $('[data-w=saveMovie]', d).onclick = () => dl(name, blob)
    dl(name, blob)
  } catch (e) {
    if (!task.cancel) {
      status.textContent = e.message || '無法匯出影片。請儲存工作檔後再試。'
      $('progress', d).hidden = true
      $('.wfoot', d).innerHTML = btn('closeMovie', '返回剪接室')
      $('[data-w=closeMovie]', d).onclick = () => d.close()
    }
  } finally {
    finished()
  }
}
