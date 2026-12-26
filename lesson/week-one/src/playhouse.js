// Original cut-paper elements, projected from the audience side of a tabletop stage.
import { paperAssets, W, H } from '../../first-five/src/stage.js'
import { frameAt } from '../../first-five/src/timeline.js'
import { planeFor } from './dolly.js'
import { cameraAt } from './composition.js'
const { backdrops, drawActor } = paperAssets()
const TAU = Math.PI * 2
function layer(g, cam, z, work) {
  const p = planeFor(cam, z)
  g.save()
  g.transform(p.scale, 0, 0, p.scale, p.tx, p.ty)
  work()
  g.restore()
}
function body(g, path, fill, stroke = '', width = 1) {
  const p = new Path2D(path)
  g.fillStyle = fill
  g.fill(p)
  if (stroke) {
    g.strokeStyle = stroke
    g.lineWidth = width
    g.stroke(p)
  }
}
function curve(g, path, stroke, width) {
  g.strokeStyle = stroke
  g.lineWidth = width
  g.stroke(new Path2D(path))
}
function oval(g, x, y, rx, ry, col, r = 0) {
  g.fillStyle = col
  g.beginPath()
  g.ellipse(x, y, rx, ry, r, 0, TAU)
  g.fill()
}
function bloom(g, x, y, r, tint, alpha = 1, mode = 'screen') {
  g.save()
  g.globalCompositeOperation = mode
  g.globalAlpha *= alpha
  const a = g.createRadialGradient(x, y, 0, x, y, r)
  a.addColorStop(0, tint + 'ff')
  a.addColorStop(0.28, tint + '79')
  a.addColorStop(1, tint + '00')
  g.fillStyle = a
  g.fillRect(x - r, y - r, 2 * r, 2 * r)
  g.restore()
}
function lantern(g, x, y, r, t, phase) {
  // Radius and pendulum lengths are in the same 2-D plane. The two tassels lag the lamp.
  const len = y + 45,
    pace = Math.sqrt(930 / len)
  const angle = 0.042 * Math.sin(t * pace + phase) + 0.009 * Math.sin(t * 6.4 + phase)
  g.save()
  g.translate(x, -45)
  g.rotate(angle)
  g.translate(0, len)
  g.scale(r / 54, r / 54)
  g.lineCap = 'round'
  curve(g, 'M0-390V-42', '#502321', 4)
  curve(g, 'M0-390V-42', '#efb055', 1.5)
  bloom(g, 0, 0, 140, '#ffa12a', 0.5 + 0.06 * Math.cos(t * 3))
  g.save()
  g.shadowColor = '#29040a55'
  g.shadowBlur = 9
  g.shadowOffsetY = 4
  const lamp = g.createRadialGradient(-4, 6, 4, 0, 0, 57)
  lamp.addColorStop(0, '#ffdb75')
  lamp.addColorStop(0.4, '#ff8e2c')
  lamp.addColorStop(0.74, '#d63227')
  lamp.addColorStop(1, '#751021')
  oval(g, 0, 0, 54, 44, lamp)
  g.restore()
  for (let i = -3; i <= 3; i++) {
    g.beginPath()
    g.moveTo(i * 5, -42)
    g.bezierCurveTo(i * 21, -32, i * 21, 32, i * 5, 42)
    g.strokeStyle = '#ffdc6c88'
    g.lineWidth = 1.65
    g.stroke()
  }
  for (let j = -4; j <= 4; j++) {
    g.strokeStyle = '#66132645'
    g.lineWidth = 1.3
    g.beginPath()
    const k = 53 * Math.sqrt(1 - ((j * 8.6) / 44) ** 2)
    g.moveTo(-k, j * 8.6)
    g.quadraticCurveTo(0, j * 8.6 + 7, k, j * 8.6)
    g.stroke()
  }
  for (const s of [-1, 1]) {
    g.save()
    g.scale(1, s)
    body(g, 'M-19 39 Q0 45 19 39 L19 47 Q0 53 -19 47Z', '#8e1e18', '#fec356', 2.4)
    curve(g, 'M-13 45H14', '#da9531', 2)
    g.restore()
  }
  g.translate(0, 46)
  g.rotate(0.09 * Math.sin(t * pace + phase - 0.57) - angle)
  curve(g, 'M0 0V21', '#d78823', 3)
  oval(g, 0, 11, 5, 5, '#fda439')
  body(g, 'M-4 18 L-7 44 L-4 41 L-1 48 L3 42 L6 46 L4 18Z', '#cd3825', '#86131f', 1)
  curve(g, 'M0 21V44', '#fe9353', 2)
  g.restore()
}
function night(g, t) {
  for (let j = 0; j < 2; j++) {
    const x = j ? 1023 : 257,
      y = j ? 251 : 275
    bloom(g, x, y, 91, '#ffa223', 0.65 + 0.14 * Math.sin(t * 3 + j))
    bloom(g, x, y, 25, '#fff199', 0.56)
  }
  for (let i = 0; i < 33; i++) {
    const x = 228 + ((i * 173) % 827),
      y = 11 + ((i * 97) % 222)
    const size = Math.max(0, Math.sin(t * 1.7 + i * 3.7))
    if (size < 0.08) continue
    oval(g, x, y, size * 1.8, size * 2.2, '#fffdce')
    bloom(g, x, y, size * 8, '#ffbc57', 0.62)
  }
  // Glow on the wet tram track follows the scene lighting, independently of the puppet.
  for (let i = 0; i < 99; i++) {
    const p = ((i * 43.2) % 100) / 100
    const x = (i * 227 + 40) % 1272,
      y = 631 + 83 * p
    g.globalAlpha = 0.07 + 0.15 * (0.5 + 0.5 * Math.sin(i * 0.38 + t * 2.2))
    oval(g, x, y, 10 + 19 * p, 0.6 + p, '#ffdc76')
  }
  g.globalAlpha = 1
}
function boat(g, t) {
  const x = 1070 - t * 42,
    y = 464 + 1.8 * Math.sin(t * 3.1)
  g.save()
  g.translate(x, y)
  g.rotate(0.013 * Math.cos(t * 3))
  g.scale(0.97, 0.97)
  oval(g, 0, 6, 95, 5, '#113b5364')
  body(g, 'M-92 -9 Q-12 4 85 -16 L59 2 Q28 9 -70 5Z', '#5a3220', '#371e13', 2)
  body(g, 'M-67 -11 L-61 -24 L-20 -24 L-14 -12Z', '#20323c', '#f7bb72', 1.4)
  curve(g, 'M-74 -27H-17M-85 -9Q0 3 82 -15', '#f3b461', 2.7)
  for (const [dx, s] of [
    [-35, 0.72],
    [23, 1],
    [66, 0.48],
  ]) {
    g.save()
    g.translate(dx, -11)
    g.scale(s, s)
    curve(g, 'M-4 0L3 -129', '#61382b', 3)
    const color = g.createLinearGradient(-40, -100, 23, -15)
    color.addColorStop(0, '#ffd987')
    color.addColorStop(0.12, '#f25d30')
    color.addColorStop(0.7, '#af271f')
    color.addColorStop(1, '#6f141c')
    body(g, 'M-41 -10 Q-55 -63 -24 -103 L8 -121 L16 -80 L24 -19 Z', color, '#712018', 2)
    for (let j = 0; j < 5; j++)
      curve(
        g,
        'M' + (-43 + Math.max(0, j - 2) * 4) + ' ' + (-22 - j * 18) + 'L' + (22 - j * 3) + ' ' + (-27 - j * 20),
        '#ffe39aa6',
        2,
      )
    g.restore()
  }
  for (let i = 0; i < 13; i++) {
    const dx = 7 * Math.cos(t * 2 + i * 3.5)
    oval(g, dx - 10, 8 + 3 * i, 70 - i * 3.4, 1.4, i % 2 ? '#ffc48588' : '#99432a47')
  }
  g.restore()
  for (const [x0, y0, s] of [
    [114, 86, 1],
    [49, 124, 0.66],
    [174, 121, 0.7],
  ]) {
    const k = Math.sin(t * 4.8 + x0),
      cx = x0 + t * 65
    g.save()
    g.translate(cx, y0 + 6 * Math.sin(t * 1.8 + x0))
    g.scale(s, s)
    curve(g, 'M-24 ' + (4 * k - 8) + ' Q-11 -10 0 1 Q10 -12 24 ' + (8 * k - 12), '#13425b77', 5)
    curve(g, 'M-24 ' + (4 * k - 9) + ' Q-11 -11 0 0 Q10 -13 24 ' + (8 * k - 13), '#fffce2', 4)
    g.restore()
  }
}
function leaves(g, t, side) {
  g.save()
  if (side) {
    g.translate(W, 0)
    g.scale(-1, 1)
  }
  g.translate(-6, 8)
  g.rotate(0.018 * Math.sin(t * 2.3 + 0.9 * side))
  curve(g, 'M-10 150 Q22 47 211 -4', '#503e22', 7)
  for (let i = 0; i < 16; i++) {
    const a = 9 + i * 11.2,
      b = (1 - i / 15) ** 2 * 114 + 5
    g.save()
    g.translate(a, b)
    g.rotate((i % 2 ? 1.26 : -1.45) + Math.sin(i * 4.6) * 0.6 + 0.09 * Math.sin(t * 2 + i))
    const s = 0.53 + 0.4 * Math.cos(i)
    g.scale(s, s)
    body(g, 'M0 0 Q23 -28 82 -4 Q48 24 0 0Z', i % 3 === 1 ? '#49783f' : '#336045', '#bae281', 1.2)
    curve(g, 'M4 0 Q38 -2 68 -3', '#ffe695a8', 2.6)
    g.restore()
  }
  g.restore()
}
function vignette(g, night) {
  const v = g.createRadialGradient(640, 327, 224, 640, 350, 749)
  v.addColorStop(0, '#0b0b1900')
  v.addColorStop(0.72, night ? '#09092023' : '#040f240e')
  v.addColorStop(1, night ? '#0608139e' : '#2515164e')
  g.fillStyle = v
  g.fillRect(0, 0, W, H)
}
function subtitles(g, line) {
  if (!line?.trim()) return
  const txt = line.trim().replace(/\s/g, ' ')
  g.save()
  g.font = '700 36px -apple-system, "PingFang HK", sans-serif'
  g.textBaseline = 'middle'
  g.textAlign = 'center'
  const width = Math.min(1150, g.measureText(txt).width) + 68
  g.shadowBlur = 14
  g.shadowOffsetY = 3
  g.shadowColor = '#00112169'
  g.fillStyle = '#121622e6'
  g.beginPath()
  g.roundRect((W - width) / 2, 617, width, 74, 17)
  g.fill()
  g.shadowColor = 'transparent'
  g.fillStyle = '#fffdf6'
  g.fillText(txt, 640, 655, 1150)
  g.restore()
}
function trace(g, shot, i, t) {
  const tr = shot.tracks[i],
    p = frameAt(tr, t)
  g.save()
  for (const offset of [-0.56, 0.56]) {
    const tt = t + offset
    if (tt <= 0 || tt >= shot.duration) continue
    g.globalAlpha = 0.37
    drawActor(g, tr.actor, frameAt(tr, tt), false, 1)
  }
  g.globalAlpha = 1
  g.lineJoin = g.lineCap = 'round'
  g.beginPath()
  for (const [j, f] of tr.frames.entries()) g[j ? 'lineTo' : 'moveTo'](f.x, f.y)
  g.lineWidth = 7
  g.strokeStyle = '#131528b8'
  g.stroke()
  g.lineWidth = 4
  g.setLineDash([7, 10])
  g.strokeStyle = '#ffce74'
  g.stroke()
  for (let x = 0; x <= shot.duration + 0.01; x += 0.5) {
    const q = frameAt(tr, x)
    oval(g, q.x, q.y, 9, 9, '#121a31')
    oval(g, q.x, q.y, 6, 6, Math.abs(x - t) > 0.65 ? '#e9f6fe' : '#ffc14e')
  }
  g.restore()
}
export function stageFrame(
  canvas,
  s,
  poses,
  active = -1,
  grip = 1,
  caption = true,
  t = 0,
  guide = false,
  lens = s.lens,
) {
  if (!backdrops.has(s.bg)) return
  const g = canvas.getContext('2d'),
    camera = active >= 0 ? [640, 360, 1] : cameraAt(s, t, lens)
  const tram = s.bg === 'tram'
  g.save()
  g.scale(canvas.width / W, canvas.height / H)
  g.imageSmoothingEnabled = true
  g.fillStyle = '#122736'
  g.fillRect(0, 0, W, H)
  layer(g, camera, -1300, () => {
    g.drawImage(backdrops.get(s.bg), 0, 0, W, H)
    if (tram) night(g, t)
    if (s.bg === 'market') bloom(g, 864, 140, 294, '#ffbc6a', 0.42)
  })
  if (s.bg === 'sea') layer(g, camera, -925, () => boat(g, t))
  if (s.bg === 'market')
    layer(g, camera, -184, () => {
      leaves(g, t, 0)
      leaves(g, t, 1)
    })
  layer(g, camera, 0, () => {
    for (const p of poses) {
      const w = p.z * 225
      const mask = g.createRadialGradient(0, 0, 0, 0, 0, w)
      mask.addColorStop(0, '#160d1a4e')
      mask.addColorStop(1, '#30170c00')
      g.save()
      g.translate(p.x, 621 + p.y * 0.047)
      g.scale(1, 0.12)
      g.fillStyle = mask
      g.fillRect(-w, -w, 2 * w, 2 * w)
      g.restore()
    }
    if (guide && active >= 0) trace(g, s, active, t)
    s.tracks.forEach((track, i) => drawActor(g, track.actor, poses[i], active === i, grip))
  })
  if (tram) {
    layer(g, camera, 121, () => {
      lantern(g, 157, 64, 31, t, 1.3)
      lantern(g, 1124, 57, 33, t, 0.6)
    })
    layer(g, camera, 285, () => {
      lantern(g, 53, 105, 55, t, 0.15)
      lantern(g, 1223, 121, 51, t, 2)
    })
  }
  vignette(g, tram)
  if (caption) subtitles(g, s.line)
  g.restore()
}
