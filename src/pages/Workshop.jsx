import React, { useEffect, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet'
import MarkerClusterGroup from 'react-leaflet-cluster'
import L from 'leaflet'
import {
  Camera,
  ClipboardList,
  Package,
  MessageCircle,
  Wallet,
  Plus,
  Send,
  MapPin,
  Bell,
  LocateFixed,
} from 'lucide-react'
import { useShop } from '../lib/store'
import { cloud, api, invoke, uid } from '../lib/data'
import { photo, categories, matching, money } from '../lib/catalog'
import {
  Intro,
  Empty,
  Input,
  Grid,
  Modal,
  Orb,
  Voice,
  Select,
  SearchBox,
} from '../components/UI'
import { Onboarding } from './Auth'
function locate(set, toast) {
  if (!navigator.geolocation)
    return toast('Location unavailable in this browser.')
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => set({ lat: coords.latitude, lng: coords.longitude }),
    () => toast('Location unavailable. Check your browser permissions.'),
    { timeout: 8000 },
  )
}
async function resize(file) {
  if (!file?.type.startsWith('image/') || file.size > 12e6)
    throw Error('Choose an image smaller than 12 MB.')
  const img = await createImageBitmap(file),
    size = Math.min(1, 950 / Math.max(img.width, img.height)),
    canvas = document.createElement('canvas')
  canvas.width = img.width * size
  canvas.height = img.height * size
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
  img.close()
  const data = canvas.toDataURL('image/jpeg', 0.78)
  if (data.length > 700000) throw Error('Try a smaller photo.')
  return data
}
function Listing({ close }) {
  const { run, act, go, busy, t, lang, products, toast } = useShop(),
    [image, setImage] = useState(''),
    [note, write] = useState(''),
    [draft, setDraft] = useState(null)
  async function analyse(e) {
    e.preventDefault()
    run(async () => {
      if (!image) throw Error('Choose a product photo.')
      let image_url = image,
        details
      if (cloud) {
        const file = new File(
          [await (await fetch(image)).blob()],
          'craft.jpg',
          { type: 'image/jpeg' },
        )
        image_url = (await api.integrations.Core.UploadFile({ file })).file_url
        details = await invoke('analyzeProduct', {
          image: image_url,
          description: note,
          language: lang,
        })
      } else {
        const p = matching(products, note)[0],
          price = p?.price || 1000
        details = {
          title: note.trim().split(/[.\n]/)[0].split(' ').slice(0, 7).join(' '),
          description: note,
          category: p?.category || 'Other',
          material: p?.material || '',
          min: Math.round(price * 0.8),
          max: Math.round(price * 1.2),
        }
      }
      setDraft({ ...details, image_url })
    })
  }
  return (
    <Modal
      title={draft ? 'Review your listing' : t('List a craft')}
      close={close}
    >
      {!draft ? (
        <form className="stack" onSubmit={analyse}>
          <label className="upload">
            {image ? (
              <img className="preview" alt="Your craft" src={image} />
            ) : (
              <>
                <Camera size={36} />
                {t('Choose a photo')}
              </>
            )}
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const f = e.target.files[0]
                if (f) run(async () => setImage(await resize(f)))
              }}
            />
          </label>
          <div className="row spread">
            <b>{t('Describe your craft')}</b>
            <Voice set={write} />
          </div>
          <textarea
            required
            value={note}
            maxLength="800"
            onChange={(e) => write(e.target.value)}
            placeholder="What did you make? Which materials did you use?"
          />
          {!cloud && (
            <small>
              Preview drafts use your description and similar sample listings.
              Photo analysis needs Base44.
            </small>
          )}
          <button className="btn" disabled={busy}>
            <Orb />
            {busy ? 'Working…' : t('Prepare draft with Oryn')}
          </button>
        </form>
      ) : (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault()
            act(
              'publish',
              { ...draft, ...Object.fromEntries(new FormData(e.target)) },
              (p) => {
                close()
                toast('Your craft is listed')
                go('/product/' + p.id)
              },
            )
          }}
        >
          <Input label="Craft title" name="title" defaultValue={draft.title} />
          <textarea
            required
            name="description"
            defaultValue={draft.description}
          />
          <Select
            label="Category"
            name="category"
            options={[...categories, 'Other']}
            defaultValue={draft.category}
          />
          <Input
            label="Material"
            name="material"
            defaultValue={draft.material}
          />
          <p>
            Suggested range · {money(draft.min)} – {money(draft.max)}
          </p>
          <Input
            label="Your price (₹)"
            type="number"
            min="1"
            name="price"
            defaultValue={Math.round((draft.min + draft.max) / 2)}
          />
          <button className="btn" disabled={busy}>
            {t('Publish craft')}
          </button>
          <button type="button" className="link" onClick={() => setDraft(null)}>
            Back to photo
          </button>
        </form>
      )}
    </Modal>
  )
}
export function Seller() {
  const { user, t, products, db, toast, act, profile, busy } = useShop(),
    [dialog, set] = useState(''),
    [coords, pin] = useState(null)
  if (user.kind !== 'artisan') return <Onboarding upgrade />
  const mine = products.filter((p) => p.seller_id === user.id),
    orders = db.Order.filter((o) => o.seller_id === user.id),
    sales = orders
      .filter((o) => o.status === 'delivered')
      .reduce((s, o) => s + o.total, 0)
  const stats = [
    [Package, 'Orders', orders.length, '/orders'],
    [
      ClipboardList,
      'Custom requests',
      db.OrderRequest.filter(
        (r) => r.seller_id === user.id && r.status === 'pending',
      ).length,
      '/order-requests',
    ],
    [MessageCircle, 'Messages', db.Conversation.length, '/chat'],
    [Wallet, 'Delivered sales', money(sales), '/orders'],
  ]
  return (
    <main className="wrap page">
      <Intro
        title={t('My workshop')}
        eyebrow={user.name + ' · ' + user.village}
      >
        <button className="btn" onClick={() => set('list')}>
          <Plus />
          {t('List a craft')}
        </button>
      </Intro>
      <div className="stats">
        {stats.map(([Icon, title, n, to]) => (
          <Link className="box stack clickable" key={title} to={to}>
            <div className="row">
              <Icon />
              {t(title)}
            </div>
            <h2>{n}</h2>
          </Link>
        ))}
      </div>
      <div className="chips">
        <button className="pill" onClick={() => set('location')}>
          <MapPin />
          {t('Workshop location')}
        </button>
        <Link className="pill" to="/agent">
          <Orb />
          {t('Ask Oryn')}
        </Link>
        <Link className="pill" to="/notifications">
          <Bell />
          {t('Notifications')}
        </Link>
      </div>
      <h2 className="sectionTitle">{t('Your crafts')}</h2>
      {mine.length ? (
        <Grid items={mine} />
      ) : (
        <Empty title="List your first craft">
          <button className="link" onClick={() => set('list')}>
            Add a photo
          </button>
        </Empty>
      )}
      {dialog === 'list' && <Listing close={() => set('')} />}
      {dialog === 'location' && (
        <Modal title="Workshop location" close={() => set('')}>
          <p>
            {user.village}, {user.state}
          </p>
          <small>
            These coordinates will appear on the public artisan map. Only share
            a workshop location.
          </small>
          <button className="btn outline" onClick={() => locate(pin, toast)}>
            <LocateFixed />
            Use my location
          </button>
          <form
            key={coords?.lat}
            className="stack"
            onSubmit={(e) => {
              e.preventDefault()
              let data = {
                lat: +e.target.elements.lat.value,
                lng: +e.target.elements.lng.value,
              }
              act('location', data, async () => {
                if (user.email || cloud) await profile(data)
                toast('Location saved')
                set('')
              })
            }}
          >
            <Input
              name="lat"
              label="Latitude"
              type="number"
              step="any"
              min="-90"
              max="90"
              defaultValue={coords?.lat ?? mine[0]?.lat ?? user.lat}
            />
            <Input
              name="lng"
              label="Longitude"
              type="number"
              step="any"
              min="-180"
              max="180"
              defaultValue={coords?.lng ?? mine[0]?.lng ?? user.lng}
            />
            <button disabled={busy} className="btn">
              Save location
            </button>
          </form>
        </Modal>
      )}
    </main>
  )
}
export function Admin() {
  const { user, db, act } = useShop()
  if (user.role !== 'admin') return <Empty title="Admin access required" />
  return (
    <main className="wrap page narrow">
      <Intro title="Manage crafts" eyebrow="Admin" />
      <div className="stack">
        {db.Product.map((p) => (
          <article className="box row" key={p.id}>
            <img className="thumb" src={photo(p)} alt="" />
            <div className="grow">
              <b>{p.title}</b>
              <p>{p.artisan_name}</p>
            </div>
            <button
              className="link"
              onClick={() => act('moderate', { id: p.id, hidden: !p.hidden })}
            >
              {p.hidden ? 'Restore' : 'Hide'}
            </button>
          </article>
        ))}
      </div>
    </main>
  )
}
export function Notifications() {
  const { db, t, act } = useShop()
  return (
    <main className="wrap narrow page">
      <Intro title={t('Notifications')}>
        {db.Notification.some((n) => !n.read) && (
          <button className="link" onClick={() => act('read')}>
            Mark all read
          </button>
        )}
      </Intro>
      <div className="stack">
        {db.Notification.length ? (
          db.Notification.map((n) => (
            <Link key={n.id} className="box row clickable" to={n.link}>
              <Bell className={n.read ? 'muted' : 'accent'} />
              <div>
                <b>{n.title}</b>
                <p>{n.body}</p>
              </div>
            </Link>
          ))
        ) : (
          <Empty title="You’re up to date" />
        )}
      </div>
    </main>
  )
}
export function Chat() {
  const { db, t, user, enqueue, pending, online, flush } = useShop(),
    { conversationId } = useParams(),
    [text, write] = useState(''),
    end = useRef()
  const c = db.Conversation.find((c) => c.id === conversationId)
  const peer = (c) => (user.id === c.buyer_id ? c.artisan_name : c.buyer_name)
  const messages = db.Message.filter(
    (m) => m.conversation_id === conversationId,
  ).reverse()
  const queued = pending.filter(
    (m) =>
      m.id === conversationId &&
      !messages.some((x) => x.client_id === m.client_id),
  )
  useEffect(() => {
    if (end.current) end.current.scrollTop = end.current.scrollHeight
  }, [messages.length, queued.length])
  return (
    <main className="wrap narrow page">
      <Intro title={t('Messages')}>
        {c && (
          <Link className="link" to="/chat">
            All chats
          </Link>
        )}
      </Intro>
      {c ? (
        <section className="box stack">
          <Link to={'/product/' + c.product_id}>
            <b>{peer(c)}</b> · {c.product_title}
          </Link>
          <div className="messages stack" ref={end}>
            {!messages.length && !queued.length && (
              <p>Start the conversation with {peer(c)}.</p>
            )}
            {messages.map((m) => (
              <div
                key={m.id}
                className={'bubble ' + (m.sender_id === user.id ? 'me' : '')}
              >
                {m.text}
              </div>
            ))}
            {queued.map((q) => (
              <div key={q.client_id} className="bubble me">
                {q.text} · Pending
              </div>
            ))}
          </div>
          {!online ? (
            <small>Offline · messages will send on reconnection.</small>
          ) : (
            !!queued.length && (
              <button className="link" onClick={flush}>
                Retry queued messages
              </button>
            )
          )}
          <form
            className="row"
            onSubmit={(e) => {
              e.preventDefault()
              if (!text.trim()) return
              enqueue({ id: c.id, text: text.trim(), client_id: uid() })
              write('')
            }}
          >
            <input
              required
              maxLength={1500}
              placeholder={t('Write a message')}
              value={text}
              onChange={(e) => write(e.target.value)}
            />
            <Voice set={write} />
            <button className="btn" aria-label="Send">
              <Send />
            </button>
          </form>
        </section>
      ) : (
        <div className="stack">
          {db.Conversation.length ? (
            db.Conversation.map((c) => (
              <Link key={c.id} to={'/chat/' + c.id} className="box clickable">
                <b>
                  {peer(c)} · {c.product_title}
                </b>
                <p>{c.last_message || 'Start chatting'}</p>
              </Link>
            ))
          ) : (
            <Empty title="Chat with a maker from any craft page" />
          )}
        </div>
      )}
    </main>
  )
}
const distance = (a, b) =>
  Math.round(L.latLng(a.lat, a.lng).distanceTo([b.lat, b.lng]) / 1000)
