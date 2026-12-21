import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
} from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useLocation, useNavigate } from 'react-router-dom'
import { translator, languageFonts } from './i18n'
import {
  cloud,
  api,
  identity,
  setLocal,
  action,
  queryAll,
  tables,
  empty,
  read,
  save,
  localProfile,
} from './data'
const Context = createContext(null)
export const useShop = () => useContext(Context)
export function Provider({ children }) {
  const qc = useQueryClient(),
    nav = useNavigate(),
    loc = useLocation()
  const [lang, setLang] = useState(read('lang', 'en')),
    [dark, setDark] = useState(read('dark', false)),
    [panel, setPanel] = useState(''),
    [flash, setFlash] = useState(''),
    [online, setOnline] = useState(navigator.onLine),
    [busy, working] = useState(false)
  const timer = useRef(),
    locked = useRef(false),
    flushing = useRef(false)
  function toast(s) {
    setFlash(s)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setFlash(''), 3500)
  }
  const auth = useQuery({
    queryKey: ['auth'],
    queryFn: identity,
    staleTime: Infinity,
    networkMode: 'always',
  })
  const user = auth.data || null
  const query = useQuery({
    queryKey: ['db', user?.id || 'guest'],
    queryFn: () => queryAll(user),
    networkMode: 'always',
    enabled: !auth.isPending,
  })
  const db = query.data || empty()
  const products = db.Product.filter((p) => !p.hidden)
  const refresh = () => qc.invalidateQueries({ queryKey: ['db'] })
  const key = 'basket:' + (user?.id || 'guest')
  const [basket, setBasket] = useState(read(key, { cart: [], saved: [] }))
  const [queue, setQueue] = useState(read('queue', []))
  const pending = queue.filter((q) => q.owner === user?.id)
  function updateBasket(patch) {
    const v = { ...basket, ...patch }
    save(key, v)
    setBasket(v)
  }
  function quantity(id, n) {
    const next = basket.cart.filter((c) => c.id !== id)
    if (n > 0) next.push({ id, quantity: Math.min(n, 1000) })
    updateBasket({ cart: next })
  }
  const cart = basket.cart
    .map((c) => {
      const p = products.find((p) => p.id === c.id)
      return p && { ...p, quantity: c.quantity }
    })
    .filter(Boolean)
  function add(p, n = 1) {
    quantity(p.id, n + (cart.find((c) => c.id === p.id)?.quantity || 0))
    setPanel('bag')
  }
  function toggle(id) {
    const yes = basket.saved.includes(id)
    updateBasket({
      saved: yes ? basket.saved.filter((x) => x !== id) : [...basket.saved, id],
    })
    toast(yes ? 'Removed from saved crafts' : 'Craft saved')
  }
  function go(path) {
    setPanel('')
    nav(path)
  }
  function signIn(u, path) {
    if (!cloud) setLocal(u)
    if (!user && u && (basket.cart.length || basket.saved.length)) {
      const dest = 'basket:' + u.id,
        previous = read(dest, { cart: [], saved: [] })
      save(dest, {
        cart: [
          ...previous.cart.filter(
            (c) => !basket.cart.some((x) => x.id === c.id),
          ),
          ...basket.cart,
        ],
        saved: [...new Set([...previous.saved, ...basket.saved])],
      })
      save(key, { cart: [], saved: [] })
    }
    qc.setQueryData(['auth'], u)
    go(
      path ||
        (u?.kind === 'artisan'
          ? '/seller'
          : u?.role === 'admin'
            ? '/admin'
            : '/'),
    )
  }
  async function profile(d) {
    const u = cloud ? await api.auth.updateMe(d) : localProfile(d)
    qc.setQueryData(['auth'], { ...user, ...u, ...d })
  }
  async function run(fn) {
    if (locked.current) return
    locked.current = true
    working(true)
    try {
      return await fn()
    } catch (err) {
      toast(err.message || 'Something went wrong. Please retry.')
    } finally {
      locked.current = false
      working(false)
    }
  }
  async function act(type, d = {}, cb) {
    if (!user) {
      go('/login?next=' + encodeURIComponent(loc.pathname))
      return
    }
    return run(async () => {
      const result = await action(user, type, d)
      await refresh()
      await cb?.(result)
      return result
    })
  }
  function enqueue(msg) {
    const q = [...read('queue', []), { ...msg, owner: user.id }]
    save('queue', q)
    setQueue(q)
  }
  async function flush() {
    if (!online || flushing.current || !pending.length) return
    flushing.current = true
    try {
      while (navigator.onLine) {
        const q = read('queue', []).find((m) => m.owner === user.id)
        if (!q) break
        await action(user, 'message', q)
        const rest = read('queue', []).filter(
          (m) => m.client_id !== q.client_id,
        )
        save('queue', rest)
        setQueue(rest)
      }
    } catch {
      toast('Message queued. Reconnect or retry.')
    } finally {
      flushing.current = false
      refresh()
    }
  }
  useEffect(() => {
    flush()
  }, [online, user?.id, queue])
  useEffect(() => {
    setBasket(read(key, { cart: [], saved: [] }))
  }, [key])
  useEffect(() => {
    languageFonts(lang)
    save('lang', lang)
  }, [lang])
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    save('dark', dark)
  }, [dark])
  useEffect(() => {
    window.scrollTo(0, 0)
    setPanel('')
  }, [loc.pathname])
  useEffect(() => {
    const network = () => setOnline(navigator.onLine),
      sync = () => {
        refresh()
        setQueue(read('queue', []))
        setBasket(read(key, { cart: [], saved: [] }))
      }
    window.addEventListener('online', network)
    window.addEventListener('offline', network)
    window.addEventListener('storage', sync)
    const subs = cloud
      ? tables
          .filter((t) => user || ['Product', 'Review'].includes(t))
          .map((t) => api.entities[t].subscribe(refresh))
      : []
    return () => {
      window.removeEventListener('online', network)
      window.removeEventListener('offline', network)
      window.removeEventListener('storage', sync)
      subs.forEach((u) => u?.())
    }
  }, [key])
  const ctx = {
    t: translator(lang),
    lang,
    setLang,
    dark,
    setDark,
    online,
    user,
    db,
    products,
    cart,
    total: cart.reduce((s, p) => s + p.price * p.quantity, 0),
    saved: basket.saved,
    toggle,
    quantity,
    add,
    clearCart: () => updateBasket({ cart: [] }),
    panel,
    setPanel,
    go,
    signIn,
    profile,
    run,
    act,
    toast,
    refresh,
    enqueue,
    flush,
    pending,
    busy,
    loading: query.isPending,
    logout: () => {
      if (cloud) api.auth.logout(location.href.split('#')[0])
      else signIn(null, '/')
    },
  }
  return (
    <Context.Provider value={ctx}>
      {auth.isPending ? (
        <div className="loader" />
      ) : auth.isError || query.isError ? (
        <main className="wrap page">
          <h1>Couldn’t load your market</h1>
          <p>Check your connection and account settings.</p>
          <button
            className="btn"
            onClick={() => {
              auth.refetch()
              refresh()
            }}
          >
            Try again
          </button>
        </main>
      ) : (
        children
      )}
      {flash && (
        <div role="status" className="toast">
          {flash}
        </div>
      )}
    </Context.Provider>
  )
}
