// Build the ffmpeg command for ONE on-air item — program, music video, or
// filler — with the full channel look (scale/pad/deinterlace, subtitle burn,
// corner watermark, "up next" / "now playing" cards, GPU decode). This is the
// per-item construction the segmenter (segmenter.ts) drives once per playout
// item; it can terminate as either an MPEG-TS pipe or on-disk HLS segments via
// the `output` argument.
//
// It builds args only — it never spawns ffmpeg or touches the response. The
// caller owns the process and deletes the returned captionFiles (the cards'
// rendered images) once the encode is done.

import fs from 'node:fs'
import path from 'node:path'
import type { Filler, Prisma } from '@prisma/client'
import { prisma } from '../db.js'
import { dataDir } from '../paths.js'
import { cachedRemoteImage } from '../metadata/artworkFiles.js'
import { programLabel } from '../labels.js'
import { creditOf } from '../contract/index.js'
import { log } from '../logs.js'
import { hasSubtitleStream, imageSize, pictureEnd, pickAudioTrack, probeAudioLangs, probeSar } from '../ffprobe.js'
import { effectiveAudioLanguage, globalAudioLanguage } from '../audio.js'
import { nvdecIfReady } from './capabilities.js'
import type { StreamProfile } from './profile.js'
import { CARD_SCALE, DEFAULT_COMINGUP, parseComingUp, type ComingUpConfig, type WatermarkConfig } from './overlays.js'
import { cardAnchor, cardEntry, cardRect, clearOfLogo, comingUpWindows, ffmpegArgs, placeCard, watermarkBox, type CardOverlay, type FfmpegOutput, type Segment } from './filters.js'
import { placedOnScreen, renderCard, renderLogoCap, type CardContent, type ChannelLogo } from './card.js'
import { neighbourOf, nowPlayingContent, upNextContent } from './cardContent.js'
import { activeBlockAt, activeLogo, localLogo } from './logo.js'
import { FILLER_H, FILLER_W, ensureAnimatedFiller, ensureStationIdent, fillerTurn, poolFor, resolveFillerClip } from './filler.js'
import { reelClips, reelPlan, reelSeed, type ReelClipRow } from './reel.js'
import { PROMO_SEC, breakHasPromo, pickPromo, promoClip, warmPromos, type PromoPick } from './promos.js'
import { songScreen, type Around, type Box, type ScreenLayout, type SongFacts } from './songScreen.js'
import { songLyrics } from '../lyrics.js'
import { guideScreen, halfHourOf } from './guideScreen.js'

// The channel shape the builder needs — timeBlocks with their collection and
// the idents that play only during them, the channel's "everywhere else"
// idents, plus the logo/coming-up/logo-on-breaks columns.
export type ChannelForBuild = Prisma.ChannelGetPayload<{
  include: {
    timeBlocks: { include: { collection: true; fillerAssignments: { include: { filler: true } } } }
    fillerAssignments: { include: { filler: true } }
  }
}>

export type PlayoutItemForBuild = Prisma.PlayoutItemGetPayload<{ include: { mediaItem: true } }>

/** The result of building one item: a ready-to-spawn encode, or an instruction
 *  to fill `durSec` with black (missing / exhausted media). The caller renders
 *  the black as an on-disk HLS segment. */
export type BuiltItem =
  | {
      kind: 'encode'
      args: string[]
      label: string
      /** The info cards' rendered images — delete once the encode is done. */
      captionFiles: string[]
      hwDecode: boolean
      mediaWidth: number
      mediaHeight: number
      /** Human-readable watermark state, for the "now airing" log line. */
      wmDesc: string
      /** How long this encode is meant to run: the slot's remainder, or less
       *  for one clip of a break reel (the next encode carries on the break). */
      durSec: number
      /** What this encode names as up next (its card, or a song screen's
       *  corner), as upNextKey has it — null for nothing to name — and when
       *  the last of that is off screen, in seconds into the encode. Absent
       *  when it never names what's next. */
      upNext?: { key: string | null; untilSec: number }
    }
  | { kind: 'black'; durSec: number; why: string; label: string }

