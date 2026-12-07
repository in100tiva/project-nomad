import { test } from 'node:test'
import assert from 'node:assert/strict'

import { bearerAuthHeaders, resolveRemoteApiKey } from '../../app/utils/remote_ai_auth.js'

test('a stored key becomes a bearer header', () => {
  assert.deepEqual(bearerAuthHeaders('sk-abc123'), { Authorization: 'Bearer sk-abc123' })
  // Pasted keys often carry a trailing newline or space.
  assert.deepEqual(bearerAuthHeaders('  sk-abc123\n'), { Authorization: 'Bearer sk-abc123' })
})

test('no key means no header at all', () => {
  // A keyless server (plain Ollama, LM Studio) must not receive an empty or
  // "Bearer undefined" Authorization header.
  for (const k of [null, undefined, '', '   ']) {
    assert.deepEqual(bearerAuthHeaders(k), {}, JSON.stringify(k))
  }
})

test('a newly submitted key always wins', () => {
  assert.equal(
    resolveRemoteApiKey({ submitted: 'new-key', stored: 'old-key', urlChanged: false }),
    'new-key'
  )
  assert.equal(
    resolveRemoteApiKey({ submitted: ' new-key ', stored: 'old-key', urlChanged: true }),
    'new-key'
  )
  assert.equal(
    resolveRemoteApiKey({ submitted: 'new-key', stored: null, urlChanged: true }),
    'new-key'
  )
})

test('a blank submission keeps the stored key for the same server', () => {
  // The stored key is never sent to the browser, so the form field is blank
  // whenever the user re-saves without retyping it.
  for (const submitted of ['', '   ', null, undefined]) {
    assert.equal(
      resolveRemoteApiKey({ submitted, stored: 'old-key', urlChanged: false }),
      'old-key',
      JSON.stringify(submitted)
    )
  }
})

test('a stored key is never carried over to a different server', () => {
  // Pointing NOMAD at a new URL without a new key must drop the old key rather
  // than send one server's secret to another.
  for (const submitted of ['', null, undefined]) {
    assert.equal(
      resolveRemoteApiKey({ submitted, stored: 'old-key', urlChanged: true }),
      null,
      JSON.stringify(submitted)
    )
  }
})

test('nothing submitted and nothing stored is no key', () => {
  assert.equal(resolveRemoteApiKey({ submitted: '', stored: null, urlChanged: false }), null)
  assert.equal(resolveRemoteApiKey({ submitted: undefined, stored: '  ', urlChanged: false }), null)
})
