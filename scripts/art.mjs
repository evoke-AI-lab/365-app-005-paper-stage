// Keep the original sheets and their exact pixel coordinates in the project.
// The stage and film load their own sheets instead of embedding both in one JS file.
import { basename, extname } from 'node:path'
import { mkdirSync, writeFileSync, readFileSync, existsSync, copyFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import sharp from 'sharp'

const settings = { quality: 61, effort: 4, chromaSubsampling: '4:2:0' }
const cache = 'node_modules/.cache/paper-stage'
export function art(base) {
  return {
    name: 'stage-art',
    setup(build) {
      const sheets = new Set()
      mkdirSync('public/work/art', { recursive: true })
      mkdirSync(cache, { recursive: true })
      build.onLoad({ filter: /\/art\/.*\.(webp|jpg)$/ }, async ({ path }) => {
        const name = basename(path, extname(path))
        if (sheets.has(name)) throw Error('Two sheets share a name: ' + name)
        sheets.add(name)
        const source = readFileSync(path)
        const key = createHash('sha256').update(source).update(JSON.stringify(settings)).update(sharp.versions.vips).digest('hex')
        const file = cache + '/' + key + '.avif'
        if (!existsSync(file)) writeFileSync(file, await sharp(source).avif(settings).toBuffer())
        const address = '/work/art/' + name + '.avif'
        copyFileSync(file, 'public' + address)
        return { loader: 'js', contents: 'export default ' + JSON.stringify(base + address) }
      })
    },
  }
}