export type BuildItemParams = {
  channelNumber: number
  channel: ChannelForBuild
  profile: StreamProfile
  enc: string
  defaultWm: WatermarkConfig
  logoPath: Map<number, string>
  logoWm: Map<number, WatermarkConfig>
  item: PlayoutItemForBuild
  next: PlayoutItemForBuild | undefined
  /** The next real program, looking past any filler in between — what the
   *  up-next card names (past the rest of a broadcast episode, which this
   *  resolves itself). */
  nextProgram: PlayoutItemForBuild | undefined
  prevKind: string | undefined
  /** Seek into the media (seconds); 0 for a from-the-top item. */
  offset: number
  /** Cap the output to the item's remaining slot (seconds). */
  segDur: number
  output: FfmpegOutput
  /** Real-time meter for the input, e.g. ['-readrate','1.0', ...burst]. */
  readrate: string[]
  tag?: string
}

/**
 * Build the ffmpeg args for `item`, resuming at `offset` and capped to `segDur`.
 * Handles the full per-item look — filler pools, watermark fades across filler
 * edges, and the up-next and now-playing cards — returning args for the
 * segmenter to spawn rather than streaming them itself.
 */
/**
 * Where the logo sits on a frame of the profile's size, as the watermark draws
 * it there — its width a share of the frame's, its height from the image's own
 * shape — when it's in a bottom corner, where a song screen's corners are; null
 * anywhere else, or with no logo.
 */
async function logoBox(logo: string | undefined, wm: WatermarkConfig, frame: { w: number; h: number }): Promise<Box | null> {
  if (!logo || wm.mode === 'none' || !wm.position.startsWith('bottom')) return null
  const size = await imageSize(logo)
  if (!size) return null
  const b = watermarkBox(wm, { x0: 0, y0: 0, mw: frame.w, mh: frame.h }, frame)
  const h = Math.round((b.LW * size.h) / size.w)
  return { x: wm.position === 'bottom-left' ? b.left : b.right - b.LW, y: b.bottom - h, w: b.LW, h }
}

/** Where a song sits on its album: its track of how many (on its disc, for a
 *  set of more than one), and that disc. */
async function albumPlace(mi: { libraryId: number; artist: string | null; album: string | null; track: number | null; disc: number | null }): Promise<Pick<SongFacts, 'track' | 'tracks' | 'disc'>> {
  if (!mi.album || !mi.track) return { track: mi.track }
  const songs = await prisma.mediaItem.findMany({ where: { libraryId: mi.libraryId, type: 'song', missing: false, extra: null, artist: mi.artist, album: mi.album }, select: { disc: true } })
  const discs = new Set(songs.map((s) => s.disc ?? 1))
  const set = discs.size > 1
  return { track: mi.track, tracks: set ? songs.filter((s) => (s.disc ?? 1) === (mi.disc ?? 1)).length : songs.length, disc: set ? mi.disc ?? 1 : null }
}

/**
 * An item's whole span on the schedule, and the program its up-next card
 * names. A broadcast episode airs as several playout rows, but it's one
 * program: the span is the whole episode, and what's next is what follows it
 * rather than its own next segment.
 */
async function programAndNext(
  item: PlayoutItemForBuild,
  nextProgram: PlayoutItemForBuild | undefined,
): Promise<{ start: number; stop: number; upNext: PlayoutItemForBuild | undefined }> {
  let start = item.startTime.getTime()
  let stop = item.stopTime.getTime()
  let upNext = nextProgram
  if (item.groupKey) {
    const span = await prisma.playoutItem.aggregate({
      where: { channelId: item.channelId, groupKey: item.groupKey },
      _min: { startTime: true },
      _max: { stopTime: true },
    })
    start = span._min.startTime?.getTime() ?? start
    stop = span._max.stopTime?.getTime() ?? stop
    if (!upNext || upNext.groupKey === item.groupKey) {
      upNext =
        (await prisma.playoutItem.findFirst({
          where: { channelId: item.channelId, kind: 'program', mediaItemId: { not: null }, startTime: { gte: new Date(stop) } },
          orderBy: { startTime: 'asc' },
          include: { mediaItem: true },
        })) ?? undefined
    }
  }
  return { start, stop, upNext }
}

/**
 * What an up-next card says about `row`, as a key that changes when the card
 * would: when the program starts and which files it is (every segment of a
 * broadcast episode). Null for nothing to name.
 */
async function upNextKey(row: PlayoutItemForBuild | undefined): Promise<string | null> {
  if (!row?.mediaItemId) return null
  const ids = row.groupKey
    ? (
        await prisma.playoutItem.findMany({
          where: { channelId: row.channelId, groupKey: row.groupKey },
          orderBy: { startTime: 'asc' },
          select: { mediaItemId: true },
        })
      ).map((r) => r.mediaItemId)
    : [row.mediaItemId]
  return `${row.startTime.getTime()}:${ids.join(',')}`
}

