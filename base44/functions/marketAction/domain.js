// The same rules run in the browser demo and in the authenticated Base44 function.
export const stages = [
  'placed',
  'accepted',
  'preparing',
  'packed',
  'picked_up',
  'shipped',
  'out_for_delivery',
  'delivered',
]
const now = () => new Date().toISOString()
const check = (
  condition,
  message = 'This action is unavailable for this account.',
) => {
  if (!condition) throw Error(message)
}
const required = (v, len = 150) => {
  check(
    typeof v === 'string' && v.trim() && v.length <= len,
    'Complete the required fields.',
  )
  return v.trim()
}
const amount = (n, max = 10000000) => {
  check(
    Number.isSafeInteger(+n) && n > 0 && n <= max,
    'Enter a positive whole number up to ' + max + '.',
  )
  return +n
}
const coords = (p) =>
  Number.isFinite(p.lat) &&
  Number.isFinite(p.lng) &&
  Math.abs(p.lat) <= 90 &&
  Math.abs(p.lng) <= 180
    ? { lat: p.lat, lng: p.lng }
    : {}
const pick = (data, keys) =>
  Object.fromEntries(
    keys.split(' ').map((k) => [
      k,
      String(data[k] ?? '')
        .trim()
        .slice(0, 800),
    ]),
  )
