import { spawn } from 'node:child_process'
import fs from 'node:fs'

/** Run ffprobe and resolve with its trimmed stdout ('' on any failure). */
function ffprobeText(args: string[]): Promise<string> {
  return new Promise((resolve) => {
    let out = ''
    const p = spawn('ffprobe', args)
    p.stdout?.on('data', (d) => (out += d))
    p.on('error', () => resolve(''))
    p.on('close', () => resolve(out.trim()))
  })
}

export type ProbeResult = {
  durationSec: number | null
  width: number | null
  height: number | null
  videoCodec: string | null
  audioCodec: string | null
  container: string | null
  /** The file's own tags (see embeddedTags). */
  tags: EmbeddedTags
}

/** What a file's own tags say of it — one of a library's metadata sources —
 *  and where in it its own cover picture is, if it carries one (a stream: an
 *  MP4's or MP3's attached picture, or a Matroska attachment). */
export type EmbeddedTags = {
  title?: string
  description?: string
  date?: string
  genre?: string
  /** Who the file credits: its artist, else its album's (as tagged). */
  artist?: string
  /** Whose album it's on, which can differ from who's credited — "Various
   *  Artists" on a soundtrack, the series on a game-music set. What music is
   *  filed under, as in Plex. */
  albumArtist?: string
  /** "1" (or "true") when it's tagged as one track of a compilation. */
  compilation?: string
  album?: string
  /** A song's place on its album, as tagged ("3/12", "1/2"). */
  track?: string
  disc?: string
  /** Lyrics written into the file — timed (LRC) or not. */
  lyrics?: string
  cover?: { stream: number; attachment?: true }
  /** Which rules read these (TAGS_VERSION). A song whose tags were read by
   *  older ones is probed again at the next scan. */
  version?: number
}

/** Bumped when tags are read for something new (2: the album artist and the
 *  compilation flag, kept apart from the artist), so songs read before are
 *  read again at their library's next scan. */
export const TAGS_VERSION = 2

type FfprobeStream = {
  index?: number
  codec_type?: string
  codec_name?: string
  width?: number
  height?: number
  disposition?: { attached_pic?: number }
  tags?: Record<string, string>
}

type FfprobeJson = {
  streams?: FfprobeStream[]
  format?: {
    duration?: string
    format_name?: string
    tags?: Record<string, string>
  }
}

// Where each detail lives among the names containers give their tags: MP4's
// iTunes atoms, Matroska's upper-case names, ffmpeg's own.
type TagField = Exclude<keyof EmbeddedTags, 'cover' | 'version'>
const TAG_KEYS: Record<TagField, string[]> = {
  title: ['title'],
  description: ['description', 'synopsis', 'summary', 'comment', 'ldes', 'desc'],
  date: ['date_released', 'date', 'year', 'originaldate'],
  genre: ['genre'],
  artist: ['artist', 'album_artist', 'albumartist', 'performer'],
  albumArtist: ['album_artist', 'albumartist', 'album artist'],
  compilation: ['compilation', 'itunescompilation'],
  album: ['album'],
  track: ['track', 'tracknumber'],
  disc: ['disc', 'discnumber'],
  lyrics: ['lyrics', 'unsyncedlyrics', 'unsynced lyrics', 'uslt'],
}

/** The details a file's tags carry, from ffprobe's format tags (any case) —
 *  and an Ogg's or Opus's, which sit on its audio stream — and its cover
 *  picture among its streams. */
