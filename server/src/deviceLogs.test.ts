// A device's own log lines: they land in the server's log under its name, at
// the time they happened by the server's clock, and a device that talks too much
// is cut off for the hour.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import express from 'express'
import type { AddressInfo } from 'node:net'

const home = process.cwd()
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'mosaictv-devicelogs-'))
process.chdir(work) // the log file goes under dataDir(), here ./data
test.after(() => {
  process.chdir(home)
  fs.rmSync(work, { recursive: true, force: true })
})

const { acceptDeviceLines, countedSenders, deviceLabel, deviceSender, resetDeviceBudgets, MAX_BATCH_BYTES, MAX_CHARS_PER_HOUR, MAX_LINES_PER_HOUR } =
  await import('./deviceLogs.js')
const { getLogs, clearLogs, log } = await import('./logs.js')
const { deviceBatchBody, logsRouter } = await import('./routes/logs.js')

/** A device by its name, told apart by it too unless a key's given. */
const tv = (label: string, key = label) => ({ key, label })
const deviceLines = () => getLogs({ category: 'device', includeDebug: true, limit: 100_000 }).entries

test.beforeEach(() => {
  clearLogs()
  resetDeviceBudgets()
})

test('lines land under the device, at their own time moved onto the server clock', () => {
  const serverNow = Date.parse('2026-12-04T12:00:00Z')
  const deviceNow = serverNow - 90_000 // its clock is a minute and a half slow
  const r = acceptDeviceLines(
    tv('Living room TV'),
    {
      now: deviceNow,
      lines: [
        { ts: deviceNow - 5000, level: 'warn', message: 'DefaultAudioSink: Unexpected audio track timestamp discontinuity' },
        { ts: deviceNow - 1000, level: 'debug', message: 'AV probe: speed 1.000' },
      ],
    },
    serverNow,
  )
  assert.deepEqual(r, { accepted: 2, dropped: 0 })
  const [a, b] = deviceLines()
  assert.equal(a.session, 'Living room TV')
  assert.equal(a.category, 'device')
  assert.equal(a.level, 'warn')
  assert.equal(a.ts, new Date(serverNow - 5000).toISOString())
  assert.equal(b.level, 'debug')
  assert.equal(b.ts, new Date(serverNow - 1000).toISOString())
  // The log file has them too, for reading on the box itself.
  const file = fs.readFileSync(path.join(work, 'data', 'logs', 'mosaictv.log'), 'utf8')
  assert.match(file, /\[WARN\] \[device\] \[Living room TV\] DefaultAudioSink: Unexpected/)
})

test('a clock close enough is left alone, and nothing is placed in the future', () => {
  const serverNow = Date.parse('2026-12-04T12:00:00Z')
  acceptDeviceLines(tv('TV'), { now: serverNow + 1500, lines: [{ ts: serverNow + 1000, message: 'soon' }] }, serverNow)
  acceptDeviceLines(tv('TV'), { lines: [{ ts: serverNow + 60_000, message: 'later' }, { message: 'no time' }] }, serverNow)
  assert.deepEqual(
    deviceLines().map((e) => e.ts),
    [serverNow, serverNow, serverNow].map((t) => new Date(t).toISOString()),
  )
})

test('odd lines are tidied or skipped, never thrown on', () => {
  const r = acceptDeviceLines(tv('TV'), {
    lines: [{ message: '' }, { message: 42 }, null, { message: 'two\nlines\u0007', level: 'shout' }, 'text'],
  })
  assert.deepEqual(r, { accepted: 1, dropped: 0 })
  const [e] = deviceLines()
  assert.equal(e.message, 'two lines')
  assert.equal(e.level, 'info')
  assert.deepEqual(acceptDeviceLines(tv('TV'), { lines: 'nope' }), { accepted: 0, dropped: 0 })
  assert.deepEqual(acceptDeviceLines(tv('TV'), {}), { accepted: 0, dropped: 0 })
})

