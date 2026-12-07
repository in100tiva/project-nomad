/**
 * Auth for a remote AI server that requires an API key.
 *
 * The Remote Connection setting targets servers on the user's own network.
 * Most of those are keyless, but not all: Open WebUI, llama.cpp started with
 * `--api-key`, and LAN routers that track which app is calling all reject a
 * request without `Authorization: Bearer <key>` (#1434).
 *
 * Kept free of imports so it can be unit tested without a booted app. Callers
 * read the key from KVStore (`ai.remoteOllamaApiKey`) themselves.
 */

/** HTTP statuses a server answers with when the key is missing or wrong. */
export const AUTH_REJECTED_STATUSES: readonly number[] = [401, 403]

/**
 * The headers to add to a request for the remote server: a bearer token when a
 * key is stored, nothing otherwise. Always returns an object so it can be
 * spread into an existing header bag.
 */
export function bearerAuthHeaders(apiKey: string | null | undefined): Record<string, string> {
  const key = typeof apiKey === 'string' ? apiKey.trim() : ''
  return key ? { Authorization: `Bearer ${key}` } : {}
}

/**
 * Which key a "Save & Test" should use and store.
 *
 * The stored key is never sent back to the browser, so the form field is blank
 * when a key exists and a blank submission means "keep what is stored". A key
 * is only kept for the server it was entered for: if the URL changed and no new
 * key came with it, the old one is dropped rather than sent to a different host.
 *
 * `submitted` is undefined when the caller did not include the field at all
 * (Easy Setup, older clients), which is treated the same as blank.
 */
export function resolveRemoteApiKey(params: {
  submitted: string | null | undefined
  stored: string | null | undefined
  urlChanged: boolean
}): string | null {
  const submitted = typeof params.submitted === 'string' ? params.submitted.trim() : ''
  if (submitted) return submitted
  if (params.urlChanged) return null
  const stored = typeof params.stored === 'string' ? params.stored.trim() : ''
  return stored || null
}