function Focus({ points }) {
  const map = useMap()
  useEffect(() => {
    if (points.length)
      map.fitBounds(
        points.map((p) => [p.lat, p.lng]),
        { padding: [35, 35], maxZoom: 12 },
      )
  }, [JSON.stringify(points.map((p) => [p.lat, p.lng]))])
  return null
}
export function Maps() {
  const { products, t, toast } = useShop(),
    [params] = useSearchParams(),
    [query, set] = useState(params.get('q') || ''),
    [pos, save] = useState(null),
    [failed, fail] = useState(false)
  const matches = products.filter((p) =>
    [p.artisan_name, p.village, p.state, p.title, p.category]
      .join(' ')
      .toLowerCase()
      .includes(query.toLowerCase()),
  )
  const list = Array.from(
    new Map(matches.map((p) => [p.seller_id, p])).values(),
  )
  const points = list.filter(
    (p) => Number.isFinite(p.lat) && Number.isFinite(p.lng),
  )
  if (pos)
    list.sort(
      (a, b) =>
        (a.lat ? distance(a, pos) : 1e5) - (b.lat ? distance(b, pos) : 1e5),
    )
  return (
    <main className="page wrap">
      <Intro title={t('Artisan map')}>
        <button className="btn outline" onClick={() => locate(save, toast)}>
          <LocateFixed />
          {t('Near you')}
        </button>
      </Intro>
      <div className="mapLayout">
        <div className="stack">
          <SearchBox
            placeholder={t('Search crafts, artisans or places')}
            value={query}
            onChange={set}
          />
          <div className="stack places">
            {list.length ? (
              list.map((p) => (
                <article className="box stack" key={p.id}>
                  <div className="row">
                    <img alt="" className="thumb" src={photo(p)} />
                    <div>
                      <b>{p.artisan_name}</b>
                      <p>
                        {p.village}, {p.state}
                      </p>
                    </div>
                  </div>
                  {pos && p.lat && (
                    <small>{distance(p, pos)} km straight-line distance</small>
                  )}
                  <div className="row spread">
                    <Link
                      className="link"
                      to={
                        '/marketplace?q=' + encodeURIComponent(p.artisan_name)
                      }
                    >
                      View crafts
                    </Link>
                    <a
                      className="link"
                      target="_blank"
                      rel="noreferrer"
                      href={
                        'https://www.google.com/maps/dir/?api=1&destination=' +
                        encodeURIComponent(
                          p.lat
                            ? p.lat + ',' + p.lng
                            : p.village + ' ' + p.state,
                        )
                      }
                    >
                      Directions
                    </a>
                  </div>
                </article>
              ))
            ) : (
              <p>No makers found.</p>
            )}
          </div>
        </div>
        <div>
          {failed && (
            <p>Map tiles unavailable. Use the workshop list for directions.</p>
          )}
          <MapContainer
            center={[22, 80]}
            zoom={4}
            scrollWheelZoom={false}
            className="map"
          >
            <TileLayer
              attribution="© OpenStreetMap contributors"
              url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
              eventHandlers={{ tileerror: () => fail(true) }}
            />
            <Focus points={pos ? [...points, pos] : points} />
            <MarkerClusterGroup maxClusterRadius={40}>
              {points.map((p) => (
                <Marker
                  key={p.id}
                  position={[p.lat, p.lng]}
                  icon={L.divIcon({
                    html: '✳',
                    className: 'mapPin',
                    iconSize: [32, 32],
                  })}
                >
                  <Popup>
                    <b>{p.artisan_name}</b>
                    <br />
                    {p.village}
                    <br />
                    <Link to={'/product/' + p.id}>{p.title}</Link>
                  </Popup>
                </Marker>
              ))}
            </MarkerClusterGroup>
            {pos && (
              <Marker
                position={[pos.lat, pos.lng]}
                icon={L.divIcon({
                  html: '●',
                  className: 'mapPin userPin',
                  iconSize: [28, 28],
                })}
              >
                <Popup>Your location</Popup>
              </Marker>
            )}
          </MapContainer>
        </div>
      </div>
    </main>
  )
}
