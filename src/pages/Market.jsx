import React, { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import {
  MapPin,
  Share2,
  ShoppingBag,
  MessageCircle,
  Heart,
  PackagePlus,
  ZoomIn,
} from 'lucide-react'
import { useShop } from '../lib/store'
import { categories, photo, money, matching } from '../lib/catalog'
import {
  Orb,
  Grid,
  Intro,
  Empty,
  SearchBox,
  Like,
  Rating,
  Stepper,
  Input,
  Modal,
  Voice,
} from '../components/UI'
export function Market({ savedOnly = false }) {
  const { products, saved, t, loading } = useShop()
  const [params, set] = useSearchParams(),
    q = params.get('q') || '',
    cat = params.get('cat') || 'All',
    sort = params.get('sort') || 'Featured'
  function change(k, v) {
    const p = new URLSearchParams(params)
    if (v) p.set(k, v)
    else p.delete(k)
    set(p, { replace: true })
  }
  let list = products.filter(
    (p) =>
      (!savedOnly || saved.includes(p.id)) &&
      (cat === 'All' || p.category === cat),
  )
  if (q.trim())
    list =
      q.trim().length < 3
        ? list.filter((p) => p.title.toLowerCase().includes(q.toLowerCase()))
        : matching(list, q)
  if (sort === 'Price low to high') list.sort((a, b) => a.price - b.price)
  if (sort === 'Price high to low') list.sort((a, b) => b.price - a.price)
  if (sort === 'Top rated')
    list.sort((a, b) => (b.rating || 0) - (a.rating || 0))
  const placeholder = t('Search crafts, artisans or places')
  return (
    <main className="page wrap">
      <Intro
        title={t(savedOnly ? 'Saved' : 'Marketplace')}
        eyebrow="Grama Bharosa"
      >
        <Link className="link" to={savedOnly ? '/marketplace' : '/wishlist'}>
          {!savedOnly && <Heart size={17} />}
          {t(savedOnly ? 'Marketplace' : 'Saved')}
          {!savedOnly ? ' (' + saved.length + ')' : ''}
        </Link>
      </Intro>
      <div className="row filters">
        <SearchBox
          placeholder={placeholder}
          value={q}
          onChange={(v) => change('q', v)}
        />
        <Voice set={(v) => change('q', v)} />
        <select
          aria-label="Sort products"
          value={sort}
          onChange={(e) => change('sort', e.target.value)}
        >
          {[
            'Featured',
            'Price low to high',
            'Price high to low',
            'Top rated',
          ].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </div>
      <div className="chips">
        {[
          'All',
          ...categories,
          ...(products.some((p) => !categories.includes(p.category))
            ? ['Other']
            : []),
        ].map((c) => (
          <button
            key={c}
            className={'pill ' + (cat === c ? 'active' : '')}
            onClick={() => change('cat', c)}
          >
            {t(c)}
          </button>
        ))}
      </div>
      {list.length || loading ? (
        <Grid items={list} />
      ) : (
        <Empty
          title={
            savedOnly && !saved.length
              ? 'No saved crafts yet'
              : t('Try a different craft or place.')
          }
        >
          {q || cat !== 'All' ? (
            <button className="link" onClick={() => set({})}>
              Clear filters
            </button>
          ) : null}
        </Empty>
      )}
    </main>
  )
}
export function Product() {
  const { id } = useParams(),
    { user, products, db, t, add, act, go, toast, busy, loading } = useShop()
  const p = products.find((x) => x.id === id)
  const [qty, num] = useState(1),
    [dialog, set] = useState(''),
    [frame, show] = useState(0),
    [share, link] = useState('')
  if (!p)
    return loading ? (
      <div className="loader" />
    ) : (
      <Empty title="This craft is unavailable" />
    )
  const frames = [photo(p), ...(p.gallery || [])],
    reviews = db.Review.filter((r) => r.product_id === p.id)
  const mine = user?.id === p.seller_id
  function open(type) {
    if (!user) return go('/login?next=/product/' + p.id)
    set(type)
  }
  async function shareLink() {
    const url = location.href
    if (location.protocol === 'file:') {
      link(
        p.title +
          ' · ' +
          p.artisan_name +
          ' · ' +
          money(p.price) +
          ' · Grama Bharosa (local preview)',
      )
      set('share')
      return
    }
    try {
      if (navigator.share) await navigator.share({ title: p.title, url })
      else {
        await navigator.clipboard.writeText(url)
        toast('Link copied')
      }
    } catch (e) {
      if (e.name !== 'AbortError') {
        link(url)
        set('share')
      }
    }
  }
  function submit(e) {
    e.preventDefault()
    const data = Object.fromEntries(new FormData(e.target))
    act(dialog, { ...data, id }, () => {
      toast(dialog === 'review' ? 'Review added' : 'Your request was sent')
      set('')
    })
  }
  return (
    <main className="page wrap">
      <div className="crumb">
        <Link to="/marketplace">{t('Marketplace')}</Link> / {t(p.category)}
      </div>
      <div className="detail">
        <div>
          <button className="bigPhoto" onClick={() => set('zoom')}>
            <img alt={p.title} src={frames[frame]} />
            <span>
              <ZoomIn />
            </span>
          </button>
          {frames.length > 1 && (
            <div className="row">
              {frames.map((url, i) => (
                <button key={i} onClick={() => show(i)}>
                  <img src={url} alt={'View ' + (i + 1)} className="thumb" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="stack">
          <div className="row spread">
            <span className="kicker">{t(p.category)}</span>
            <div className="row">
              <Rating p={p} />
              <Like p={p} />
              <button className="icon" aria-label="Share" onClick={shareLink}>
                <Share2 size={19} />
              </button>
            </div>
          </div>
          <h1>{p.title}</h1>
          <div className="row meta">
            <MapPin size={16} />
            {p.artisan_name} · {p.village}, {p.state}
          </div>
          <div>
            <h2 className="cost">{money(p.price)}</h2>
            {p.reference && (
              <small>Market comparison · {money(p.reference)} (sample)</small>
            )}
          </div>
          <p>{p.description}</p>
          <div>
            <b>Material</b> · {p.material}
          </div>
          <span className="hint row">
            <Orb />
            Oryn artisan price ·{' '}
            {p.price_suggested_min
              ? money(p.price_suggested_min) +
                ' to ' +
                money(p.price_suggested_max)
              : 'Set directly by the maker'}
          </span>
          {!mine ? (
            <>
              <div className="row spread">
                <b>{t('Quantity')}</b>
                <Stepper value={qty} set={num} />
              </div>
              <button className="btn" onClick={() => add(p, qty)}>
                <ShoppingBag />
                {t('Add to bag')} · {money(p.price * qty)}
              </button>
              <div className="row wrapRow">
                <button
                  className="btn outline grow"
                  onClick={() =>
                    act('chat', { id }, (c) => go('/chat/' + c.id))
                  }
                >
                  <MessageCircle />
                  {t('Chat with artisan')}
                </button>
                <button
                  className="btn outline grow"
                  onClick={() => open('request')}
                >
                  <PackagePlus />
                  {t('Custom order')}
                </button>
              </div>
            </>
          ) : (
            <Link className="btn" to="/seller">
              {t('My workshop')}
            </Link>
          )}
        </div>
      </div>
      <div className="split below">
        <section className="stack">
          <h2>Meet {p.artisan_name}</h2>
          <p>{p.story || 'Made in ' + p.village + ', ' + p.state + '.'}</p>
          <Link
            className="link"
            to={'/maps?q=' + encodeURIComponent(p.village)}
          >
            {t('Artisan map')}
          </Link>
        </section>
        <section className="stack">
          <div className="row spread">
            <h2>Reviews ({reviews.length})</h2>
            {!mine && (
              <button className="link" onClick={() => open('review')}>
                {t('Write a review')}
              </button>
            )}
          </div>
          {reviews.length ? (
            reviews.map((r) => (
              <div key={r.id} className="box">
                <b>
                  {r.buyer_name} · {r.rating}/5 · {r.title}
                </b>
                <p>{r.body}</p>
              </div>
            ))
          ) : (
            <p>No written reviews yet.</p>
          )}
        </section>
      </div>
      {dialog && (
        <Modal
          title={
            {
              review: 'Write a review',
              request: 'Custom order request',
              zoom: p.title,
              share: 'Share this craft',
            }[dialog]
          }
          close={() => set('')}
        >
          {dialog === 'zoom' ? (
            <img src={frames[frame]} alt={p.title} />
          ) : dialog === 'share' ? (
            <input readOnly value={share} onFocus={(e) => e.target.select()} />
          ) : (
            <form className="stack" onSubmit={submit}>
              {dialog === 'request' ? (
                <>
                  <p>
                    {p.title} · {p.artisan_name}
                  </p>
                  <div className="formgrid">
                    <Input
                      label={t('Quantity')}
                      type="number"
                      min="1"
                      defaultValue={qty}
                      name="quantity"
                    />
                    <Input
                      label="Budget (₹)"
                      type="number"
                      min="1"
                      name="budget"
                    />
                    <Input
                      label="Needed by"
                      type="date"
                      min={new Date().toISOString().slice(0, 10)}
                      name="deadline"
                    />
                    <Input label="Delivery town" name="delivery_location" />
                    {[
                      'Color',
                      'Size',
                      'Material',
                      'Logo',
                      'Packaging',
                      'Special instructions',
                    ].map((k) => (
                      <Input
                        key={k}
                        required={false}
                        label={k}
                        name={k.toLowerCase().replace(' ', '_')}
                      />
                    ))}
                  </div>
                  <textarea
                    name="customization"
                    placeholder="How should the maker customise this?"
                    required
                  />
                </>
              ) : (
                <>
                  <Input label="Review title" name="title" />
                  <div className="formgrid">
                    {[
                      'Rating',
                      'Quality',
                      'Packaging',
                      'Authenticity',
                      'Delivery',
                    ].map((k) => (
                      <label key={k}>
                        {k}
                        <select name={k.toLowerCase()}>
                          {[5, 4, 3, 2, 1].map((i) => (
                            <option key={i} value={i}>
                              {i} / 5
                            </option>
                          ))}
                        </select>
                      </label>
                    ))}
                  </div>
                  <textarea
                    required
                    name="body"
                    placeholder="Tell us about the craft"
                  />
                </>
              )}
              <button disabled={busy} className="btn">
                {dialog === 'review' ? 'Publish review' : 'Send request'}
              </button>
            </form>
          )}
        </Modal>
      )}
    </main>
  )
}