test('a device that talks too much is cut off for the hour, and told so after', () => {
  const t0 = Date.parse('2026-12-04T12:00:00Z')
  const batch = { lines: Array.from({ length: 500 }, (_, i) => ({ ts: t0, message: `line ${i}` })) }
  let accepted = 0
  let dropped = 0
  for (let i = 0; i < 7; i++) {
    const r = acceptDeviceLines(tv('Chatty TV'), batch, t0 + i * 1000)
    accepted += r.accepted
    dropped += r.dropped
  }
  assert.equal(accepted, MAX_LINES_PER_HOUR)
  assert.equal(dropped, 7 * 500 - MAX_LINES_PER_HOUR)
  // Another device isn't held to the first one's count.
  assert.equal(acceptDeviceLines(tv('Quiet TV'), { lines: [{ message: 'hi' }] }, t0).accepted, 1)
  // An hour on, it's heard again, after a line saying what was missed.
  assert.equal(acceptDeviceLines(tv('Chatty TV'), { lines: [{ message: 'back' }] }, t0 + 3_600_000).accepted, 1)
  const last = deviceLines().slice(-2)
  assert.equal(last[0].level, 'warn')
  assert.match(last[0].message, /Chatty TV sent more than the log keeps from one device in an hour; 500 lines were not kept/)
  assert.equal(last[1].message, 'back')
})

test('the count is by who sends, not by the name a batch gives', () => {
  const t0 = Date.parse('2026-12-04T12:00:00Z')
  const lines = Array.from({ length: 500 }, (_, i) => ({ message: `line ${i}` }))
  let accepted = 0
  for (let i = 0; i < 8; i++) accepted += acceptDeviceLines(deviceSender(`TV number ${i}`, null, '10.0.0.5'), { lines }, t0).accepted
  assert.equal(accepted, MAX_LINES_PER_HOUR, 'a new name each time is still the same sender')
  assert.equal(countedSenders(), 1)
  // Two TVs of one name don't share a count: each signed in as itself, or from its own address.
  assert.equal(acceptDeviceLines(deviceSender('Chromecast', { id: 7, name: 'x' }, '10.0.0.5'), { lines }, t0).accepted, 500)
  assert.equal(acceptDeviceLines(deviceSender('Chromecast', null, '10.0.0.6'), { lines }, t0).accepted, 500)
  assert.equal(countedSenders(), 3)
  // Hours that are over are let go of, whoever they were for.
  acceptDeviceLines(tv('Someone else'), { lines: [] }, t0 + 3_600_000)
  assert.equal(countedSenders(), 1)
})

test('long lines count for more: the log file has only so much room', () => {
  const t0 = Date.parse('2026-12-04T12:00:00Z')
  const lines = Array.from({ length: 100 }, () => ({ message: 'm'.repeat(5000), detail: 'd'.repeat(50_000) }))
  const { accepted, dropped } = acceptDeviceLines(tv('TV'), { lines }, t0)
  const [e] = deviceLines()
  assert.equal(e.message.length, 2000)
  assert.equal(e.detail?.length, 4000)
  assert.equal(accepted, Math.floor(MAX_CHARS_PER_HOUR / 6000))
  assert.equal(accepted + dropped, 100)
})

test('a device never pushes the server\'s own lines out of the log', () => {
  log('error', 'stream', 'the line someone needs')
  for (let i = 0; i < 5; i++) {
    acceptDeviceLines(tv(`TV ${i}`), { lines: Array.from({ length: 500 }, (_, n) => ({ message: `${i}/${n}` })) })
  }
  const all = getLogs({ includeDebug: true, limit: 100_000 }).entries
  assert.equal(all[0].message, 'the line someone needs')
  assert.equal(all.length, 1001)
  assert.equal(all[1].message, '3/0', 'the oldest of the devices\' go first')
  // Nor do the server's push out the devices'; its own oldest go when they're full.
  for (let i = 0; i < 3001; i++) log('debug', 'stream', `own ${i}`)
  const after = getLogs({ includeDebug: true, limit: 100_000 }).entries
  assert.equal(after.filter((e) => e.category === 'device').length, 1000)
  assert.deepEqual(after.filter((e) => e.category !== 'device').map((e) => e.message).filter((_, i, a) => i === 0 || i === a.length - 1), ['own 1', 'own 3000'])
})

