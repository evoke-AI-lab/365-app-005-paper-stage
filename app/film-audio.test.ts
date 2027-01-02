import { expect, it } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import tracks from '../lesson/week-one/art/movie/library.json'
import sheets from '../lesson/week-one/art/movie/pictures/bounds.json'

const ids = tracks.map(t => t.id).sort()
it('pairs all 50 scores and 100 effects with an illustration and a playable asset', () => {
  expect(tracks.filter(t => t.kind === 'music')).toHaveLength(50)
  expect(tracks.filter(t => t.kind === 'fx')).toHaveLength(100)
  expect(new Set(ids).size).toBe(150)
  expect(Object.values(sheets).flatMap(sheet => Object.keys(sheet)).sort()).toEqual(ids)
  for (const t of tracks) {
    expect(t.id).toMatch(/^[MF]\d\d[ab]$/)
    expect(t.duration).toBeGreaterThan(0)
    expect(t.peaks.length).toBeGreaterThan(0)
  }
})
it('loads recordings on demand with the original bytes and stable project IDs', () => {
  const files = 'public/work/sounds'
  expect(readdirSync(files).filter(n=>n.endsWith('.mp3')).sort()).toEqual(ids.map(id=>id+'.mp3'))
  for (const id of ids) {
    const file = id+'.mp3'
    expect(readFileSync(join(files,file)).equals(readFileSync(join('lesson/week-one/art/movie',file)))).toBe(true)
  }
  const source = readFileSync('public/work/main.js','utf8')
  expect(source).toContain('/work/sounds/')
  expect(source.length).toBeLessThan(14_000_000)
})
it('keeps the stage and all 150 sound pictures within the host image budget', async () => {
  const { statSync } = await import('node:fs')
  const dir = 'public/work/art'
  const sizes = readdirSync(dir).filter(f=>f.endsWith('.avif')).map(f=>statSync(join(dir,f)).size)
  expect(sizes).toHaveLength(14)
  expect(Math.max(...sizes)).toBeLessThan(1_000_000)
  expect(sizes.reduce((a,b)=>a+b,0)).toBeLessThan(4_990_000)
})

it.each([['F02a', 2.008], ['F02b', 2.01]] as const)(
  'keeps two distinct tram strikes and the saved clip length for %s',
  (id, duration) => {
    const clip = tracks.find(t => t.id === id)!
    expect(clip.duration).toBe(duration)
    const windowPeak = (start: number, end: number) =>
      Math.max(...clip.peaks.slice(Math.floor(start / duration * clip.peaks.length),
        Math.ceil(end / duration * clip.peaks.length)))
    const first = windowPeak(0, 0.075)
    const valley = windowPeak(0.21, 0.25)
    const second = windowPeak(0.255, 0.38)
    expect(first).toBeGreaterThan(65)
    expect(second).toBeGreaterThan(60)
    expect(valley).toBeLessThan(Math.min(first, second) * 0.65)
    expect(windowPeak(1.3, 1.9)).toBeLessThan(10)
  },
)
