// A picture follows the recording ID everywhere (also after a search, a drag
// or a project reload). Each sheet holds 25 different paper illustrations.
import { pad, photoOf } from '../local-studio.js'
import bounds from '../../art/movie/pictures/bounds.json'
import fx1a from '../../art/movie/pictures/fx1a.jpg'
import fx1b from '../../art/movie/pictures/fx1b.jpg'
import fx2a from '../../art/movie/pictures/fx2a.jpg'
import fx2b from '../../art/movie/pictures/fx2b.jpg'
import musicA from '../../art/movie/pictures/musicA.jpg'
import musicB from '../../art/movie/pictures/musicB.jpg'

const sheets = { fx1a, fx1b, fx2a, fx2b, musicA, musicB }
const pictures = new Map()
export async function readySounds() {
  await Promise.all(
    Object.entries(sheets).map(async ([key, url]) => {
      const plate = await photoOf(url)
      const tile = pad(144, 144)
      const g = tile.getContext('2d')
      g.imageSmoothingQuality = 'high'
      for (const [id, [x, y, w, h]] of Object.entries(bounds[key])) {
        const scale = 124 / Math.max(w, h)
        g.fillStyle = '#fff'
        g.fillRect(0, 0, 144, 144)
        g.drawImage(plate, x, y, w, h, 72 - (w * scale) / 2, 72 - (h * scale) / 2, w * scale, h * scale)
        pictures.set(id, tile.toDataURL('image/jpeg', 0.9))
      }
    }),
  )
}

export function soundPicture(id) {
  const uri = pictures.get(id)
  if (!uri) return ''
  return '<img class="mvSoundArt" draggable="false" alt="" data-sound="' + id + '" src="' + uri + '">'
}