export function embeddedTags(raw: Record<string, string> | undefined, streams: FfprobeStream[] = []): EmbeddedTags {
  const audioTags = streams.find((s) => s.codec_type === 'audio')?.tags ?? {}
  const lower = new Map(Object.entries({ ...audioTags, ...raw }).map(([k, v]) => [k.toLowerCase(), String(v).trim()]))
  const out: EmbeddedTags = {}
  for (const [field, keys] of Object.entries(TAG_KEYS) as [TagField, string[]][]) {
    const v = keys.map((k) => lower.get(k)).find((x) => !!x)
    if (v) out[field] = v
  }
  // An MP3's lyrics name their language: "lyrics-eng".
  if (!out.lyrics) {
    const key = [...lower.keys()].find((k) => /^lyrics[-_ ]/.test(k) && lower.get(k))
    if (key) out.lyrics = lower.get(key)
  }
  const pic = streams.find((s) => s.codec_type === 'video' && s.disposition?.attached_pic === 1)
  const attached = streams.find((s) => s.codec_type === 'attachment' && /^image\//i.test(s.tags?.mimetype ?? ''))
  if (pic?.index != null) out.cover = { stream: pic.index }
  else if (attached?.index != null) out.cover = { stream: attached.index, attachment: true }
  out.version = TAGS_VERSION
  return out
}

const imageSizes = new Map<string, Promise<{ w: number; h: number } | null>>()

/** An image's size in pixels (a logo's, for where it lands on a screen),
 *  read once per file as it stands; null if it can't be read. */
export function imageSize(file: string): Promise<{ w: number; h: number } | null> {
  let key: string
  try {
    key = `${file}|${fs.statSync(file).mtimeMs}`
  } catch {
    return Promise.resolve(null)
  }
  let size = imageSizes.get(key)
  if (!size) {
    size = ffprobeText(['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0:s=x', file]).then((out) => {
      const [w, h] = out.split('x').map(Number)
      return w > 0 && h > 0 ? { w, h } : null
    })
    imageSizes.set(key, size)
  }
  return size
}

/** A file's tags as a scan kept them (MediaItem.embedded); null when not read. */
export function storedTags(json: string | null | undefined): EmbeddedTags | null {
  if (!json) return null
  try {
    return JSON.parse(json) as EmbeddedTags
  } catch {
    return null
  }
}

/** Just a file's own tags, for a file probed before they were kept. */
export async function probeTags(filePath: string): Promise<EmbeddedTags> {
  const out = await ffprobeText(['-v', 'quiet', '-print_format', 'json', '-show_format', '-show_streams', filePath])
  try {
    const json = JSON.parse(out) as FfprobeJson
    return embeddedTags(json.format?.tags, json.streams)
  } catch {
    return {}
  }
}

/**
 * Run ffprobe on a file and return normalized media info, or null if the file
 * can't be probed (corrupt, unsupported, or ffprobe missing).
 */
export function ffprobe(filePath: string): Promise<ProbeResult | null> {
  return new Promise((resolve) => {
    const args = [
      '-v', 'quiet',
      '-print_format', 'json',
      '-show_format',
      '-show_streams',
      filePath,
    ]
    const proc = spawn('ffprobe', args)
    let stdout = ''

    proc.stdout.on('data', (chunk) => {
      stdout += chunk
    })
    proc.on('error', () => resolve(null))
    proc.on('close', (code) => {
      if (code !== 0 || !stdout) return resolve(null)
      try {
        const json = JSON.parse(stdout) as FfprobeJson
        // A cover picture is a "video" stream too; the picture is the one that isn't.
        const video = json.streams?.find((s) => s.codec_type === 'video' && s.disposition?.attached_pic !== 1)
        const audio = json.streams?.find((s) => s.codec_type === 'audio')
        const duration = json.format?.duration
          ? Number.parseFloat(json.format.duration)
          : null
        resolve({
          durationSec: duration != null && !Number.isNaN(duration) ? duration : null,
          width: video?.width ?? null,
          height: video?.height ?? null,
          videoCodec: video?.codec_name ?? null,
          audioCodec: audio?.codec_name ?? null,
          container: json.format?.format_name ?? null,
          tags: embeddedTags(json.format?.tags, json.streams),
        })
      } catch {
        resolve(null)
      }
    })
  })
}

// ---- Single-question probes used by the streaming pipeline ------------------
// Each is cached per file: the stream re-opens the same items over and over
// (once per program airing), and these answers never change for a given file.

// Sample aspect ratio. The scanner records coded dimensions, but anamorphic
// sources (720x480 DVD rips at SAR 8:9) *display* at a different shape — and
// the stream de-anamorphizes with scale=iw*sar:ih, so the picture on the canvas
// is the SAR-corrected one. Using coded dims to place the watermark puts it on
// the pillarbars.
const sarCache = new Map<string, Promise<number>>()
export function probeSar(filePath: string): Promise<number> {
  const hit = sarCache.get(filePath)
  if (hit) return hit
  const probe = ffprobeText([
    '-v', 'error',
    '-select_streams', 'v:0',
    '-show_entries', 'stream=sample_aspect_ratio',
    '-of', 'default=nw=1:nk=1',
    filePath,
  ]).then((out) => {
    // "8:9" -> 0.888…; "N/A", "0:1" and anything odd mean square pixels.
    const m = out.match(/^(\d+):(\d+)$/)
    const n = m ? Number(m[1]) : 0
    const d = m ? Number(m[2]) : 0
    return n > 0 && d > 0 ? n / d : 1
  })
  sarCache.set(filePath, probe)
  return probe
}

// How far short of the file's end its picture may stop and still count as
// reaching it: tracks rarely end on the same frame, and a player rides out a
// seam this small.
const PICTURE_SHORT_SEC = 0.15
const PICTURE_TAIL_SEC = 12
// The most of a file worth reading to find out.
const PICTURE_LOOK_SEC = 90

/**
 * Where a file's picture ends, in seconds, when the file goes on past it —
 * sound that outlasts the picture, usually by a second or two, sometimes by
 * most of a minute. Null when the picture reaches the end, or it can't be told.
 *
 * Measured from the file's last frames, as many files don't say how long each
 * track is: the seek lands on the picture's last keyframe, however far back.
 */
const pictureEndCache = new Map<string, Promise<number | null>>()
export function pictureEnd(filePath: string, durationSec: number | null): Promise<number | null> {
  let key: string
  try {
    key = `${filePath}|${fs.statSync(filePath).mtimeMs}`
  } catch {
    return Promise.resolve(null)
  }
  if (!durationSec || durationSec <= PICTURE_TAIL_SEC) return Promise.resolve(null)
  const hit = pictureEndCache.get(key)
  if (hit) return hit
  const probe = ffprobeText([
    '-v', 'error',
    '-select_streams', 'v:0',
    '-read_intervals', `${(durationSec - PICTURE_TAIL_SEC).toFixed(3)}%+${PICTURE_LOOK_SEC}`,
    '-show_entries', 'format=start_time,duration:packet=pts_time,duration_time',
    '-of', 'json',
    filePath,
  ]).then((out) => {
    try {
      const json = JSON.parse(out) as { packets?: { pts_time?: string; duration_time?: string }[]; format?: { start_time?: string; duration?: string } }
      const fileSec = Number(json.format?.duration)
      // Not the file the scan saw: the look at its end was a look somewhere else.
      if (!(Math.abs(fileSec - durationSec) < 1)) return null
      let first = Infinity
      let end = 0
      for (const p of json.packets ?? []) {
        const at = Number(p.pts_time)
        if (at < first) first = at
        if (at + (Number(p.duration_time) || 0) > end) end = at + (Number(p.duration_time) || 0)
      }
      // A file with hardly a keyframe, or no index to seek by: the look began
      // far back and ran out before the file did, so it never saw the end.
      if (end - first > PICTURE_LOOK_SEC - 5) return null
      end -= Number(json.format?.start_time) || 0
      // Half the file or more with no picture isn't a long tail: it's a cover
      // image, or a file too broken to say. Air it as it is.
      return end > fileSec / 2 && end < fileSec - PICTURE_SHORT_SEC ? end : null
    } catch {
      return null
    }
  })
  pictureEndCache.set(key, probe)
  return probe
}

/** Whether a source has at least one subtitle stream (for subtitle burn-in). */
const subsCache = new Map<string, Promise<boolean>>()
export function hasSubtitleStream(filePath: string): Promise<boolean> {
  const hit = subsCache.get(filePath)
  if (hit) return hit
  const probe = ffprobeText([
    '-v', 'error',
    '-select_streams', 's',
    '-show_entries', 'stream=index',
    '-of', 'default=nw=1:nk=1',
    filePath,
  ]).then((out) => out.length > 0)
  subsCache.set(filePath, probe)
  return probe
}

// ---- Audio track selection --------------------------------------------------

// ISO 639 is two standards deep: files tag audio "eng" or "en", "jpn" or "ja",
// and the two forms share no prefix, so matching needs the pairs spelled out.
// Only the languages offered in the UI need an entry; anything else falls
// through to an exact match on whatever the file says.
const LANG_ALIASES: Record<string, string> = {
  en: 'eng', eng: 'eng', english: 'eng',
  ja: 'jpn', jpn: 'jpn', japanese: 'jpn',
  es: 'spa', spa: 'spa', spanish: 'spa',
  fr: 'fre', fre: 'fre', fra: 'fre', french: 'fre',
  de: 'ger', ger: 'ger', deu: 'ger', german: 'ger',
  it: 'ita', ita: 'ita', italian: 'ita',
  pt: 'por', por: 'por', portuguese: 'por',
  ko: 'kor', kor: 'kor', korean: 'kor',
  zh: 'chi', chi: 'chi', zho: 'chi', chinese: 'chi',
  ru: 'rus', rus: 'rus', russian: 'rus',
}

/** Normalize a language tag: "en-US" -> "eng", "Japanese" -> "jpn". */
export function normalizeLang(tag: string | null | undefined): string {
  const base = String(tag ?? '').trim().toLowerCase().split(/[-_]/)[0]
  if (!base) return ''
  return LANG_ALIASES[base] ?? base
}

/**
 * Which audio track to air, as an index into the file's audio streams.
 *
 * Falls back to the first track whenever the preference can't be honoured — no
 * preference, no tags on the file, or no track in that language. Silence would
 * be the alternative, and a wrong-language track beats no sound at all.
 */
export function pickAudioTrack(langs: string[], preferred: string | null | undefined): number {
  const want = normalizeLang(preferred)
  if (!want || langs.length === 0) return 0
  const idx = langs.findIndex((l) => normalizeLang(l) === want)
  return idx >= 0 ? idx : 0
}

/**
 * The language tag of each audio stream, in the file's own order — '' where a
 * stream carries no tag, so the array index is always the ffmpeg `a:N` index.
 */
const audioLangCache = new Map<string, Promise<string[]>>()
export function probeAudioLangs(filePath: string): Promise<string[]> {
  const hit = audioLangCache.get(filePath)
  if (hit) return hit
  const probe = ffprobeText([
    '-v', 'error',
    '-select_streams', 'a',
    '-show_entries', 'stream=index:stream_tags=language',
    '-of', 'json',
    filePath,
  ]).then((out) => {
    if (!out) return []
    try {
      const json = JSON.parse(out) as { streams?: { tags?: { language?: string } }[] }
      return (json.streams ?? []).map((s) => s.tags?.language ?? '')
    } catch {
      return []
    }
  })
  audioLangCache.set(filePath, probe)
  return probe
}