/**
 * What `item` names as up next, as its build reported it (BuiltItem.upNext):
 * a song names the next program; anything else, the one past the rest of its
 * broadcast episode.
 */
export async function upNextKeyFor(item: PlayoutItemForBuild, nextProgram: PlayoutItemForBuild | undefined): Promise<string | null> {
  return upNextKey(item.mediaItem?.type === 'song' ? nextProgram : (await programAndNext(item, nextProgram)).upNext)
}

export async function buildItemArgs(params: BuildItemParams): Promise<BuiltItem> {
  const { channelNumber, channel, profile, enc, defaultWm, logoPath, logoWm, item, next, nextProgram, prevKind, offset, segDur, output, readrate, tag } = params

  const active = activeLogo(channel, channel.timeBlocks, logoPath, item.startTime)
  const logo = await localLogo(active.raw)
  // Per-logo watermark settings, else the global default.
  const wm = active.id != null ? logoWm.get(active.id) ?? defaultWm : defaultWm
  const midItem = offset > 1

  // The logo is hidden across a break unless the channel keeps it on, so ramp
  // it down into that boundary and back up out of it rather than popping.
  const thisIsFiller = item.kind === 'filler'
  const hiddenOnFiller = !channel.logoOnBreaks && wm.mode !== 'none'
  const edgeFade = hiddenOnFiller && !thisIsFiller ? Math.max(0, wm.fadeSeconds) : 0
  const fadeOutSec = edgeFade > 0 && next?.kind === 'filler' ? edgeFade : 0
  // Don't fade in when tuning in mid-program — there was no filler on screen.
  const fadeInSec = edgeFade > 0 && prevKind === 'filler' && !midItem ? edgeFade : 0
  const mi = item.mediaItem
  // Where in the file this row's frames come from: a later act of a program
  // split at its act breaks starts partway in (PlayoutItem.inPoint).
  const seek = (item.inPoint ?? 0) + offset
  // Absolute wall-clock start of the frames we're about to emit — anchors the
  // intermittent watermark so it fires on schedule for every viewer.
  const wmEpochSec = item.startTime.getTime() / 1000 + offset

  // A program on air: draw ahead the promos its breaks (and the one after it)
  // will end on, so they're ready when they air — from wherever a viewer
  // tuned in. Each is drawn once; asking again costs a look at the guide.
  if (item.kind === 'program' && channel.promoEvery) {
    warmPromos(channel, profile.height, item.startTime, new Date(item.stopTime.getTime() + 30 * 60_000)).catch(() => {})
  }

  let seg: Segment | null = null
  let label: string
  // A song screen's corners: the programs either side of it (see songScreen.ts).
  let around: Around = {}

  // A guide channel's picture is the guide, whatever's scheduled: a song is
  // heard under it, anything else is silence. Each encode runs to the next
  // half hour at most, where the grid moves on.
  const guideFiles: string[] = []
  if (channel.kind === 'guide') {
    const at = new Date(item.startTime.getTime() + offset * 1000)
    const base = path.join(dataDir(), `guide-${channelNumber}-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`)
    const g = await guideScreen(channel, { w: profile.width, h: profile.height }, at, base).catch((e) => {
      log('warn', 'stream', `Channel ${channelNumber}: couldn't draw the guide`, String((e as Error)?.stack || e), tag)
      return null
    })
    if (g) {
      guideFiles.push(g.png, g.list)
      const dur = Math.max(1, Math.min(segDur, (halfHourOf(at.getTime()) + 30 * 60_000 - at.getTime()) / 1000))
      const song = mi && (mi.type === 'song' || mi.type === 'music') && !!mi.audioCodec && fs.existsSync(mi.path)
      const common = { logo, wmEpochSec, mediaWidth: profile.width, mediaHeight: profile.height, isFiller: false, fadeInSec: 0, fadeOutSec: 0, durationSec: dur, loop: false, guide: g }
      seg = song
        ? { ...common, filePath: mi.path, offsetSec: seek, hasAudio: true }
        : { ...common, filePath: 'anullsrc=r=48000:cl=stereo', inputFormat: ['-f', 'lavfi'], offsetSec: 0, hasAudio: true }
      label = `the guide (${g.channels} channel${g.channels === 1 ? '' : 's'})${song ? ` over ${programLabel(mi)}` : ''}`
    } else label = 'the guide'
  } else if (item.kind === 'filler' || !mi) {
    // The idents this break picks from: the active block's own, else the
    // channel's "everywhere else" ones (a channel always has some; the
    // frosted/animated safety nets below are for when they can't play).
    const { pool, key: poolKey, from } = poolFor(channel, activeBlockAt(channel.timeBlocks, item.startTime))
    const src = pool.length > 0 ? ` [${from}]` : ''
    let clip: string | undefined
    let music: string | undefined
    let standIn = ''
    // A break reel plays its break as several clips, one encode each: this one
    // runs to the end of the piece of the break the cursor is in (fillDur), and
    // the next one picks up from there.
    let fillDur = segDur
    let reel: { row: ReelClipRow; into: number; name: string } | null = null
    // A break ending on a promo (promos.ts): the ident plays up to its last
    // PROMO_SEC seconds, and the promo those.
    let promo: { pick: PromoPick; into: number; dur: number } | null = null
    if (pool.length > 0) {
      const turn = await fillerTurn(poolKey, item.startTime.getTime(), pool.length)
      const f = pool[turn]
      const name = (x: Filler) => x.name || x.style
      // A reel brings its own promos; a hold (id < 0) has no break of its own.
      if (f.style !== 'reel' && item.id > 0 && breakHasPromo(channel.id, channel.promoEvery, item.startTime, item.stopTime)) {
        const pick = await pickPromo(channel, item.startTime, item.stopTime).catch(() => null)
        if (pick) {
          const breakSec = (item.stopTime.getTime() - item.startTime.getTime()) / 1000
          const at = breakSec - PROMO_SEC
          if (offset < at - 0.05) {
            fillDur = Math.min(segDur, at - offset)
            void promoClip(pick, profile.height, { wait: false }) // the last chance to have it drawn in time
          } else promo = { pick, into: Math.max(0, offset - at), dur: Math.min(segDur, breakSec - offset) }
        }
      }
      if (f.style === 'reel') {
        const clips = await reelClips(f.id)
        const plan = reelPlan(clips, (item.stopTime.getTime() - item.startTime.getTime()) / 1000, reelSeed(f.id, item.startTime.getTime()))
        const piece = plan.find((p) => offset < p.start + p.dur - 0.05)
        if (piece) {
          fillDur = Math.min(segDur, piece.start + piece.dur - offset)
          if (piece.clip != null) reel = { row: clips[piece.clip], into: Math.max(0, offset - piece.start), name: name(f) }
        }
      }
      // Never wait on a render here — it would eat the stream's lead. A clip
      // that isn't built yet starts building, and this break airs a stand-in
      // under the filler's own music: the next filler in the pool that's
      // already built for this logo (the channel's own look), else the ident.
      const r = reel ? { clip: reel.row.path, music: undefined } : await resolveFillerClip(f, logo, { channelHeight: profile.height, wait: false })
      clip = r.clip
      music = r.music
      if (!clip) {
        let by = ''
        for (let i = 1; i < pool.length && !clip; i++) {
          const other = pool[(turn + i) % pool.length]
          clip = (await resolveFillerClip(other, logo, { channelHeight: profile.height, build: false })).clip
          if (clip) by = `“${name(other)}”`
        }
        // …else the station ident, if it happens to be built for this logo.
        if (!clip && logo) clip = await ensureStationIdent(logo, profile.height, { build: false })
        if (clip && !by) by = 'the station ident'
        by ||= 'the animated ident'
        standIn = ` (${by} standing in for “${name(f)}”)`
        log('info', 'stream', `Channel ${channelNumber}: filler “${name(f)}” isn't built for this logo yet — ${by} stands in while it builds`, undefined, tag)
      }
    } else if (logo) {
      // No idents at all (a channel caught mid-edit): Mosaic from the logo on
      // air, built in the background if it has to be.
      clip = await ensureStationIdent(logo, profile.height, { wait: false })
    }
    // Last resort: the animated gradient (built at boot — the one clip worth a
    // wait, and only ever on a first boot).
    clip ??= await ensureAnimatedFiller()
    const fillerHw =
      enc === 'h264_nvenc' && clip && path.basename(clip).startsWith('filler-')
        ? await nvdecIfReady('h264')
        : false
    // Ease the sound in at the top of the break and out before the show comes
    // back, rather than cutting it mid-note. A hold airs its ident in 30s
    // chunks, so it's left alone: fading each chunk would dip every 30s.
    const hold = item.id < 0
    // The promo, if it's drawn; if not, the ident plays the rest of the break.
    const promoFile = promo ? await promoClip(promo.pick, profile.height, { wait: false }) : null
    if (promo && !promoFile) fillDur = promo.dur
    const audioFadeInSec = !hold && offset < 0.25 ? Math.min(0.5, fillDur / 4) : 0
    const audioFadeOutSec = hold ? 0 : Math.min(1.5, fillDur / 3)
    if (promo && promoFile) {
      // Over the break's music, faded in as it starts and out before the show.
      seg = { filePath: promoFile, offsetSec: promo.into, loop: false, durationSec: promo.dur, hasAudio: false, logo, wmEpochSec, mediaWidth: FILLER_W, mediaHeight: FILLER_H, musicPath: music, isFiller: true, logoOnBreaks: channel.logoOnBreaks, fadeInSec: 0, fadeOutSec: 0, audioFadeInSec: promo.into < 0.25 ? 0.6 : 0, audioFadeOutSec: Math.min(1.5, promo.dur / 3) }
    } else if (reel && fillDur > 0.3) {
      // A clip from the reel, from where the break is in it: its own picture
      // and sound, cut hard to the next one the way a tape break was.
      const r = reel.row
      seg = { filePath: r.path, offsetSec: reel.into, loop: false, durationSec: fillDur, hasAudio: r.hasAudio, logo, wmEpochSec, mediaWidth: r.width ?? FILLER_W, mediaHeight: r.height ?? FILLER_H, isFiller: true, logoOnBreaks: channel.logoOnBreaks, fadeInSec: 0, fadeOutSec: 0 }
    } else if (clip && fillDur > 0.3) {
      seg = { filePath: clip, offsetSec: 0, loop: true, durationSec: fillDur, hasAudio: true, logo, wmEpochSec, mediaWidth: FILLER_W, mediaHeight: FILLER_H, musicPath: music, isFiller: true, logoOnBreaks: channel.logoOnBreaks, fadeInSec: 0, fadeOutSec: 0, audioFadeInSec, audioFadeOutSec, hwDecode: fillerHw }
    }
    label = promo && promoFile
      ? `promo: ${promo.pick.when} — ${promo.pick.title} (${Math.round(promo.dur)}s, ${promo.pick.why})${src}`
      : reel
      ? `break reel “${reel.name}”: ${path.basename(reel.row.path)} (${Math.round(fillDur)}s)${src}`
      : `filler (${Math.round(fillDur)}s)${music ? ' +music' : ''}${src}${standIn}`
    if (!clip) log('error', 'stream', `Channel ${channelNumber}: no filler clip — a ${Math.round(segDur)}s gap will play black`, undefined, tag)
  } else if (fs.existsSync(mi.path) && seek >= (mi.durationSec ?? Infinity) - 0.2) {
    // The file is shorter than the slot it was given. Seeking past its end would
    // produce nothing, so fill the rest of the slot with black instead.
    return { kind: 'black', durSec: Math.min(segDur, 10), why: `${mi.title} ran out ${seek.toFixed(1)}s in (file shorter than its slot)`, label: mi.title }
  } else if (fs.existsSync(mi.path) && mi.type === 'song') {
    // A song airs over its now-playing screen, in the channel's look — its
    // lyrics, when it has them and the channel puts them first.
    const lines = channel.lyricsFirst ? await songLyrics(mi) : null
    const layout: ScreenLayout = lines ? 'lyrics' : channel.musicScreen === 'visualizer' ? 'visualizer' : 'album'
    // Its own cover, else its album's from the Cover Art Archive, else its artist's picture.
    const own = mi.posterPath && fs.existsSync(mi.posterPath) ? mi.posterPath : null
    const online = !own && mi.tmdbPosterPath ? await cachedRemoteImage(mi.tmdbPosterPath, 'w500', 5000).catch(() => null) : null
    const cover = own ?? online ?? (mi.showPosterPath && fs.existsSync(mi.showPosterPath) ? mi.showPosterPath : null)
    const facts: SongFacts = { id: mi.id, title: mi.title, artist: creditOf(mi), album: mi.album, year: mi.year, durationSec: mi.durationSec, cover, ...(await albumPlace(mi)) }
    // The album look's corners, as the channel has them: what aired before
    // (within the last two hours) and what airs next, kept clear of the logo.
    if (layout === 'album' && channel.songsAround) {
      const before = await prisma.playoutItem.findFirst({
        where: { channelId: item.channelId, kind: 'program', mediaItemId: { not: null }, id: { not: item.id }, stopTime: { lte: item.startTime, gte: new Date(item.startTime.getTime() - 2 * 3600_000) } },
        orderBy: { startTime: 'desc' },
        include: { mediaItem: true },
      })
      const logoAt = await logoBox(logo, wm, { w: profile.width, h: profile.height })
      around = {
        prev: before ? await neighbourOf(before).catch(() => null) : null,
        next: nextProgram ? await neighbourOf(nextProgram).catch(() => null) : null,
        avoid: logoAt ? [logoAt] : [],
      }
    }
    const screen = await songScreen(facts, layout, { w: profile.width, h: profile.height }, seek, lines, around).catch((e) => {
      log('warn', 'stream', `Channel ${channelNumber}: couldn't draw the screen for ${mi.title}`, String((e as Error)?.stack || e), tag)
      return null
    })
    label = `${programLabel(mi, { withTitle: true })} (${layout})`
    if (screen) seg = { filePath: mi.path, offsetSec: seek, loop: false, durationSec: segDur, hasAudio: true, logo, wmEpochSec, mediaWidth: profile.width, mediaHeight: profile.height, isFiller: false, fadeInSec, fadeOutSec, screen }
  } else if (fs.existsSync(mi.path)) {
    // A program is over when its picture is. The playlist counts the picture,
    // so sound left running past it overlaps the start of whatever airs next,
    // and a player stops at the seam for that long to let its clock catch up.
    const pictureSec = await pictureEnd(mi.path, mi.durationSec)
    if (pictureSec != null && seek >= pictureSec - 0.2) {
      return { kind: 'black', durSec: Math.min(segDur, 10), why: `${mi.title}'s picture ended ${pictureSec.toFixed(1)}s in, before its sound`, label: mi.title }
    }
    const durationSec = pictureSec != null ? Math.min(segDur, pictureSec - seek) : segDur
    // Only anamorphic sources need correcting, and only a constrained watermark
    // cares — skip the probe otherwise.
    const sar = wm.constrainToMedia && wm.mode !== 'none' && logo ? await probeSar(mi.path) : 1
    const dispW = Math.round((mi.width ?? FILLER_W) * sar)
    const hwDecode = enc === 'h264_nvenc' && mi.videoCodec ? await nvdecIfReady(mi.videoCodec.toLowerCase()) : false
    const hasSubtitles = profile.burnSubtitles ? await hasSubtitleStream(mi.path) : false
    // Only worth a probe when a language is actually preferred; a file with one
    // audio track (most of them) still answers instantly from the cache.
    const audioLanguage = effectiveAudioLanguage(channel.audioLanguage, await globalAudioLanguage())
    const audioTrack =
      audioLanguage && mi.audioCodec ? pickAudioTrack(await probeAudioLangs(mi.path), audioLanguage) : 0
    seg = { filePath: mi.path, offsetSec: seek, loop: false, durationSec, hasAudio: !!mi.audioCodec, logo, wmEpochSec, mediaWidth: dispW, mediaHeight: mi.height ?? FILLER_H, isFiller: false, fadeInSec, fadeOutSec, hwDecode, hasSubtitles, audioTrack }
    label = programLabel(mi, { withTitle: true })
  } else {
    log('warn', 'stream', `Channel ${channelNumber}: media file missing, skipping`, mi.path, tag)
    label = mi.title
  }

  if (!seg) {
    return { kind: 'black', durSec: Math.min(segDur, 10), why: `no playable segment for ${label}`, label }
  }

  // Info cards, over programs only (never filler). "Up next" names the next
  // real program — a station break in between doesn't hide what comes after
  // it — and "Now playing" introduces a music video for its first ~12s, in the
  // same style and place (so moving the card off the logo moves both). Each is
  // rendered to a PNG now (deleted by the caller after the encode); one that
  // can't be built is skipped, never allowed to fail the encode.
  const cards: CardOverlay[] = []
  const cardFiles: string[] = []
  const baseScale = profile.height / 720
  const cuBlock = activeBlockAt(channel.timeBlocks, item.startTime)
  const cuJson = cuBlock?.comingUp ?? channel.comingUp
  const cu = cuJson ? parseComingUp(cuJson) : null
  const channelLook: ComingUpConfig = cu ?? DEFAULT_COMINGUP
  // The channel's logo where its watermark draws it, on this frame — a snipe
  // slides out from behind it. Null with no logo shown.
  const watermarkLogo = async (): Promise<ChannelLogo | null> => {
    if (!logo || wm.mode === 'none' || !seg) return null
    const size = await imageSize(logo)
    if (!size?.w || !size.h) return null
    const constrain = wm.constrainToMedia && profile.scalingMode === 'pad'
    const rect = constrain ? cardRect(seg, profile) : { x0: 0, y0: 0, mw: profile.width, mh: profile.height }
    const b = watermarkBox(wm, rect, { w: profile.width, h: profile.height })
    const h = 2 * Math.round((b.LW * size.h) / size.w / 2) // as the watermark scales it (scale=LW:-2)
    const right = wm.position.endsWith('right')
    const bottom = wm.position.startsWith('bottom')
    return { file: logo, x: right ? b.right - b.LW : b.left, y: bottom ? b.bottom - h : b.top, w: b.LW, h, opacity: Math.max(0, Math.min(1, wm.opacityPercent / 100)) }
  }
  const stageCard = async (
    what: string,
    content: CardContent | null,
    windows: { a: number; b: number }[],
    override: Partial<Pick<ComingUpConfig, 'position' | 'style' | 'count'>> = {},
  ) => {
    if (!content || !seg || windows.length === 0) return
    const look = { ...channelLook, ...override }
    try {
      const scale = baseScale * CARD_SCALE[look.size]
      const base = path.join(dataDir(), `card-${channelNumber}-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`)
      const shownLogo = await watermarkLogo()
      const chLogo = look.style === 'snipe' ? shownLogo : null
      const logoLeft = !!chLogo && chLogo.x + chLogo.w / 2 < profile.width / 2
      const anchor = chLogo ? (logoLeft ? 'left' : 'right') : cardAnchor(look.position)
      const card = await renderCard(content, scale, base, look.style, { anchor, count: look.count, logo: chLogo })
      cardFiles.push(card.png, ...(card.mask ? [card.mask] : []))
      let at: { x: number; y: number }
      let from: [number, number]
      if (chLogo && card.logoAt) {
        // On the logo: placed so its logo end lands on the watermark, sliding
        // out from behind it.
        at = { x: Math.round(chLogo.x - card.logoAt.x + card.box.x), y: Math.round(chLogo.y - card.logoAt.y + card.box.y) }
        from = logoLeft ? [-1, 0] : [1, 0]
      } else {
        // The bars start at the screen's safe edge; the rest sit on the picture.
        const rect = placedOnScreen(look.style) ? { x0: 0, y0: 0, mw: profile.width, mh: profile.height } : cardRect(seg, profile)
        at = placeCard(rect, profile, card.box, look.position, scale)
        // Never over the channel's logo (a song screen keeps its own corner).
        if (!override.position) at = clearOfLogo(at, card.box, shownLogo, look.position, profile, Math.round(12 * scale))
        from = cardEntry(look.position)
      }
      // A frost that would reach past the frame can't be cut from it: that
      // card goes without (its own tint still reads).
      if (card.frost) {
        const fx = at.x - card.box.x + card.frost.x
        const fy = at.y - card.box.y + card.frost.y
        if (fx < 0 || fy < 0 || fx + card.frost.w > profile.width || fy + card.frost.h > profile.height) {
          card.frost = null
          card.mask = null
        }
      }
      cards.push({ card, x: at.x, y: at.y, windows, fadeSec: look.fadeSeconds, scale, from })
      if (chLogo && card.logoAt) {
        // The stream draws cards over the watermark, so the logo goes back on
        // top of the ribbon while it's up: at once for a solid logo (it
        // matches the watermark exactly), faded up with the ribbon for a
        // see-through one, which it brings to full strength.
        const cap = await renderLogoCap(chLogo, base)
        if (cap) {
          cardFiles.push(cap.png)
          const fadeSec = chLogo.opacity < 0.99 ? look.fadeSeconds : 0
          cards.push({ card: cap, x: Math.round(chLogo.x), y: Math.round(chLogo.y), windows, fadeSec, scale, from: [0, 0] })
        }
      }
      log('debug', 'stream', `Ch ${channelNumber} ${what} card: ${content.title}${content.subtitle ? ' — ' + content.subtitle : ''}`, `${look.style}, ${chLogo ? 'on the logo' : look.position}, ${windows.length} window(s)`, tag)
    } catch (e) {
      log('warn', 'stream', `Channel ${channelNumber}: could not build the ${what} card`, String((e as Error)?.stack || e), tag)
    }
  }
  // Coming up lists the programs after the next one too.
  const upNextOpts = (look: Pick<ComingUpConfig, 'style' | 'count'>) => ({ later: look.style === 'comingup' ? look.count - 1 : 0, channel: channel.name })
  // What this encode names as up next, for a replan to check (BuiltItem.upNext).
  let upNextSlot: { key: string | null; untilSec: number } | undefined
  if (!thisIsFiller && mi && mi.type !== 'song' && cu?.enabled && !seg.guide) {
    // Timed against the whole broadcast episode, so it shows once, near its end.
    const { start, stop, upNext } = await programAndNext(item, nextProgram)
    const encodeStart = item.startTime.getTime() + offset * 1000
    const windows = comingUpWindows(cu, {
      encodeSec: segDur,
      untilEndSec: (stop - encodeStart) / 1000,
      programSec: (stop - start) / 1000,
      intoProgramSec: (encodeStart - start) / 1000,
    })
    if (windows.length > 0) {
      upNextSlot = { key: await upNextKey(upNext), untilSec: Math.max(...windows.map((w) => w.b)) }
      if (upNext?.mediaItem) await stageCard('up-next', await upNextContent(upNext, upNextOpts(channelLook)).catch(() => null), windows)
    }
  }
  if (!thisIsFiller && mi?.type === 'music' && mi.title && !seg.guide) {
    const a = Math.max(0, 1 - offset)
    const b = 13 - offset
    if (b - a > 1) await stageCard('now-playing', await nowPlayingContent(mi).catch(() => null), [{ a, b }])
  }
  // A song's screen leaves its bottom-right corner for what's next, over its
  // last 20 seconds — whatever the channel's card does over programs, always
  // as a one-program Coming up card, the size that corner is kept for —
  // unless its corners name what's next the whole way through.
  if (!thisIsFiller && mi?.type === 'song' && seg.screen) {
    const untilEnd = (item.stopTime.getTime() - item.startTime.getTime()) / 1000 - offset
    const a = Math.max(0, untilEnd - 20)
    const b = Math.min(segDur, untilEnd - 0.5)
    if ('next' in around) upNextSlot = { key: await upNextKey(nextProgram), untilSec: segDur }
    else if (b - a > 2) upNextSlot = { key: await upNextKey(nextProgram), untilSec: b }
    if (nextProgram?.mediaItem && !around.next && b - a > 2) {
      await stageCard('up-next', await upNextContent(nextProgram).catch(() => null), [{ a, b }], { position: 'bottom-right', style: 'comingup', count: 1 })
    }
  }

  const args = ffmpegArgs(seg, enc, wm, profile, cards, readrate, output)

  let wmDesc: string
  if (wm.mode === 'none' || !logo) {
    wmDesc = 'no watermark'
  } else if (wm.mode === 'intermittent') {
    const P = Math.max(1, Math.round(wm.frequencyMinutes * 60))
    const phase = Math.round(wmEpochSec) % P
    const untilOn = phase < wm.durationSeconds ? 0 : P - phase
    wmDesc = `watermark intermittent/${wm.position}${wm.constrainToMedia ? '/media-fit' : ''} — ${wm.durationSeconds}s every ${wm.frequencyMinutes}min, ${untilOn === 0 ? 'visible now' : 'next in ' + untilOn + 's'}`
  } else {
    wmDesc = `watermark ${wm.mode}/${wm.position}${wm.constrainToMedia ? '/media-fit' : ''}`
  }

  const captionFiles = [...cardFiles, ...guideFiles]
  return { kind: 'encode', args, label, captionFiles, hwDecode: seg.hwDecode ?? false, mediaWidth: seg.mediaWidth, mediaHeight: seg.mediaHeight, wmDesc, durSec: seg.durationSec ?? segDur, upNext: upNextSlot }
}
