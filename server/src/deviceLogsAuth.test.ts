// Who may send log lines in, with sign-in on: a device that's signed in, or one
// at home — never a stranger, another site's page, or a player's link.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import type { AddressInfo } from 'node:net'
import express from 'express'
import { tempDb } from './testDb.js'

// The log file (which these tests clear) goes under dataDir(): a folder of its own,
// never the one a dev server here writes to.
const home = process.cwd()
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'mosaictv-devicelogs-auth-'))
process.chdir(work)
test.after(() => {
  process.chdir(home)
  fs.rmSync(work, { recursive: true, force: true })
})

await tempDb('mosaictv-devicelogs-auth-db-')
const { addDevice, authGate, linkPrefix, setAuthSettings, setPassword } = await import('./auth.js')
const { resetDeviceBudgets, MAX_LINES_PER_HOUR } = await import('./deviceLogs.js')
const { clearLogs, getLogs } = await import('./logs.js')
const { deviceBatchBody, logsRouter } = await import('./routes/logs.js')
const { apiErrorHandler } = await import('./asyncRoutes.js')

// In the order index.ts has them.
const app = express()
app.use('/api/logs/device', deviceBatchBody)
app.use(express.json({ limit: '10mb' }))
app.use(linkPrefix)
app.use(authGate)
app.use('/api/logs', logsRouter)
app.use(apiErrorHandler)
const server = http.createServer(app)
await new Promise<void>((r) => server.listen(0, '127.0.0.1', r))
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`

await setPassword('correct horse')
await setAuthSettings({ enabled: true })
const tv = await addDevice('MosaicTV app on Google Chromecast', 'app')
const other = await addDevice('MosaicTV app on a phone', 'app')
const player = await addDevice('Plex', 'player')
test.after(() => new Promise<void>((r) => server.close(() => r())))

test.beforeEach(() => {
  clearLogs()
  resetDeviceBudgets()
})

const AWAY = { 'X-Forwarded-For': '203.0.113.7' } // through a proxy: never home
const APP = { 'X-MosaicTV': '1' }
const bearer = (token: string) => ({ Authorization: `Bearer ${token}` })
const send = (headers: Record<string, string>, batch: unknown = { lines: [{ message: 'hello' }] }, path = '/api/logs/device') =>
  fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(batch) })
const kept = () => getLogs({ category: 'device', includeDebug: true, limit: 10_000 }).entries

test('a stranger away from home is turned away', async () => {
  assert.equal((await send({ ...AWAY, ...APP })).status, 401)
  assert.equal((await send({ ...AWAY, ...APP, ...bearer('x'.repeat(43)) })).status, 401)
  assert.equal(kept().length, 0)
})

test('a signed-in app is let in from anywhere, under the name it signed in with', async () => {
  const r = await send({ ...AWAY, ...bearer(tv.token) })
  assert.equal(r.status, 200)
  assert.deepEqual(await r.json(), { accepted: 1, dropped: 0 })
  assert.equal(kept()[0].session, 'MosaicTV app on Google Chromecast')
})

test('at home a device needs no sign-in, but a page on another site can\'t pass for one', async () => {
  assert.equal((await send(APP)).status, 200)
  assert.equal(kept()[0].session, 'Device at 127.0.0.1')
  assert.equal((await send({})).status, 403)
  assert.equal(kept().length, 1)
})

test('a player\'s link plays channels; it can\'t write to the log', async () => {
  assert.equal((await send(APP, undefined, `/t/${player.token}/api/logs/device`)).status, 403)
  assert.equal((await send({ ...AWAY, ...bearer(player.token) })).status, 401)
  assert.equal(kept().length, 0)
})

test('the hourly count follows the sign-in, whatever name a batch gives', async () => {
  const lines = Array.from({ length: 500 }, (_, i) => ({ message: `line ${i}` }))
  let accepted = 0
  for (let i = 0; i < 7; i++) {
    const r = await send({ ...AWAY, ...bearer(tv.token) }, { device: `Name ${i}`, lines })
    accepted += ((await r.json()) as { accepted: number }).accepted
  }
  assert.equal(accepted, MAX_LINES_PER_HOUR)
  const r = await send({ ...AWAY, ...bearer(other.token) }, { device: 'Name 0', lines })
  assert.equal(((await r.json()) as { accepted: number }).accepted, 500)
})
