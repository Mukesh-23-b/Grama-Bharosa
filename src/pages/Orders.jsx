import React, { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { Check, MapPin, Truck } from 'lucide-react'
import { useShop } from '../lib/store'
import { cloud } from '../lib/data'
import { photo, money } from '../lib/catalog'
import { Input, Intro, Empty } from '../components/UI'
import { stages } from '../../base44/functions/marketAction/domain'
const upi = cloud && import.meta.env.VITE_UPI_ID
const label = (s) =>
  s?.replaceAll('_', ' ').replace(/^./, (x) => x.toUpperCase())
function Utr({ total }) {
  const value = upi
    ? 'upi://pay?pa=' +
      encodeURIComponent(upi) +
      '&pn=Grama%20Bharosa&am=' +
      total +
      '&cu=INR'
    : 'GRAMA BHAROSA · PREVIEW ONLY · NO PAYMENT'
  return (
    <div className="stack hint">
      {!cloud || upi ? (
        <>
          <QRCodeSVG value={value} size={146} marginSize={3} />
          <b>
            {upi ? upi + ' · ' + money(total) : 'Demo QR · no money will move'}
          </b>
          <small>
            {cloud
              ? 'References are checked for format and duplicates. Bank confirmation is separate.'
              : 'Enter any unused 12 digits as a sample UTR.'}
          </small>
          <Input
            label="UPI reference (UTR)"
            name="utr"
            inputMode="numeric"
            pattern="[0-9]{12}"
            maxLength="12"
            placeholder="12 digits"
          />
        </>
      ) : (
        <p>The shop has not configured UPI.</p>
      )}
    </div>
  )
}
export function Checkout() {
  const { cart, total, t, act, clearCart, go, busy } = useShop(),
    [method, set] = useState('cod')
  if (!cart.length) return <Empty title={t('Your bag is empty')} />
  function submit(e) {
    e.preventDefault()
    const { utr, ...delivery } = Object.fromEntries(new FormData(e.target))
    act(
      'checkout',
      {
        cart: cart.map(({ id, quantity, price }) => ({ id, quantity, price })),
        delivery,
        method,
        utr,
      },
      (orders) => {
        clearCart()
        go(orders.length === 1 ? '/order/' + orders[0].id : '/orders')
      },
    )
  }
  return (
    <main className="wrap page">
      <Intro title={t('Checkout')} />
      <form className="split" onSubmit={submit}>
        <div className="stack box">
          <h2>{t('Delivery details')}</h2>
          {!cloud && (
            <small>Local preview · Enter fictional details only.</small>
          )}
          <Input label={t('Your name')} name="name" />
          <Input
            label={t('Mobile number')}
            name="phone"
            type="tel"
            placeholder="10 digits"
            pattern="[6-9][0-9]{9}"
          />
          <Input label={t('House, street and village')} name="address" />
          <div className="formgrid">
            <Input label={t('District')} name="district" />
            <Input label={t('State')} name="state" />
          </div>
          <Input
            label={t('PIN code')}
            name="pincode"
            inputMode="numeric"
            pattern="[1-9][0-9]{5}"
          />
        </div>
        <div className="box stack">
          <h2>{t('Order summary')}</h2>
          {cart.map((p) => (
            <div key={p.id} className="row">
              <img className="thumb" alt="" src={photo(p)} />
              <div className="grow">
                {p.title}
                <p>
                  {p.quantity} × {money(p.price)}
                </p>
              </div>
              <b>{money(p.price * p.quantity)}</b>
            </div>
          ))}
          <div className="row spread item">
            <h3>{t('Total')}</h3>
            <h3>{money(total)}</h3>
          </div>
          <label>
            {t('Payment method')}
            <select value={method} onChange={(e) => set(e.target.value)}>
              <option value="cod">{t('Cash on delivery')}</option>
              {(!cloud || upi) && (
                <option value="upi">UPI {cloud ? '' : '(demo)'}</option>
              )}
            </select>
          </label>
          {method === 'upi' ? (
            <Utr total={total} />
          ) : (
            <p>
              You can propose a different price before the artisan starts
              preparing your order.
            </p>
          )}
          <button className="btn" disabled={busy}>
            {t('Place order')} · {money(total)}
          </button>
        </div>
      </form>
    </main>
  )
}
export function Orders() {
  const { db, user, t } = useShop(),
    list = db.Order.filter((o) => [o.seller_id, o.buyer_id].includes(user.id))
  return (
    <main className="wrap page narrow">
      <Intro title={t('Orders')}>
        <Link className="link" to="/order-requests">
          {t('Custom requests')}
        </Link>
      </Intro>
      <div className="stack">
        {list.length ? (
          list.map((o) => (
            <Link
              className="box row wrapRow clickable"
              key={o.id}
              to={'/order/' + o.id}
            >
              <div className="grow">
                <small>
                  {o.tracking_id} ·{' '}
                  {o.seller_id === user.id
                    ? 'From ' + o.buyer_name
                    : 'By ' + o.artisan_name}
                </small>
                <h3>{o.product_title}</h3>
                <p>
                  {o.quantity} pieces · {money(o.total)}
                </p>
              </div>
              <span className="tag">{label(o.status)}</span>
            </Link>
          ))
        ) : (
          <Empty title="No orders yet" />
        )}
      </div>
    </main>
  )
}
export function Tracking() {
  const { id } = useParams(),
    { user, db, act, t, busy } = useShop(),
    [map, toggle] = useState(false),
    [amount, set] = useState(''),
    [advance, setAdv] = useState('')
  const o = db.Order.find((x) => x.id === id)
  if (!o) return <Empty title="Order unavailable" />
  const seller = o.seller_id === user.id,
    buyer = o.buyer_id === user.id,
    step = stages.indexOf(o.status),
    pending = ['buyer_requested', 'artisan_countered'].includes(
      o.negotiation_status,
    ),
    turn = seller
      ? o.negotiation_status === 'buyer_requested'
      : buyer && o.negotiation_status === 'artisan_countered'
  const negotiable = step < 2 && o.payment_status === 'due' && !o.terms_set
  const waitForReceipt =
    o.payment_status === 'reference_submitted' ||
    o.payment_status === 'advance_reference_submitted'
  const canProgress =
    step < 7 &&
    !waitForReceipt &&
    !pending &&
    (!o.advance_required || o.advance_paid) &&
    (!o.negotiated_price || o.terms_set)
  const addr = [
    o.delivery.address,
    o.delivery.district,
    o.delivery.state,
    o.delivery.pincode,
  ].join(', ')
  function update(type, data = {}) {
    act('order', { id, type, ...data }, () => set(''))
  }
  return (
    <main className="wrap page">
      <Link className="link" to="/orders">
        {t('Orders')}
      </Link>
      <Intro eyebrow={o.tracking_id} title={o.product_title}>
        <span className="tag">{label(o.status)}</span>
      </Intro>
      <div className="split">
        <div className="stack">
          <section className="box stack">
            <h2>{t('Track your order')}</h2>
            <ol className="timeline">
              {stages.map((s, i) => (
                <li key={s} className={i <= step ? 'done' : ''}>
                  <span>{i <= step && <Check size={14} />}</span>
                  {label(s)}
                  <small>
                    {o.timeline[i] &&
                      new Date(o.timeline[i].at).toLocaleString('en-IN', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                  </small>
                </li>
              ))}
            </ol>
            {seller && step < 7 && (
              <button
                className="btn"
                disabled={busy || !canProgress}
                onClick={() => update('progress')}
              >
                <Truck />
                Mark {label(stages[step + 1])}
              </button>
            )}
          </section>
          <section className="box stack">
            <h3>{t('Delivery address')}</h3>
            <p>
              {o.delivery.name} · {o.delivery.phone}
              <br />
              {addr}
            </p>
            {!map ? (
              <button className="link" onClick={() => toggle(true)}>
                <MapPin size={16} />
                Show address on Google Maps
              </button>
            ) : (
              <iframe
                className="mapFrame"
                loading="lazy"
                title="Delivery location"
                referrerPolicy="no-referrer"
                src={
                  'https://maps.google.com/maps?q=' +
                  encodeURIComponent(addr) +
                  '&output=embed'
                }
              />
            )}
          </section>
        </div>
        <div className="stack">
          <section className="box stack">
            <h2>{t('Order details')}</h2>
            <p>
              {o.buyer_name} · {o.artisan_name}
            </p>
            <div className="row spread">
              <span>
                {o.quantity} × {money(o.price)}
              </span>
              <b>{money(o.quantity * o.price)}</b>
            </div>
            {o.negotiated_price > 0 && (
              <div className="tag">
                Agreed price · {money(o.negotiated_price)}
              </div>
            )}
            <div className="row spread">
              <b>{t('Total')}</b>
              <h2>{money(o.total)}</h2>
            </div>
            <div className="hint">
              {waitForReceipt
                ? 'Reference checked · awaiting confirmation from the artisan'
                : o.payment_status === 'merchant_confirmed'
                  ? 'Receipt confirmed by artisan'
                  : o.advance_required
                    ? o.advance_paid
                      ? 'Advance confirmed by artisan · Balance ' +
                        money(o.total - o.advance_amount)
                      : 'Advance requested · ' + money(o.advance_amount)
                    : t('Cash on delivery')}
            </div>
            {seller && waitForReceipt && (
              <div className="stack">
                <p>
                  UTR · {o.utr_number}
                  <br />
                  Expected · {money(o.advance_amount || o.total)}
                </p>
                <small>
                  {cloud
                    ? 'Check your bank statement before confirming receipt.'
                    : 'Demo confirmation only. No money changes hands.'}
                </small>
                <button
                  className="btn outline"
                  disabled={busy}
                  onClick={() => update('receipt')}
                >
                  Confirm receipt
                </button>
              </div>
            )}
            {buyer &&
              o.advance_required &&
              !o.advance_paid &&
              !waitForReceipt && (
                <form
                  className="stack"
                  onSubmit={(e) => {
                    e.preventDefault()
                    update('advance', {
                      utr: new FormData(e.target).get('utr'),
                    })
                  }}
                >
                  <Utr total={o.advance_amount} />
                  <button className="btn" disabled={busy || !!(cloud && !upi)}>
                    Submit advance reference
                  </button>
                </form>
              )}
          </section>
          {negotiable && (buyer || seller) && (
            <section className="box stack">
              <h3>
                {o.negotiated_price ? 'Payment terms' : 'Agree on a price'}
              </h3>
              {pending && (
                <p>
                  {o.negotiation_status === 'buyer_requested'
                    ? 'Buyer offered ' + money(o.buyer_offer)
                    : 'Artisan countered with ' + money(o.artisan_counter)}{' '}
                  for the full order.
                </p>
              )}
              {turn && (
                <div className="row">
                  <button
                    className="btn grow"
                    disabled={busy}
                    onClick={() => update('accept')}
                  >
                    {t('Accept')}
                  </button>
                  <button
                    className="btn outline grow"
                    disabled={busy}
                    onClick={() => update('decline')}
                  >
                    {t('Decline')}
                  </button>
                </div>
              )}
              {turn || (buyer && o.negotiation_status === 'none') ? (
                <form
                  className="stack"
                  onSubmit={(e) => {
                    e.preventDefault()
                    update('offer', { price: +amount })
                  }}
                >
                  <Input
                    label="Your offer for the full order (₹)"
                    type="number"
                    min="1"
                    max={o.total}
                    value={amount}
                    onChange={(e) => set(e.target.value)}
                  />
                  <button className="btn outline" disabled={busy}>
                    {turn ? 'Counteroffer' : t('Make offer')}
                  </button>
                </form>
              ) : pending ? (
                <p>Waiting for a reply.</p>
              ) : buyer ? (
                <p>Waiting for the artisan to confirm payment terms.</p>
              ) : null}
              {seller && !pending && (
                <>
                  <button
                    className="btn"
                    disabled={busy}
                    onClick={() => update('terms')}
                  >
                    Confirm COD
                  </button>
                  {(!cloud || upi) && (
                    <form
                      className="stack"
                      onSubmit={(e) => {
                        e.preventDefault()
                        update('terms', { advance: +advance })
                      }}
                    >
                      <Input
                        label="Advance amount (₹)"
                        min="1"
                        type="number"
                        max={o.total}
                        value={advance}
                        onChange={(e) => setAdv(e.target.value)}
                      />
                      <button disabled={busy} className="btn outline">
                        Request advance
                      </button>
                    </form>
                  )}
                </>
              )}
            </section>
          )}
        </div>
      </div>
    </main>
  )
}
export function Requests() {
  const { user, db, t, act, busy } = useShop()
  return (
    <main className="page wrap narrow">
      <Intro title={t('Custom requests')}>
        <Link className="link" to="/orders">
          {t('Orders')}
        </Link>
      </Intro>
      <div className="stack">
        {db.OrderRequest.length ? (
          db.OrderRequest.map((r) => (
            <article key={r.id} className="box stack">
              <div className="row spread">
                <h3>{r.product_title}</h3>
                <span className="tag">{label(r.status)}</span>
              </div>
              <b>
                {r.buyer_name} · {r.quantity} pieces · {money(r.budget)} budget
              </b>
              <p>
                {r.delivery_location} · Needed by {r.deadline}
              </p>
              {[
                'customization',
                'size',
                'color',
                'material',
                'logo',
                'packaging',
                'special_instructions',
              ]
                .filter((k) => r[k])
                .map((k) => (
                  <div key={k}>
                    <b>{label(k)}</b> · {r[k]}
                  </div>
                ))}
              {r.quote > 0 && <h3>Quote · {money(r.quote)}</h3>}
              {r.seller_id === user.id && r.status === 'pending' && (
                <div className="stack">
                  <div className="row">
                    <button
                      disabled={busy}
                      className="btn grow"
                      onClick={() =>
                        act('quote', { id: r.id, status: 'accepted' })
                      }
                    >
                      {t('Accept')}
                    </button>
                    <button
                      disabled={busy}
                      className="btn outline grow"
                      onClick={() =>
                        act('quote', { id: r.id, status: 'declined' })
                      }
                    >
                      {t('Decline')}
                    </button>
                  </div>
                  <form
                    className="row"
                    onSubmit={(e) => {
                      e.preventDefault()
                      act('quote', {
                        id: r.id,
                        status: 'quoted',
                        quote: Number(e.target.elements.quote.value),
                      })
                    }}
                  >
                    <input
                      required
                      type="number"
                      name="quote"
                      min="1"
                      placeholder="Total quote (₹)"
                    />
                    <button disabled={busy} className="btn outline">
                      Send quote
                    </button>
                  </form>
                </div>
              )}
              {r.buyer_id === user.id && (
                <button
                  className="link"
                  onClick={() =>
                    act(
                      'chat',
                      { id: r.product_id },
                      (c) => (window.location.hash = '/chat/' + c.id),
                    )
                  }
                >
                  Discuss with maker
                </button>
              )}
            </article>
          ))
        ) : (
          <Empty title="No custom requests yet" />
        )}
      </div>
    </main>
  )
}
