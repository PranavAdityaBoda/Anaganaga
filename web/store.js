// Saves to IndexedDB. If the browser blocks it, data lives until the tab closes.

const memory = new Map()
let saving = true

const db = new Promise((done) => {
  const fail = () => {
    saving = false
    done(null)
  }
  try {
    const open = indexedDB.open('anaganaga', 1)
    open.onupgradeneeded = () => open.result.createObjectStore('data')
    open.onsuccess = () => done(open.result)
    open.onerror = open.onblocked = fail
  } catch {
    fail()
  }
})

async function run(mode, action) {
  const box = await db
  if (!box) return undefined
  return new Promise((done, fail) => {
    const tx = box.transaction('data', mode)
    const request = action(tx.objectStore('data'))
    tx.oncomplete = () => done(request.result)
    tx.onerror = tx.onabort = () => fail(tx.error)
  })
}

export async function get(key) {
  const saved = await run('readonly', (s) => s.get(key))
  return saved ?? memory.get(key)
}

export async function put(key, value) {
  memory.set(key, value)
  await run('readwrite', (s) => s.put(value, key)).catch(() => (saving = false))
}

export async function drop(keys) {
  keys.forEach((key) => memory.delete(key))
  for (const key of keys) await run('readwrite', (s) => s.delete(key)).catch(() => {})
}

export const canSave = async () => {
  await db
  return saving
}
