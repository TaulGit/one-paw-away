import test from 'node:test'
import assert from 'node:assert/strict'
import { Platform, makeTicket, placement, parseInvite } from '../src/platform.js'
import { fresh, restore, nextStage } from '../src/progress.js'
import { dayCode } from '../src/session.js'
import { levels } from '../src/levels.js'
import { readFile } from 'node:fs/promises'
import { helpCopy } from '../src/screens.js'

const next = () => new Promise((resolve) => setImmediate(resolve))
const deferred = () => {
  let resume
  const promise = new Promise((r) => {
    resume = r
  })
  return { resume, promise }
}
globalThis.GameSDK = { isPlatformSDKError: (e) => !!e.code }
function make() {
  const calls = []
  const client = new Platform()
  client.sdk = {
    context: { user: { id: 1 } },
    storage: {
      get: async () => ({ value: null, version: 0 }),
      set: async (input) => {
        calls.push(input)
        return { ok: true, version: 1 }
      },
    },
    share: { getEntry: async () => null },
    leaderboard: {},
  }
  client.user = 1
  return { client, calls, sdk: client.sdk }
}
test('failed read cannot write over cloud and retry merges better flights and changed settings', async () => {
  const { client, calls, sdk } = make()
  sdk.storage.get = async () => {
    throw { code: 'STORAGE_READ_UNAVAILABLE' }
  }
  await client.read()
  assert.equal(client.state, 'readError')
  client.profile.settings.music = false
  client.profile.records[0] = { stars: 1, tick: 215 }
  client.save('music')
  await next()
  assert.equal(calls.length, 0)
  const updated = fresh()
  updated.records[0] = { stars: 3, move: levels[0].move, tick: 215 }
  updated.settings.sound = false
  sdk.storage.get = async () => ({ value: updated })
  await client.retry()
  await next()
  assert.equal(client.state, 'saved')
  assert.equal(calls[0].value.records[0].stars, 3)
  assert.equal(calls[0].value.settings.music, false)
  assert.equal(calls[0].value.settings.sound, false)
  assert.equal(calls[0].scope, 'user')
  assert.equal(calls[0].saveMeta.progress, '1/32 关 · 3/96 星')
})
test('future saves and malformed records are not replaced with defaults', async () => {
  const { client, calls, sdk } = make()
  sdk.storage.get = async () => ({ value: { version: 8 } })
  await client.read()
  assert.equal(client.state, 'incompatible')
  client.save('music')
  assert.equal(calls.length, 0)
  assert.throws(() => restore({ version: 1, records: { 0: { stars: 8 } } }))
  assert.equal(nextStage(restore({ version: 1, records: { 0: { stars: 2, move: [0] } } })), 1)
})
test('coalesces overlapping saves and failed write retries only after a new event', async () => {
  const { client, sdk } = make(),
    log = []
  const gate = deferred()
  await client.read()
  sdk.storage.set = async (input) => {
    log.push(input)
    if (log.length === 1) return gate.promise
    if (log.length === 2) throw { code: 'STORAGE_RATE_LIMITED' }
    return { ok: true, version: 8 }
  }
  client.save('slow')
  client.profile.settings.slow = true
  for (let i = 0; i < 20; i++) client.save('slow')
  assert.equal(log.length, 1)
  gate.resume({ ok: true, version: 2 })
  await next()
  assert.equal(log.length, 2)
  assert.equal(log[0].value.settings.slow, false)
  assert.equal(log[1].value.settings.slow, true)
  assert.equal(client.state, 'writeError')
  await client.retry()
  assert.equal(log.length, 3)
  assert.equal(client.state, 'saved')
})
test('a late response from account A does not change account B', async () => {
  const { client, sdk, calls } = make()
  const gate = deferred()
  sdk.storage.get = async () => gate.promise
  const old = client.read()
  client.profile.settings.sound = false
  client.save('sound')
  sdk.storage.get = async () => ({ value: null })
  sdk.context.user = { id: 2 }
  client.identity()
  gate.resume({ value: { ...fresh(), records: { 0: { stars: 3 } } } })
  await old
  await next()
  assert.deepEqual(client.profile, fresh())
  assert.equal(calls.length, 0)
})
test('only explicit submission, stable request on permission/network retry, receipt closes the ticket', async () => {
  const { client, sdk } = make()
  const log = []
  sdk.leaderboard.submit = async (payload) => {
    log.push(payload)
    if (log.length === 1) throw { code: 'PERMISSION_DENIED' }
    if (log.length === 2) throw Error('network')
    return { status: 'PROCESSED', replayUntil: 70, reuseAfter: 90 }
  }
  const run = { done: true, day: dayCode(), score: 2000 }
  const ticket = makeTicket(run)
  assert.notEqual(ticket.id, makeTicket(run).id)
  assert.throws(() => makeTicket({ done: false }))
  assert.match(await client.submit(ticket), /授权/)
  assert.match(await client.submit(ticket), /再试/)
  await Promise.all([client.submit(ticket), client.submit(ticket)])
  await client.submit(ticket)
  assert.equal(log.length, 3)
  assert.deepEqual(log[0], log[1])
  assert.deepEqual(log[1], log[2])
  assert.deepEqual(ticket.receipt, { replayUntil: 70, reuseAfter: 90 })
  const other = makeTicket(run)
  sdk.leaderboard.submit = async () => {
    throw { code: 'LEADERBOARD_MATERIALIZATION_PENDING' }
  }
  assert.match(await client.submit(other), /计算/)
  assert.equal(other.locked, true)
})
test('read-only board states, no self-rewards, bad entry fallback, logged-out share gate', async () => {
  const { client, sdk } = make()
  const mine = { valueState: 'AVAILABLE', member: { value: 123 }, projection: { status: 'PENDING' } }
  assert.match(placement(mine), /计算/)
  mine.projection = { status: 'READY', value: { rank: null } }
  assert.match(placement(mine), /之外/)
  mine.projection.value.rank = 2
  assert.match(placement(mine), /第 2 名/)
  sdk.leaderboard.getMyValue = async () => mine
  for (const status of ['DELAYED', 'EMPTY', 'READY']) {
    sdk.leaderboard.getTop = async () => ({ projection: { status, retryAfter: 2500 }, items: [] })
    assert.equal((await client.board()).status, status)
  }
  assert.equal(parseInvite(null), null)
  assert.equal(parseInvite({ isSelf: true, status: 'valid' }), null)
  for (const status of ['expired', 'invalid']) assert.ok(parseInvite({ status }).invalid)
  assert.ok(parseInvite({ status: 'valid', sharer: null }).invalid)
  assert.ok(
    parseInvite({ status: 'valid', sharer: {}, payload: { scene: 'nine-leaps', day: dayCode() } }).today
  )
  sdk.context.user = null
  assert.match((await client.inviteFriend()).error, /登录/)
  sdk.context.user = { id: 1 }
  let sent = 0
  sdk.share.create = async ({ payload }) => {
    assert.ok(Buffer.byteLength(JSON.stringify(payload)) < 4096)
    sent++
    return { shareUrl: 'https://example.org/' }
  }
  await client.inviteFriend()
  await client.inviteFriend()
  assert.equal(sent, 1)
})
test('manifest, player instructions and opt-in board definition match', async () => {
  const manifest = JSON.parse(await readFile('star-letter.json', 'utf8'))
  assert.equal(manifest.description, helpCopy.about)
  assert.equal(manifest.controls, helpCopy.controls)
  assert.deepEqual(
    manifest.capabilityDeclaration,
    JSON.parse(await readFile('platform/capabilities.json', 'utf8'))
  )
  assert.deepEqual(manifest.capabilityDeclaration.capabilities.leaderboard.boards, ['nine_leaps'])
  const rule = JSON.parse(await readFile('platform/board.json', 'utf8'))
  assert.equal(rule.reducer, 'MAX')
  assert.deepEqual(rule.selectedViewCodes, ['daily'])
  assert.ok(rule.inputBounds.max >= 9 * 2900)
})
