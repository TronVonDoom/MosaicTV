// A program ends where its picture does, however long the file's sound goes on:
// measured, built and cut into segments with a real ffmpeg, where there is one.
import test from 'node:test'
import assert from 'node:assert/strict'
import { execFile, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { promisify } from 'node:util'
import { tempDb } from '../testDb.js'

const { prisma, dir } = await tempDb('mosaictv-picture-')
const { ffprobe, pictureEnd } = await import('../ffprobe.js')
const { buildItemArgs } = await import('./itemBuild.js')
const { DEFAULT_WATERMARK } = await import('./overlays.js')
const { DEFAULT_PROFILE } = await import('./profile.js')

const run = promisify(execFile)
const skip = spawnSync('ffmpeg', ['-version']).status !== 0 && 'no ffmpeg here'

// Before the first test: with no ffmpeg they all skip at once, and the database
// closes behind the last one.
const lib = await prisma.library.create({ data: { name: 'TV', kind: 'tv' } })
const channel = await prisma.channel.create({
  data: { name: 'Seams', number: 42 },
  include: { timeBlocks: { include: { collection: true, fillerAssignments: { include: { filler: true } } } }, fillerAssignments: { include: { filler: true } } },
})
const profile = { ...DEFAULT_PROFILE, width: 320, height: 180, fps: 30 }

/** A file with this much picture and this much sound. */
async function make(name: string, pictureSec: number, soundSec: number): Promise<string> {
  const file = path.join(dir, name)
  await run('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', `testsrc2=s=160x90:r=24000/1001:d=${pictureSec}`, '-f', 'lavfi', '-i', `sine=f=440:r=48000:d=${soundSec}`, '-c:v', 'libx264', '-preset', 'ultrafast', '-g', '48', '-c:a', 'aac', file])
  return file
}

const near = (got: number | null, want: number, what: string) => assert.ok(got != null && Math.abs(got - want) < 0.1, `${what}: ${got}, not ${want}`)

test('where the picture ends is measured, in any container and however long the sound goes on', { skip }, async () => {
  const [mp4, mkv, long, even, short] = await Promise.all([make('a.mp4', 20, 21.9), make('a.mkv', 20, 21.9), make('long.mkv', 40, 74), make('even.mkv', 20, 20), make('short.mkv', 20, 15)])
  near(await pictureEnd(mp4, 21.9), 20.02, 'mp4')
  near(await pictureEnd(mkv, 21.9), 20.02, 'mkv')
  near(await pictureEnd(long, 74), 40.04, 'sound on for 34s more')
  assert.equal(await pictureEnd(even, 20.02), null, 'they end together')
  assert.equal(await pictureEnd(short, 20.02), null, 'the picture is what lasts')
})

test('a file that can’t say is left alone', { skip }, async () => {
  const file = await make('other.mkv', 20, 21.9)
  assert.equal(await pictureEnd(file, 60), null, 'not the length the scan saw')
  assert.equal(await pictureEnd(path.join(dir, 'gone.mkv'), 60), null, 'not there')
  assert.equal(await pictureEnd(file, null), null, 'never measured')
  // One keyframe, at the top: the look starts there, and runs out long before the end.
  const slow = path.join(dir, 'one-keyframe.mkv')
  await run('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=s=160x90:r=10:d=150', '-f', 'lavfi', '-i', 'sine=d=150', '-c:v', 'libx264', '-preset', 'ultrafast', '-g', '9999', '-keyint_min', '9999', '-sc_threshold', '0', '-c:a', 'aac', slow])
  assert.equal(await pictureEnd(slow, 150), null, 'where the look stopped is not where the picture did')
  // A song's cover is a "video" one frame long.
  const song = path.join(dir, 'cover.mkv')
  await run('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'color=red:s=64x64:r=1:d=1', '-f', 'lavfi', '-i', 'sine=d=30', '-frames:v', '1', '-c:v', 'libx264', '-c:a', 'aac', song])
  assert.equal(await pictureEnd(song, 30), null, 'one frame is no picture to end on')
})

/** The file as a program on the channel, resumed `offset` seconds in with `left` seconds of its slot to go. */
async function build(file: string, offset: number, left: number) {
  const facts = await ffprobe(file)
  const mi = await prisma.mediaItem.upsert({
    where: { path: file },
    update: {},
    create: { libraryId: lib.id, path: file, type: 'episode', title: path.basename(file), durationSec: facts!.durationSec, width: facts!.width, height: facts!.height, videoCodec: facts!.videoCodec, audioCodec: facts!.audioCodec },
  })
  const start = Date.UTC(2026, 11, 30, 21)
  const row = await prisma.playoutItem.create({ data: { channelId: channel.id, mediaItemId: mi.id, kind: 'program', startTime: new Date(start), stopTime: new Date(start + (offset + left) * 1000) }, include: { mediaItem: true } })
  const playlist = `${file}.m3u8`
  const built = await buildItemArgs({
    channelNumber: 42, channel, profile, enc: 'libx264', defaultWm: { ...DEFAULT_WATERMARK, mode: 'none' }, logoPath: new Map(), logoWm: new Map(),
    item: row, next: undefined, nextProgram: undefined, prevKind: undefined, offset, segDur: left,
    output: { kind: 'hls', playlist, segmentFilename: `${file}_%05d.ts`, hlsTimeSec: 4 }, readrate: [],
  })
  return { built, playlist }
}

test('a program’s sound stops with its picture, and the playlist counts all of it', { skip }, async () => {
  for (const [name, picture, sound] of [['bit.mp4', 20, 21.9], ['lot.mkv', 20, 34]] as const) {
    const { built, playlist } = await build(await make(name, picture, sound), 0, sound)
    assert.equal(built.kind, 'encode')
    if (built.kind !== 'encode') return
    near(built.durSec, picture + 0.02, `${name}: how long it's meant to run`)
    await run('ffmpeg', built.args)
    const text = fs.readFileSync(playlist, 'utf8')
    const listed = [...text.matchAll(/#EXTINF:([\d.]+)/g)].reduce((sum, m) => sum + Number(m[1]), 0)
    near(listed, picture + 0.02, `${name}: the playlist`)
    const last = path.join(dir, path.basename(text.trim().split('\n').filter((l) => !l.startsWith('#')).at(-1)!.trim()))
    const endOf = async (stream: string) => {
      const { stdout } = await run('ffprobe', ['-v', 'error', '-select_streams', stream, '-show_entries', 'packet=pts_time,duration_time', '-of', 'json', last])
      return Math.max(...(JSON.parse(stdout).packets as { pts_time: string; duration_time: string }[]).map((p) => Number(p.pts_time) + Number(p.duration_time)))
    }
    near((await endOf('a:0')) - (await endOf('v:0')), 0, `${name}: sound past the picture`)
  }
})

test('once the picture is over there’s nothing left to encode: the rest of the slot is held', { skip }, async () => {
  const { built } = await build(await make('over.mkv', 20, 21.9), 20.02, 1.88)
  assert.equal(built.kind, 'black')
  if (built.kind === 'black') assert.match(built.why, /over\.mkv's picture ended 20\.0s in, before its sound/)
})

test('a slot that ends before the picture still ends on time', { skip }, async () => {
  const { built } = await build(await make('cut.mkv', 20, 21.9), 5, 10)
  assert.equal(built.kind === 'encode' && built.durSec, 10)
})
