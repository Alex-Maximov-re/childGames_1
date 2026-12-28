export type Painting = { png: string; finished: boolean }
export type Album = Record<string, Painting>

// One record per sheet. Only the paint layer is stored, so outlines stay crisp.
let connection: Promise<IDBDatabase> | undefined
function database() {
  return connection ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('luchik-paint', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('pictures')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

export async function readAlbum(age: string): Promise<Album> {
  const db = await database()
  return new Promise((resolve, reject) => {
    const album: Album = {}
    const prefix = age + ':'
    const tx = db.transaction('pictures')
    const request = tx.objectStore('pictures').openCursor(IDBKeyRange.bound(prefix, prefix + '\uffff'))
    request.onsuccess = () => {
      const cursor = request.result
      if (!cursor) return
      album[String(cursor.key).slice(prefix.length)] = cursor.value
      cursor.continue()
    }
    tx.oncomplete = () => resolve(album)
    tx.onabort = () => reject(tx.error)
  })
}

export async function savePainting(age: string, id: string, painting?: Painting) {
  const db = await database()
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction('pictures', 'readwrite')
    const store = tx.objectStore('pictures')
    const key = age + ':' + id
    if (painting) store.put(painting, key)
    else store.delete(key)
    tx.oncomplete = () => resolve()
    tx.onabort = () => reject(tx.error)
  })
}
