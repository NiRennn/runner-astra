import { parseBrand, type BrandConfig } from '../brands/schema'
const db = new Promise<IDBDatabase>((resolve, reject) => {
  const request = indexedDB.open('rail-studio', 1)
  request.onupgradeneeded = () => request.result.createObjectStore('drafts')
  request.onsuccess = () => resolve(request.result)
  request.onerror = () => reject(request.error)
})
export async function readDraft(id: string) {
  const storage = await db
  const value = await new Promise<unknown>((resolve, reject) => {
    const request = storage.transaction('drafts').objectStore('drafts').get(id)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
  return value ? parseBrand(value) : null
}
export async function saveDraft(id: string, brand: BrandConfig) {
  const storage = await db
  await new Promise<void>((resolve, reject) => {
    const tx = storage.transaction('drafts', 'readwrite')
    tx.oncomplete = () => resolve()
    tx.onabort = () => reject(tx.error)
    tx.objectStore('drafts').put(brand, id)
  })
}
export async function projectCodes() {
  const storage = await db
  return new Promise<string[]>((resolve, reject) => {
    const request = storage.transaction('drafts').objectStore('drafts').getAllKeys()
    request.onsuccess = () =>
      resolve(request.result.map(String).filter((key) => key.startsWith('local-')))
    request.onerror = () => reject(request.error)
  })
}