test('a time that can\'t be right is taken as now, and never thrown on', () => {
  const serverNow = Date.parse('2026-12-04T12:00:00Z')
  const wild = [-1e300, 1e300, 0, NaN, Infinity, '2026', serverNow - 8 * 86_400_000]
  assert.equal(acceptDeviceLines(tv('TV'), { lines: wild.map((ts) => ({ ts, message: 'x' })) }, serverNow).accepted, wild.length)
  assert.equal(acceptDeviceLines(tv('TV'), { now: 1e308, lines: [{ ts: -1e308, message: 'x' }] }, serverNow).accepted, 1)
  assert.equal(acceptDeviceLines(tv('TV'), { now: -1e308, lines: [{ ts: 1e308, message: 'x' }] }, serverNow).accepted, 1)
  assert.deepEqual([...new Set(deviceLines().map((e) => e.ts))], [new Date(serverNow).toISOString()])
})

test('nothing sent can pass for another line of the log', () => {
  const esc = String.fromCharCode(27)
  const c1 = String.fromCharCode(0x9b)
  const lineSep = String.fromCharCode(0x2028)
  const flip = String.fromCharCode(0x202e)
  acceptDeviceLines(tv('TV'), {
    lines: [{ message: `a${esc}[2Jb${c1}31mc${lineSep}d${flip}e`, detail: `at one\r\n\tat two\rat three${esc}[0m\n` }],
  })
  const [e] = deviceLines()
  assert.equal(e.message, 'a [2Jb 31mc d e')
  assert.equal(e.detail, 'at one\n    at two at three [0m\n')
  const file = fs.readFileSync(path.join(work, 'data', 'logs', 'mosaictv.log'), 'utf8')
  assert.equal(file.split('\n').filter((l) => /^\S/.test(l)).length, 1, 'one entry, its detail indented under it')
})

test('the name: what the device calls itself, else its sign-in name, else its address', () => {
  assert.equal(deviceLabel('  Living room TV ', 'MosaicTV app on Google Chromecast', '10.0.0.5'), 'Living room TV')
  assert.equal(deviceLabel('', 'MosaicTV app on Google Chromecast', '10.0.0.5'), 'MosaicTV app on Google Chromecast')
  assert.equal(deviceLabel(undefined, null, '10.0.0.5'), 'Device at 10.0.0.5')
  assert.equal(deviceLabel('x'.repeat(100), null, '').length, 60)
})

test('POST /api/logs/device takes a batch and says what it kept', async () => {
  const app = express()
  app.use('/api/logs/device', deviceBatchBody)
  app.use(express.json({ limit: '10mb' }))
  app.use('/api/logs', logsRouter)
  const server = app.listen(0)
  try {
    const res = await fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}/api/logs/device`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ device: 'Bedroom TV', now: Date.now(), lines: [{ ts: Date.now(), level: 'error', message: 'Player error: ERROR_CODE_IO_BAD_HTTP_STATUS' }] }),
    })
    assert.equal(res.status, 200)
    assert.deepEqual(await res.json(), { accepted: 1, dropped: 0 })
    const list = await fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}/api/logs?category=device`)
    const body = (await list.json()) as { entries: { session: string; level: string }[] }
    assert.deepEqual(body.entries.map((e) => [e.session, e.level]), [['Bedroom TV', 'error']])

    // More than a batch, or not JSON: told so, and none of it in the log.
    const post = (body: string, type = 'application/json') =>
      fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}/api/logs/device`, { method: 'POST', headers: { 'Content-Type': type }, body })
    const big = await post(JSON.stringify({ lines: [{ message: 'x'.repeat(MAX_BATCH_BYTES) }] }))
    assert.equal(big.status, 413)
    assert.match(((await big.json()) as { error: string }).error, /1024 KB at most/)
    assert.equal((await post('{ nope')).status, 400)
    // What a form on another site could send isn't read as a batch.
    assert.deepEqual(await (await post('{"lines":[{"message":"hi"}]}', 'text/plain')).json(), { accepted: 0, dropped: 0 })
    assert.deepEqual(getLogs({ includeDebug: true }).entries.map((e) => e.message), ['Player error: ERROR_CODE_IO_BAD_HTTP_STATUS'])
  } finally {
    server.close()
  }
})
