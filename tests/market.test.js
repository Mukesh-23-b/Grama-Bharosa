import test from 'node:test'
import assert from 'node:assert/strict'
import {
  transact,
  verifyPayment,
  stages,
} from '../base44/functions/marketAction/domain.js'
import { languages, translator } from '../src/lib/i18n.js'

const buyer = { id: 'a', name: 'Asha', kind: 'buyer' },
  seller = { id: 'b', kind: 'artisan', name: 'Meera' },
  stranger = { id: 'c', name: 'Third party' }
const product = {
  id: 'vase',
  title: 'Vase',
  price: 1450,
  seller_id: seller.id,
  artisan_name: seller.name,
}
const checkout = {
  cart: [{ id: product.id, quantity: 2, price: 1450 }],
  delivery: {
    name: 'Sample',
    address: 'Example',
    district: 'Jaipur',
    state: 'Rajasthan',
    phone: '9000000000',
    pincode: '302001',
  },
  method: 'cod',
}
function fixture() {
  const items = {
    Product: [{ ...product }],
    Order: [],
    Notification: [],
    OrderRequest: [],
    Review: [],
    Message: [],
    Conversation: [],
  }
  const db = {
    get: (t, id) => items[t].find((x) => x.id === id),
    filter: (t, data) =>
      items[t].filter((x) =>
        Object.entries(data).every(([k, v]) => v === x[k]),
      ),
    create: (t, data) => {
      const entry = { id: crypto.randomUUID(), ...data }
      items[t].push(entry)
      return entry
    },
    update: (t, id, data) => Object.assign(db.get(t, id), data),
  }
  const run = (u, a, d) => transact(db, u, a, d)
  return { db, items, run }
}
test('12 language dictionaries include all core labels', () => {
  assert.equal(Object.keys(languages).length, 12)
  for (let row of Object.values(languages)) {
    assert.equal(row.slice(0, 52).length, 52)
    assert(row.every((x) => x))
  }
  assert.equal(translator('te')('Marketplace'), 'మార్కెట్')
})
test('checkout computes full price and notifies the right workshop', async () => {
  const { run, items } = fixture()
  const [o] = await run(buyer, 'checkout', { ...checkout, total: 1 })
  assert.equal(o.total, 2900)
  assert.equal(o.status, 'placed')
  assert.equal(items.Notification[0].user_id, seller.id)
  assert.match(o.tracking_id, /^GB-/)
})
test('no self-orders, changed price, invalid quantity, invalid delivery or anonymous writes', async () => {
  const { run } = fixture()
  await assert.rejects(run(seller, 'checkout', checkout))
  await assert.rejects(run(null, 'checkout', checkout))
  await assert.rejects(run(buyer, 'checkout', { ...checkout, delivery: {} }))
  for (const item of [{ quantity: 0 }, { price: 1 }, { quantity: 1.75 }])
    await assert.rejects(
      run(buyer, 'checkout', {
        ...checkout,
        cart: [{ ...checkout.cart[0], ...item }],
      }),
    )
})
test('UTR is 12 digits, unique across orders, and never proof of settlement', async () => {
  const { run, db } = fixture()
  for (const n of ['123', '0123456789000', '123456789ab3'])
    await assert.rejects(verifyPayment(db, n))
  const upi = { ...checkout, method: 'upi', utr: '012345678901' }
  const [o] = await run(buyer, 'checkout', upi)
  assert.equal(o.payment_status, 'reference_submitted')
  await assert.rejects(run(seller, 'order', { id: o.id, type: 'progress' }))
  await run(seller, 'order', { id: o.id, type: 'receipt' })
  assert.equal(o.payment_status, 'merchant_confirmed')
  await assert.rejects(run(buyer, 'checkout', upi))
  await assert.rejects(
    run(buyer, 'order', { id: o.id, type: 'offer', price: 2000 }),
  )
})
test('counteroffer and advance with owner checks followed by all delivery stages', async () => {
  const { run } = fixture(),
    [o] = await run(buyer, 'checkout', checkout)
  const change = (u, type, d) => run(u, 'order', { id: o.id, type, ...d })
  await assert.rejects(change(stranger, 'offer', { price: 2000 }))
  await change(buyer, 'offer', { price: 2450 })
  await assert.rejects(change(buyer, 'accept'))
  await assert.rejects(change(seller, 'progress'))
  await change(seller, 'offer', { price: 2650 })
  await change(buyer, 'accept')
  assert.equal(o.total, 2650)
  await assert.rejects(change(seller, 'terms', { advance: 3000 }))
  await change(seller, 'terms', { advance: 500 })
  await assert.rejects(change(seller, 'progress'))
  await change(buyer, 'advance', { utr: '234567891234' })
  assert.equal(o.advance_amount, 500)
  assert.equal(o.advance_paid, false)
  await assert.rejects(change(buyer, 'receipt'))
  await assert.rejects(change(seller, 'progress'))
  await change(seller, 'receipt')
  assert.equal(o.advance_paid, true)
  await assert.rejects(change(buyer, 'progress'))
  for (let i = 1; i < stages.length; i++) {
    await change(seller, 'progress')
    assert.equal(o.status, stages[i])
  }
  assert.deepEqual(
    o.timeline.map((x) => x.status),
    stages,
  )
  await assert.rejects(change(seller, 'progress'))
})
test('COD agreement cannot be edited once confirmed', async () => {
  const { run } = fixture(),
    [o] = await run(buyer, 'checkout', checkout)
  await run(buyer, 'order', { id: o.id, type: 'offer', price: 2500 })
  await run(seller, 'order', { id: o.id, type: 'accept' })
  await run(seller, 'order', { id: o.id, type: 'terms' })
  assert.equal(o.payment_method, 'cod')
  assert.equal(o.total, 2500)
  await assert.rejects(
    run(seller, 'order', { id: o.id, type: 'terms', advance: 5 }),
  )
})
test('custom quote updates the request and notifies the buyer', async () => {
  const { run, items } = fixture()
  const req = await run(buyer, 'request', {
    id: 'vase',
    quantity: 6,
    budget: 7000,
    customization: 'Red',
  })
  const d = { id: req.id, status: 'quoted', quote: 6800 }
  await assert.rejects(run(stranger, 'quote', d))
  await run(seller, 'quote', d)
  assert.equal(req.quote, 6800)
  assert.equal(items.Notification.at(-1).user_id, buyer.id)
  await run(buyer, 'read')
  assert.equal(items.Notification.at(-1).read, true)
  assert.equal(items.Notification[0].read, false)
})
test('message retries do not duplicate deliveries or allow third-party posting', async () => {
  const { run, items } = fixture(),
    c = await run(buyer, 'chat', { id: 'vase' })
  assert.equal((await run(buyer, 'chat', { id: 'vase' })).id, c.id)
  const message = {
    id: c.id,
    text: 'Available?',
    client_id: 'sample-message-id',
  }
  await assert.rejects(run(stranger, 'message', message))
  await run(buyer, 'message', message)
  await run(buyer, 'message', message)
  await run(seller, 'message', { ...message, text: 'Yes', client_id: 'reply' })
  assert.equal(items.Message.length, 2)
  assert.equal(c.last_message, 'Yes')
})
test('listing is restricted to artisans and visibility changes to admins', async () => {
  const { run } = fixture(),
    data = {
      ...product,
      description: 'Painted vase',
      category: 'Pottery',
      material: 'Clay',
      image_url: 'https://example.com/vase.jpg',
    }
  await assert.rejects(run(buyer, 'publish', data))
  const p = await run(seller, 'publish', data)
  await assert.rejects(run(seller, 'moderate', { id: p.id, hidden: true }))
  await run({ id: 'mod', role: 'admin' }, 'moderate', {
    id: p.id,
    hidden: true,
  })
  assert.equal(p.hidden, true)
})
test('reviews require a valid rating and are limited to one per account and product', async () => {
  const { run } = fixture(),
    review = { id: 'vase', rating: 5, body: 'Lovely.' }
  await assert.rejects(run(buyer, 'review', { ...review, rating: 6 }))
  await run(buyer, 'review', review)
  await assert.rejects(run(buyer, 'review', review))
})
