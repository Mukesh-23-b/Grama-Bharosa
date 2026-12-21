import React, { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import * as Dialog from '@radix-ui/react-dialog'
import {
  Globe2,
  ChevronDown,
  Minus,
  Plus,
  X,
  Heart,
  Star,
  Mic,
  Square,
  ShoppingBag,
  MapPin,
  Search,
} from 'lucide-react'
import { useShop } from '../lib/store'
import { languages } from '../lib/i18n'
import { photo, money } from '../lib/catalog'
export function Motif({ large = false }) {
  return (
    <svg
      className={large ? 'mandala' : 'mark'}
      viewBox="-50 -50 100 100"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
    >
      {Array.from({ length: large ? 32 : 12 }, (_, i) => (
        <g key={i} transform={'rotate(' + i * (large ? 11.25 : 30) + ')'}>
          <path
            d={
              large
                ? 'M0 0 Q-8 -25 0 -41 Q8 -25 0 0 M0 -22 Q-6 -36 0 -46 Q6 -36 0 -22'
                : 'M0 -9 Q-13 -23 0 -41 Q13 -23 0 -9Z'
            }
            strokeWidth={large ? 0.15 : 3.2}
          />
          <circle
            cy="-46.5"
            r={large ? 0.45 : 2.6}
            fill="currentColor"
            stroke="none"
          />
        </g>
      ))}
      {large ? (
        [15, 21, 29, 30, 38, 43, 47, 49].map((r) => (
          <circle
            key={r}
            r={r}
            strokeWidth=".15"
            strokeDasharray={r % 2 ? '.2 .45' : 'none'}
          />
        ))
      ) : (
        <circle r="8" fill="currentColor" />
      )}
    </svg>
  )
}
export const Brand = () => (
  <Link to="/" className="brand">
    <Motif />
    Grama Bharosa
  </Link>
)
export function Orb({ state = 'idle' }) {
  return (
    <span className={'orb ' + state}>
      <i />
      <i />
      <i />
      <i />
      <i />
    </span>
  )
}
export function Language() {
  const { lang, setLang } = useShop()
  return (
    <label className="language">
      <Globe2 size={18} />
      {lang.toUpperCase()}
      <ChevronDown size={14} />
      <select
        aria-label="Language"
        value={lang}
        onChange={(e) => setLang(e.target.value)}
      >
        {Object.entries(languages).map(([k, v]) => (
          <option key={k} value={k}>
            {v[0]}
          </option>
        ))}
      </select>
    </label>
  )
}
export function Modal({ title, children, close, drawer = false }) {
  return (
    <Dialog.Root open onOpenChange={(v) => !v && close()}>
      <Dialog.Portal>
        <Dialog.Overlay className="veil" />
        <Dialog.Content
          aria-describedby={undefined}
          className={'modal ' + (drawer ? 'drawer' : '')}
        >
          <div className="row spread">
            <Dialog.Title>{title}</Dialog.Title>
            <Dialog.Close className="icon" aria-label="Close">
              <X />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
export const Intro = ({ title, eyebrow, children }) => (
  <div className="intro row spread">
    <div>
      {eyebrow && <div className="kicker">{eyebrow}</div>}
      <h1>{title}</h1>
    </div>
    {children}
  </div>
)
export function Empty({ title, children }) {
  const { t } = useShop()
  return (
    <div className="empty">
      <Motif />
      <h2>{title}</h2>
      {children || (
        <Link className="link" to="/marketplace">
          {t('Explore marketplace')}
        </Link>
      )}
    </div>
  )
}
export function Input({ label, ...props }) {
  return (
    <label className="field">
      {label}
      <input required {...props} />
    </label>
  )
}
export const Select = ({ label, options, ...props }) => (
  <label className="field">
    {label}
    <select {...props}>
      {options.map((o) => (
        <option key={o}>{o}</option>
      ))}
    </select>
  </label>
)
export const SearchBox = ({ value, onChange, placeholder }) => (
  <label className="search">
    <Search size={20} />
    <input
      aria-label={placeholder}
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
    {value && (
      <button aria-label="Clear search" onClick={() => onChange('')}>
        <X size={18} />
      </button>
    )}
  </label>
)
export function Stepper({ value, set }) {
  return (
    <div className="stepper">
      <button
        aria-label="Decrease quantity"
        disabled={value <= 1}
        onClick={() => set(value - 1)}
      >
        <Minus size={16} />
      </button>
      <span>{value}</span>
      <button
        aria-label="Increase quantity"
        disabled={value >= 1000}
        onClick={() => set(value + 1)}
      >
        <Plus size={16} />
      </button>
    </div>
  )
}
export function Like({ p }) {
  const { saved, toggle } = useShop(),
    checked = saved.includes(p.id)
  return (
    <button
      className="icon like"
      aria-label={checked ? 'Remove from saved' : 'Save craft'}
      aria-pressed={checked}
      onClick={() => toggle(p.id)}
    >
      <Heart size={19} fill={checked ? 'currentColor' : 'none'} />
    </button>
  )
}
export function Rating({ p }) {
  const { db } = useShop()
  const reviews = db.Review.filter((x) => x.product_id === p.id)
  const n = reviews.length
    ? reviews.reduce((s, v) => s + v.rating, 0) / reviews.length
    : p.rating
  return n ? (
    <span className="rating">
      <Star size={15} fill="currentColor" />
      {n.toFixed(1)}
    </span>
  ) : (
    <small>New</small>
  )
}
export function ProductCard({ p }) {
  return (
    <article className="product">
      <Link to={'/product/' + p.id}>
        <div className="cover">
          <img loading="lazy" src={photo(p)} alt={p.title} />
        </div>
        <div className="row spread meta">
          <span className="row">
            <MapPin size={14} />
            {p.village}
          </span>
          <Rating p={p} />
        </div>
        <h3>{p.title}</h3>
        <div className="row spread">
          <span className="cost">{money(p.price)}</span>
          <small>{p.artisan_name}</small>
        </div>
      </Link>
      <Like p={p} />
    </article>
  )
}
export function Grid({ items }) {
  const { loading } = useShop()
  return (
    <div className="products">
      {loading
        ? [0, 1, 2, 3].map((i) => <div key={i} className="skeleton" />)
        : items.map((p) => <ProductCard key={p.id} p={p} />)}
    </div>
  )
}
export function Bag() {
  const { cart, total, quantity, go, setPanel, t } = useShop()
  return (
    <Modal title={t('Your bag')} drawer close={() => setPanel('')}>
      {cart.length ? (
        <>
          <div className="stack grow">
            {cart.map((p) => (
              <div className="row item" key={p.id}>
                <img className="thumb" src={photo(p)} alt="" />
                <div className="grow">
                  <Link
                    className="strong"
                    to={'/product/' + p.id}
                    onClick={() => setPanel('')}
                  >
                    {p.title}
                  </Link>
                  <p>{money(p.price * p.quantity)}</p>
                  <Stepper value={p.quantity} set={(n) => quantity(p.id, n)} />
                </div>
                <button
                  className="icon"
                  aria-label="Remove item"
                  onClick={() => quantity(p.id, 0)}
                >
                  <X size={18} />
                </button>
              </div>
            ))}
          </div>
          <div className="row spread">
            <h3>{t('Total')}</h3>
            <h3>{money(total)}</h3>
          </div>
          <button className="btn" onClick={() => go('/checkout')}>
            <ShoppingBag />
            {t('Checkout')}
          </button>
        </>
      ) : (
        <Empty title={t('Your bag is empty')}>
          <button className="link" onClick={() => go('/marketplace')}>
            {t('Explore marketplace')}
          </button>
        </Empty>
      )}
    </Modal>
  )
}
export function useVoice(callback) {
  const { lang, toast } = useShop(),
    rec = useRef(),
    [listening, setListening] = useState(false)
  useEffect(
    () => () => {
      rec.current?.abort()
      window.speechSynthesis?.cancel()
    },
    [lang],
  )
  function start() {
    if (listening) {
      rec.current?.stop()
      return
    }
    window.speechSynthesis?.cancel()
    const Rec = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!Rec) {
      toast('Voice input requires a supported browser. You can type instead.')
      return
    }
    try {
      const r = (rec.current = new Rec())
      r.lang = lang + '-IN'
      r.onresult = (e) => callback(e.results[0][0].transcript)
      r.onend = () => setListening(false)
      r.onerror = () => {
        setListening(false)
        toast('Check your microphone permission, or type instead.')
      }
      r.start()
      setListening(true)
    } catch {
      setListening(false)
      toast('Voice input is unavailable. You can type instead.')
    }
  }
  return { start, listening }
}
export function Voice({ set }) {
  const { start, listening } = useVoice(set)
  return (
    <button
      type="button"
      className="icon soft"
      aria-label="Speak"
      onClick={start}
    >
      {listening ? <Square /> : <Mic />}
    </button>
  )
}
