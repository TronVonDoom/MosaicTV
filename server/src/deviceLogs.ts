// What a watching device's app logs, sent in to the server's own log.
//
// When a TV's picture stutters or its sound drifts, the server's side of the
// story is already in the log; the player's side was on the TV, readable only
// by plugging a computer into it, and gone with its next restart. So the
// MosaicTV app sends its log lines here in batches, and they land in the same
// log as the server's under the 'device' category, named after the device: one
// timeline, where a player's stall sits beside the segment it was waiting for.
//
// A device's clock can be off, so a batch says what time the device thinks it
// is, and its lines are moved by the difference. A device that talks too much
// is cut off for the rest of the hour, so it can't roll the server's own lines
// out of the log file. (In memory, devices' lines have room of their own: see
// logs.ts.) The count is kept by who's sending — the device that signed in,
// else the address — never by the name in the batch, which is whatever the
// sender says it is.

import { LOG_LEVELS, type LogLevel } from './contract/index.js'
import { log, logAt } from './logs.js'

export const MAX_LINES_PER_BATCH = 500
export const MAX_LINES_PER_HOUR = 3000
/** Characters kept from one device an hour: the log file holds about 10 MB in all. */
export const MAX_CHARS_PER_HOUR = 500_000
/** The biggest batch read at all. The app's own, 200 lines at most, come well under it. */
export const MAX_BATCH_BYTES = 1024 * 1024
const MAX_MESSAGE = 2000
const MAX_DETAIL = 4000
const MAX_NAME = 60
const HOUR = 3_600_000
/** A device clock within this of the server's is left as it is. */
const SKEW_IGNORED_MS = 2000
/** A line can't be older than this: a time before it is a clock that wasn't set yet. */
const MAX_AGE_MS = 7 * 24 * HOUR

export type DeviceLine = { ts?: unknown; level?: unknown; message?: unknown; detail?: unknown }
export type DeviceBatch = { device?: unknown; now?: unknown; lines?: unknown }
/** Who sent a batch: what its count is kept under, and the name its lines go by. */
export type DeviceSender = { key: string; label: string }

// What each sender has used of this hour, and how many lines were turned away.
type Budget = { label: string; since: number; lines: number; chars: number; dropped: number }
const budgets = new Map<string, Budget>()

// Control characters, line and paragraph separators, and the marks that flip
// text's direction: any of them can make a line in the log read as something
// it isn't.
const UNPRINTABLE = /[\p{Cc}\p{Zl}\p{Zp}\u202a-\u202e\u2066-\u2069]+/gu

/** A name or message fit for a log line: one line of printable text, not too long. */
function clean(s: unknown, max: number): string {
  return typeof s === 'string' ? s.slice(0, max * 2).replace(UNPRINTABLE, ' ').trim().slice(0, max) : ''
}

/** A line's detail (a crash's stack, say): the same, but it keeps its line breaks. */
function cleanDetail(s: unknown): string | undefined {
  if (typeof s !== 'string') return undefined
  const text = s
    .slice(0, MAX_DETAIL * 2)
    .split(/\r?\n/)
    .map((l) => l.replace(/\t/g, '    ').replace(UNPRINTABLE, ' ').trimEnd())
    .join('\n')
    .slice(0, MAX_DETAIL)
  return text.trim() ? text : undefined
}

/**
 * The name a device's lines go under: what it calls itself (the name its owner
 * gave it, say "Living room TV"), else the name it signed in under, else its
 * address.
 */
export function deviceLabel(sent: unknown, signedInAs: string | null | undefined, ip: string): string {
  return clean(sent, MAX_NAME) || clean(signedInAs, MAX_NAME) || `Device at ${ip}`
}

/** Who a batch is from: the device that signed in, else the address it came from. */
export function deviceSender(sent: unknown, device: { id: number; name: string } | null | undefined, ip: string): DeviceSender {
  return { key: device ? `device ${device.id}` : `address ${ip}`, label: deviceLabel(sent, device?.name, ip) }
}

/** Lets go of the hours that are over, saying what wasn't kept of any that ran out. */
function endHours(now: number): void {
  for (const [key, b] of budgets) {
    if (now - b.since < HOUR) continue
    budgets.delete(key)
    if (b.dropped) log('warn', 'device', `${b.label} sent more than the log keeps from one device in an hour; ${b.dropped} lines were not kept`, undefined, b.label)
  }
}

/** When a line happened, by the server's clock; now, when it doesn't say or can't be right. */
function lineTime(ts: unknown, skew: number, serverNow: number): Date {
  const at = typeof ts === 'number' ? ts + skew : NaN
  return new Date(at >= serverNow - MAX_AGE_MS && at <= serverNow ? at : serverNow)
}

/** Takes a batch in; says how many lines were kept and how many turned away. */
export function acceptDeviceLines(
  from: DeviceSender,
  batch: DeviceBatch,
  serverNow = Date.now(),
): { accepted: number; dropped: number } {
  const sent = Array.isArray(batch.lines) ? (batch.lines as DeviceLine[]) : []
  const lines = sent.slice(0, MAX_LINES_PER_BATCH)
  const deviceNow = typeof batch.now === 'number' && Number.isFinite(batch.now) ? batch.now : null
  const skew = deviceNow != null && Math.abs(serverNow - deviceNow) > SKEW_IGNORED_MS ? serverNow - deviceNow : 0

  endHours(serverNow)
  let b = budgets.get(from.key)
  if (!b) budgets.set(from.key, (b = { label: from.label, since: serverNow, lines: 0, chars: 0, dropped: 0 }))
  b.label = from.label

  let accepted = 0
  let dropped = sent.length - lines.length
  for (const line of lines) {
    const message = clean(line?.message, MAX_MESSAGE)
    if (!message) continue
    const detail = cleanDetail(line.detail)
    const chars = message.length + (detail?.length ?? 0)
    if (b.lines >= MAX_LINES_PER_HOUR || b.chars + chars > MAX_CHARS_PER_HOUR) {
      dropped++
      continue
    }
    const level: LogLevel = LOG_LEVELS.includes(line.level as LogLevel) ? (line.level as LogLevel) : 'info'
    logAt(lineTime(line.ts, skew, serverNow), level, 'device', message, detail, from.label)
    b.lines++
    b.chars += chars
    accepted++
  }
  b.dropped += dropped
  return { accepted, dropped }
}

/** How many senders are being counted (tests). */
export const countedSenders = () => budgets.size

/** Forget every device's hourly count (tests). */
export function resetDeviceBudgets(): void {
  budgets.clear()
}
