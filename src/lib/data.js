import { createClient } from '@base44/sdk'
import { actors, catalog } from './catalog'
import {
  transact,
  verifyPayment,
} from '../../base44/functions/marketAction/domain'
export const cloud = !!import.meta.env.VITE_BASE44_APP_ID
export const api = cloud
  ? createClient({
      appId: import.meta.env.VITE_BASE44_APP_ID,
      appBaseUrl: import.meta.env.VITE_BASE44_APP_BASE_URL || undefined,
      requiresAuth: false,
    })
  : null
export const tables = [
  'Product',
  'Order',
  'Conversation',
  'OrderRequest',
  'Notification',
  'Review',
  'Message',
]
const memory = new Map()
export function read(k, fallback) {
  try {
    return JSON.parse(localStorage.getItem('gb2:' + k)) ?? fallback
  } catch {
    return memory.get(k) ?? fallback
  }
}
export function save(k, val) {
  try {
    localStorage.setItem('gb2:' + k, JSON.stringify(val))
  } catch (e) {
    if (e.name === 'QuotaExceededError')
      throw Error('Storage full. Use a smaller image.')
    memory.set(k, val)
  }
}
export const uid = () => crypto.randomUUID()
export const accounts = () => read('accounts', [])
export function session(k, v) {
  try {
    if (v === undefined) return sessionStorage.getItem(k)
    sessionStorage.setItem(k, v)
  } catch {
    if (v === undefined) return memory.get(k)
    memory.set(k, v)
  }
}
export const localUser = () =>
  [...accounts(), ...actors].find((a) => a.id === session('gbAccount')) || null
export const setLocal = (u) => {
  session('gbAccount', u?.id || '')
}
export async function identity() {
  if (!cloud) return localUser()
  return (await api.auth.isAuthenticated()) ? api.auth.me() : null
}
export function localProfile(values) {
  let u = { ...localUser(), ...values }
  save('accounts', [...accounts().filter((a) => a.id !== u.id), u])
  return u
}
export async function digest(password, salt) {
  const text = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw',
    text.encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  )
  return Array.from(
    new Uint8Array(
      await crypto.subtle.deriveBits(
        {
          name: 'PBKDF2',
          salt: text.encode(salt),
          iterations: 600000,
          hash: 'SHA-256',
        },
        key,
        256,
      ),
    ),
  ).join('.')
}
export const empty = () => Object.fromEntries(tables.map((t) => [t, []]))
const localDB = () => read('db', { ...empty(), Product: catalog })
export async function queryAll(user) {
  if (!cloud) {
    const db = localDB()
    return Object.fromEntries(
      tables.map((t) => [
        t,
        db[t].filter(
          (v) =>
            ['Product', 'Review'].includes(t) ||
            (!!user && [v.user_id, v.buyer_id, v.seller_id].includes(user.id)),
        ),
      ]),
    )
  }
  const pairs = await Promise.all(
    tables.map(async (t) => [
      t,
      !user && !['Product', 'Review'].includes(t)
        ? []
        : await api.entities[t].list('-created_date', 1000),
    ]),
  )
  return Object.fromEntries(pairs)
}
export async function invoke(fn, params) {
  const r = await api.functions.invoke(fn, params)
  if (r.data?.error) throw Error(r.data.error)
  return r.data
}
export async function action(user, action, data) {
  if (cloud) {
    if (data.utr) await invoke('verifyPayment', { utr: data.utr })
    return invoke('marketAction', { action, data })
  }
  const run = async () => {
    const db = localDB()
    const store = {
      demo: true,
      get: (t, id) => db[t].find((x) => x.id === id),
      filter: (t, q) =>
        db[t].filter((v) => Object.keys(q).every((k) => v[k] === q[k])),
      create: (t, obj) => {
        const entry = {
          ...obj,
          id: uid(),
          created_date: new Date().toISOString(),
        }
        db[t].unshift(entry)
        return entry
      },
      update: (t, id, patch) => {
        const row = store.get(t, id)
        if (!row) throw Error('Record unavailable.')
        return Object.assign(row, patch)
      },
    }
    if (data.utr) await verifyPayment(store, data.utr)
    const result = await transact(store, user, action, data)
    save('db', db)
    return result
  }
  return navigator.locks ? navigator.locks.request('gb.local', run) : run()
}
