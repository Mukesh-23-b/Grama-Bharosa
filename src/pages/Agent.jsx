import React, { useEffect, useRef, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import {
  Mic,
  Volume2,
  VolumeX,
  Keyboard,
  X,
  Send,
  Square,
  Wifi,
  WifiOff,
  AudioLines,
} from 'lucide-react'
import { useShop } from '../lib/store'
import { invoke, cloud } from '../lib/data'
import { matching, photo, money, categories } from '../lib/catalog'
import { Language, Orb, Brand, useVoice } from '../components/UI'
import { respond } from '../lib/oryn'
const intents = {
  orders: /my orders|track|orders|ఆర్డర్లు|ऑर्डर दिखा|ஆர்டர்கள்/i,
  marketplace: /marketplace|open market|మార్కెట్|बाज़ार/i,
  maps: /near me|nearby|map|దగ్గర|మ్యాప్|नक्शा/i,
  chat: /message|chat|సందేశ|चैट/i,
  wishlist: /wishlist|saved|ఇష్టమైన|पसंद/i,
  seller: /\\bsell\\b|list a product|workshop|అమ్మ|बेचना/i,
}
export default function Agent() {
  const { t, lang, online, products, user, go, add, toast } = useShop(),
    nav = useNavigate()
  const [text, write] = useState(''),
    [audio, sound] = useState(true),
    [mode, type] = useState(true),
    [rows, set] = useState([]),
    [state, setState] = useState('idle')
  const input = useRef(),
    last = useRef()
  const { listening, start } = useVoice((txt) => {
    if (!txt.trim()) return
    ask(txt, true)
  })
  useEffect(() => {
    last.current?.scrollIntoView({ block: 'nearest' })
  }, [rows.length])
  function speak(s) {
    if (!audio || !window.speechSynthesis || !window.SpeechSynthesisUtterance)
      return
    window.speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(s)
    u.lang = /[\u0c00-\u0c7f]/.test(s) ? 'te-IN' : 'en-IN'
    u.onstart = () => setState('speaking')
    u.onend = u.onerror = () => setState('idle')
    window.speechSynthesis.speak(u)
  }
  async function ask(raw, voice = false) {
    const q = raw.trim()
    if (!q || state === 'thinking') return
    window.speechSynthesis?.cancel()
    setState('thinking')
    write('')
    const action = Object.keys(intents).find(
      (k) =>
        intents[k].test(q) ||
        q ===
          t(
            {
              marketplace: 'Marketplace',
              maps: 'Artisan map',
              seller: 'My workshop',
              orders: 'Orders',
              chat: 'Messages',
              wishlist: 'Saved',
            }[k],
          ),
    )
    if (action) {
      go('/' + action)
      return
    }
    if (!cloud || !online || !user) {
      const result = respond(
        products,
        categories.find((c) => q === t(c)) || q,
        rows,
        lang,
      )
      set((old) => [...old, { q, ...result }])
      setState('idle')
      if (voice || !mode) speak(result.reply)
      return
    }
    let list = matching(
        products,
        categories.find((c) => q === t(c)) || q,
      ).slice(0, 5),
      reply,
      n = Number(q.match(/\b(\d{1,2})\b/)?.[1] || 1)
    if (online && cloud && user) {
      try {
        const r = await invoke('gramAgentChat', {
          text: q,
          language: lang,
          history: rows.map(({ q, reply }) => ({ q, reply })),
        })
        if (Object.keys(intents).includes(r.action)) {
          go('/' + r.action)
          return
        }
        list = products.filter((p) => r.products?.includes(p.id))
        reply = r.reply
        n = Math.max(1, Math.min(1000, Math.floor(r.quantity) || 1))
      } catch {
        toast('Using local product search.')
      }
    }
    reply =
      reply ||
      t(
        list.length
          ? 'I found these pieces for you.'
          : 'Try a different craft or place.',
      )
    set((old) => [...old, { q, reply, list, n: n || 1 }])
    setState('idle')
    if (voice || !mode) speak(reply)
  }
  return (
    <div className="agent">
      <div className="wrap navline">
        <Brand />
        <div className="row">
          <Language />
          <button
            aria-label="Toggle speech"
            className="icon"
            onClick={() => {
              setState('idle')
              sound(!audio)
              window.speechSynthesis?.cancel()
            }}
          >
            {audio ? <Volume2 /> : <VolumeX />}
          </button>
          <button
            aria-label="Close Oryn"
            className="icon"
            onClick={() => (window.history.state?.idx ? nav(-1) : go('/'))}
          >
            <X />
          </button>
        </div>
      </div>
      <main className="agentBody">
        <section className="agentHead">
          <div className="online">
            {online ? <Wifi /> : <WifiOff />}
            {online ? 'Online' : 'Offline'} ·{' '}
            {cloud && user && online ? 'AI assistant' : 'Local search'}
          </div>
          <Orb state={listening ? 'listening' : state} />
          <h1>Oryn</h1>
          <p>
            {listening
              ? 'Listening…'
              : state === 'thinking'
                ? 'Searching…'
                : t('What are you looking for?')}
          </p>
        </section>
        {!rows.length && (
          <div className="row wrapRow center">
            {['Pottery', 'Textiles', 'Artisan map', 'Orders', 'Hello Oryn'].map(
              (s) => (
                <button key={s} className="pill" onClick={() => ask(t(s))}>
                  {t(s)}
                </button>
              ),
            )}
          </div>
        )}
        <div className="stack">
          {rows.map((r, i) => (
            <div className="stack" key={i}>
              <b>{r.q}</b>
              <p>{r.reply}</p>
              {r.list.map((p) => (
                <div className="agentResult row" key={p.id}>
                  <img className="thumb" src={photo(p)} alt="" />
                  <Link to={'/product/' + p.id} className="grow">
                    {p.title}
                    <br />
                    {money(p.price)}
                  </Link>
                  <button
                    className="pill"
                    onClick={() => {
                      add(p, r.n)
                    }}
                  >
                    + {r.n}
                  </button>
                </div>
              ))}
            </div>
          ))}
          {rows.at(-1)?.list.length > 0 && (
            <div className="row wrapRow">
              {[
                'Who made it?',
                'How much for two?',
                'Show me something cheaper',
              ].map((x) => (
                <button className="pill" key={x} onClick={() => ask(x)}>
                  {x}
                </button>
              ))}
            </div>
          )}
          <div ref={last} />
        </div>
        <div className="composer">
          <form
            className="row"
            onSubmit={(e) => {
              e.preventDefault()
              ask(text)
            }}
          >
            <button
              className="icon"
              type="button"
              aria-label="Toggle input mode"
              onClick={() => {
                if (listening) start()
                type(!mode)
              }}
            >
              {mode ? <AudioLines /> : <Keyboard />}
            </button>
            {mode ? (
              <>
                <input
                  ref={input}
                  value={text}
                  placeholder={t('Ask Oryn')}
                  onChange={(e) => write(e.target.value)}
                />
                <button className="icon" aria-label="Submit message">
                  <Send />
                </button>
              </>
            ) : (
              <span className="grow">{t('Speak to Oryn')}</span>
            )}
            <button
              type="button"
              className="icon clay"
              aria-label="Microphone"
              onClick={() => {
                setState('idle')
                start()
              }}
            >
              {listening ? <Square /> : <Mic />}
            </button>
          </form>
        </div>
      </main>
    </div>
  )
}