export async function verifyPayment(db, utr) {
  check(
    typeof utr === 'string' && /^\d{12}$/.test(utr),
    'Enter a 12-digit UTR.',
  )
  check(
    !(await db.filter('Order', { utr_number: utr })).length,
    'This UTR was already submitted.',
  )
  return true
}
export async function transact(db, user, action, d = {}) {
  check(user?.id, 'Please sign in first.')
  const id = user.id,
    name = user.name || user.full_name || 'Member'
  const get = async (table, key) => {
    let item = await db.get(table, required(key))
    check(item, 'Record unavailable.')
    return item
  }
  const notify = (user_id, title, body, link) =>
    db.create('Notification', { user_id, title, body, link, read: false })
  const buyer = { buyer_id: id, buyer_name: name }
  if (action === 'read') {
    const notes = await db.filter('Notification', { user_id: id, read: false })
    return Promise.all(
      notes.map((n) => db.update('Notification', n.id, { read: true })),
    )
  }
  if (action === 'publish') {
    check(user.kind === 'artisan')
    const pic = required(d.image_url, 700000)
    check(
      /^https:\/\//.test(pic) || (db.demo && pic.startsWith('data:image/')),
      'Please upload your photo.',
    )
    return db.create('Product', {
      title: required(d.title),
      description: required(d.description, 1600),
      category: required(d.category),
      price: amount(d.price),
      material: required(d.material),
      image_url: pic,
      gallery: [],
      seller_id: id,
      artisan_name: name,
      village: user.village,
      state: user.state,
      story: user.story || '',
      ...coords(user),
      price_suggested_min: +d.min || 0,
      price_suggested_max: +d.max || 0,
    })
  }
  if (action === 'location') {
    check(
      user.kind === 'artisan' && Object.keys(coords(d)).length === 2,
      'Choose a valid workshop location.',
    )
    return Promise.all(
      (await db.filter('Product', { seller_id: id })).map((p) =>
        db.update('Product', p.id, coords(d)),
      ),
    )
  }
  if (action === 'moderate') {
    required(d.id)
    check(user.role === 'admin')
    return db.update('Product', d.id, { hidden: !!d.hidden })
  }
  if (action === 'checkout') {
    check(
      Array.isArray(d.cart) && d.cart.length && d.cart.length <= 40,
      'Check your bag.',
    )
    const delivery = pick(
      d.delivery,
      'name phone address district state pincode',
    )
    check(
      Object.values(delivery).every(Boolean) &&
        /^[6-9]\d{9}$/.test(delivery.phone) &&
        /^[1-9]\d{5}$/.test(delivery.pincode),
      'Enter a valid Indian mobile number and PIN code.',
    )
    const upi = d.method === 'upi'
    check(upi || d.method === 'cod', 'Choose a payment method.')
    const records = await Promise.all(
      d.cart.map(async (item) => {
        let p = await get('Product', item.id)
        check(
          !p.hidden && id !== p.seller_id,
          'Remove unavailable or own products from your bag.',
        )
        check(
          item.price === p.price,
          'One of the prices changed. Review your bag.',
        )
        const quantity = amount(item.quantity, 1000)
        return {
          ...buyer,
          product_id: p.id,
          product_title: p.title,
          seller_id: p.seller_id,
          artisan_name: p.artisan_name,
          price: p.price,
          quantity,
          total: p.price * quantity,
          delivery,
          status: 'placed',
          payment_method: d.method,
          payment_status: upi ? 'reference_submitted' : 'due',
          utr_number: upi ? d.utr : '',
          timeline: [{ status: 'placed', at: now() }],
          tracking_id: 'GB-' + crypto.randomUUID().slice(0, 8).toUpperCase(),
          negotiation_status: 'none',
        }
      }),
    )
    if (upi) await verifyPayment(db, d.utr)
    const orders = []
    for (const record of records) {
      const order = await db.create('Order', record)
      orders.push(order)
      await notify(
        order.seller_id,
        'New order',
        order.product_title,
        '/order/' + order.id,
      )
    }
    return orders
  }
  if (action === 'order') {
    const o = await get('Order', d.id),
      seller = o.seller_id === id,
      isBuyer = o.buyer_id === id
    check(seller || isBuyer)
    const pending = ['buyer_requested', 'artisan_countered'].includes(
      o.negotiation_status,
    )
    const changeable =
      ['placed', 'accepted'].includes(o.status) &&
      o.payment_status === 'due' &&
      !o.advance_required &&
      !o.terms_set
    const turn = seller
      ? o.negotiation_status === 'buyer_requested'
      : o.negotiation_status === 'artisan_countered'
    let patch = {},
      title = 'Order updated'
    if (d.type === 'progress') {
      const next = stages[stages.indexOf(o.status) + 1]
      check(
        seller &&
          next &&
          !['reference_submitted', 'advance_reference_submitted'].includes(
            o.payment_status,
          ) &&
          !pending &&
          (!o.advance_required || o.advance_paid) &&
          (!o.negotiated_price || o.terms_set),
        'Settle any offers and payment terms before proceeding.',
      )
      patch = {
        status: next,
        timeline: [...o.timeline, { status: next, at: now() }],
      }
      title = 'Order ' + next.replaceAll('_', ' ')
    } else if (d.type === 'offer') {
      check(
        changeable && (turn || (isBuyer && o.negotiation_status === 'none')),
      )
      patch = {
        negotiation_status: seller ? 'artisan_countered' : 'buyer_requested',
        [seller ? 'artisan_counter' : 'buyer_offer']: amount(d.price, o.total),
      }
      title = seller ? 'New counteroffer' : 'New price offer'
    } else if (d.type === 'accept' || d.type === 'decline') {
      check(changeable && turn)
      const price = seller ? o.buyer_offer : o.artisan_counter
      patch =
        d.type === 'decline'
          ? { negotiation_status: 'none' }
          : {
              negotiation_status: 'agreed',
              negotiated_price: price,
              total: price,
            }
      title = d.type === 'decline' ? 'Offer declined' : 'Price agreed'
    } else if (d.type === 'terms') {
      check(seller && changeable && !pending)
      const advance = d.advance ? amount(d.advance, o.total) : 0
      patch = {
        terms_set: true,
        advance_required: advance > 0,
        advance_amount: advance,
        payment_method: advance ? 'advance' : 'cod',
      }
      title = 'Payment terms set'
    } else if (d.type === 'advance') {
      check(
        isBuyer &&
          o.advance_required &&
          !o.advance_paid &&
          o.payment_status === 'due',
      )
      await verifyPayment(db, d.utr)
      patch = {
        advance_paid: false,
        utr_number: d.utr,
        payment_status: 'advance_reference_submitted',
      }
      title = 'Advance reference submitted'
    } else if (d.type === 'receipt') {
      check(
        seller &&
          ['reference_submitted', 'advance_reference_submitted'].includes(
            o.payment_status,
          ),
      )
      patch = o.advance_required
        ? { advance_paid: true, payment_status: 'advance_confirmed' }
        : { payment_status: 'merchant_confirmed' }
      title = 'Receipt confirmed by artisan'
    } else throw Error('Unknown order update.')
    const result = await db.update('Order', o.id, patch)
    await notify(
      seller ? o.buyer_id : o.seller_id,
      title,
      o.product_title,
      '/order/' + o.id,
    )
    return result
  }
  if (action === 'quote') {
    const r = await get('OrderRequest', d.id)
    check(
      r.seller_id === id &&
        r.status === 'pending' &&
        ['accepted', 'quoted', 'declined'].includes(d.status),
    )
    const quote = d.status === 'quoted' ? amount(d.quote) : 0
    const result = await db.update('OrderRequest', r.id, {
      status: d.status,
      quote,
    })
    await notify(
      r.buyer_id,
      'Request ' + d.status,
      r.product_title + (quote ? ' · ₹' + quote : ''),
      '/order-requests',
    )
    return result
  }
  if (action === 'message') {
    const c = await get('Conversation', d.id)
    check([c.buyer_id, c.seller_id].includes(id))
    const text = required(d.text, 1500),
      client_id = required(d.client_id)
    if ((await db.filter('Message', { sender_id: id, client_id })).length)
      return
    const m = await db.create('Message', {
      conversation_id: c.id,
      buyer_id: c.buyer_id,
      seller_id: c.seller_id,
      sender_id: id,
      sender_name: name,
      text,
      client_id,
    })
    await db.update('Conversation', c.id, { last_message: text })
    await notify(
      c.buyer_id === id ? c.seller_id : c.buyer_id,
      name,
      text.slice(0, 90),
      '/chat/' + c.id,
    )
    return m
  }
  const p = await get('Product', d.id)
  check(
    !p.hidden && p.seller_id !== id,
    'Choose a different artisan’s product.',
  )
  const fields = {
    ...buyer,
    product_id: p.id,
    seller_id: p.seller_id,
    product_title: p.title,
    artisan_name: p.artisan_name,
  }
  if (action === 'request') {
    const r = await db.create('OrderRequest', {
      ...fields,
      ...pick(
        d,
        'color size material customization logo packaging budget deadline delivery_location special_instructions',
      ),
      quantity: amount(d.quantity, 100000),
      status: 'pending',
    })
    await notify(p.seller_id, 'Custom request', p.title, '/order-requests')
    return r
  }
  if (action === 'chat') {
    const [existing] = await db.filter('Conversation', {
      buyer_id: id,
      product_id: p.id,
    })
    return (
      existing || db.create('Conversation', { ...fields, last_message: '' })
    )
  }
  if (action === 'review') {
    const [previous] = await db.filter('Review', {
      buyer_id: id,
      product_id: p.id,
    })
    check(!previous, 'You already reviewed this craft.')
    return db.create('Review', {
      ...fields,
      rating: amount(d.rating, 5),
      body: required(d.body, 1000),
      ...pick(d, 'title quality packaging authenticity delivery'),
    })
  }
  throw Error('Unknown action.')
}
