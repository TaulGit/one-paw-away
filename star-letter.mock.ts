// Only available through star-letter dev. The host supplies its built-in mock leaderboard.
const store = new Map()
export default {
  'storage.get': async ({ key }) => store.get(key) || { value: null, version: 0 },
  'storage.set': async ({ key, value }) => {
    const version = (store.get(key)?.version || 0) + 1
    store.set(key, { value, version })
    return { ok: true, version }
  },
}
