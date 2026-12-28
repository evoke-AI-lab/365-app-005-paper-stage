// Filenames are stable project IDs. Never use a path supplied in a pupil file.
import tracks from '../../art/movie/library.json'

export const library = tracks.map(track => ({
  ...track,
  src: process.env.NEXT_PUBLIC_BASE_PATH + '/work/sounds/' + track.id + '.mp3',
}))
