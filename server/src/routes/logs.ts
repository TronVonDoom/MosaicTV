import express, { Router, type ErrorRequestHandler } from 'express'
import { getLogs, clearLogs, dumpText, type LogLevel, type LogCategory } from '../logs.js'
import { LOG_CATEGORIES, LOG_LEVELS } from '../contract/index.js'
import { clientIp, whoOf } from '../auth.js'
import { acceptDeviceLines, deviceSender, MAX_BATCH_BYTES, type DeviceBatch } from '../deviceLogs.js'

export const logsRouter = Router()

// GET /api/logs?level=&category=&sinceId=&limit=&debug=1
logsRouter.get('/', (req, res) => {
  const level = LOG_LEVELS.includes(req.query.level as LogLevel) ? (req.query.level as LogLevel) : undefined
  const category = LOG_CATEGORIES.includes(req.query.category as LogCategory)
    ? (req.query.category as LogCategory)
    : undefined
  const sinceId = req.query.sinceId != null ? Number(req.query.sinceId) : undefined
  const limit = req.query.limit != null ? Number(req.query.limit) : undefined
  const includeDebug = req.query.debug === '1' || req.query.debug === 'true'
  res.json(getLogs({ level, category, sinceId, limit, includeDebug }))
})

// POST /api/logs/device — a watching device's own log lines, in a batch:
// { device: "Living room TV", now: <its clock, ms>, lines: [{ ts, level, message, detail? }] }
// (see deviceLogs.ts). Behind the sign-in like the rest of the API (auth.ts).
logsRouter.post('/device', (req, res) => {
  const batch = (req.body ?? {}) as DeviceBatch
  res.json(acceptDeviceLines(deviceSender(batch.device, whoOf(req)?.device, clientIp(req)), batch))
})

// A batch too big, or not JSON, is the sender's mistake to hear about, not an
// error for the server's own log.
const badBatch: ErrorRequestHandler = (err, _req, res, next) => {
  const status = (err as { status?: number }).status
  if (status === 413) res.status(413).json({ error: `A batch of log lines can be ${MAX_BATCH_BYTES / 1024} KB at most.` })
  else if (status && status < 500) res.status(status).json({ error: "That batch of log lines couldn't be read." })
  else next(err)
}
/**
 * Reads a device's batch, and no more than a batch: the app-wide limit is sized
 * for logo uploads. Goes ahead of the app-wide parser (index.ts), which leaves
 * a body that's been read already alone.
 */
export const deviceBatchBody = [express.json({ limit: MAX_BATCH_BYTES }), badBatch]

// GET /api/logs/download — plain-text dump for handing off.
logsRouter.get('/download', (_req, res) => {
  res.setHeader('Content-Type', 'text/plain; charset=utf-8')
  res.setHeader('Content-Disposition', `attachment; filename="mosaictv-logs-${Date.now()}.txt"`)
  res.send(dumpText())
})

// DELETE /api/logs — clear buffer + on-disk file.
logsRouter.delete('/', (_req, res) => {
  clearLogs()
  res.status(204).end()
})
