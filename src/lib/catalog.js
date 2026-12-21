import hero from '../assets/potter.webp'
export { hero }
const images = import.meta.glob('../assets/p*.webp', {
  eager: true,
  import: 'default',
})
export const photo = (p) =>
  p?.image_url || images['../assets/p' + p?.art + '.webp'] || hero
export const money = (n) =>
  '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })
export const categories = [
  'Pottery',
  'Textiles',
  'Basketry',
  'Jewellery',
  'Woodcraft',
  'Metalwork',
  'Paintings',
]
export const catalog = [
  [
    'Jaipur Blue Pottery Vase',
    1450,
    0,
    'Meera Devi',
    'Jaipur',
    'Rajasthan',
    26.91,
    75.79,
    'Quartz & glass',
    'Cobalt flowers are painted by hand on a rounded ivory vase. Display it on a shelf or add a few dried stems.',
    1850,
    4.9,
  ],
  [
    'Banarasi Silk Saree',
    4850,
    1,
    'Anita Verma',
    'Varanasi',
    'Uttar Pradesh',
    25.32,
    82.97,
    'Silk & zari',
    'A rich red drape with golden floral motifs and an intricately woven border. The silk catches the light with every fold.',
    6200,
    4.8,
  ],
  [
    'Handwoven Cane Basket',
    890,
    2,
    'Rina Das',
    'Barpeta',
    'Assam',
    26.32,
    91,
    'Natural cane',
    'A generous carry handle and a close, even weave make this a light companion for market mornings.',
    1200,
    4.7,
  ],
  [
    'Silver Peacock Jhumkas',
    1850,
    3,
    'Kavita Soni',
    'Udaipur',
    'Rajasthan',
    24.58,
    73.68,
    'Silver & pearls',
    'Bell-shaped earrings finished with tiny pearl drops. The darkened recesses bring out each delicate pattern.',
    2300,
    4.9,
  ],
  [
    'Terracotta Water Pot',
    720,
    0,
    'Meera Devi',
    'Jaipur',
    'Rajasthan',
    26.91,
    75.79,
    'Natural clay',
    'A wheel-thrown earthen pot with a carved shoulder and a soft, unglazed finish.',
    950,
    4.8,
  ],
  [
    'Indigo Cotton Stole',
    950,
    1,
    'Ravi Kumar',
    'Bagru',
    'Rajasthan',
    26.81,
    75.55,
    'Cotton & indigo',
    'Light hand-blocked cotton with soft fringes and repeating botanical prints.',
    1350,
    4.7,
  ],
  [
    'Carved Wooden Elephant',
    1290,
    4,
    'Gopal Rao',
    'Mysuru',
    'Karnataka',
    12.3,
    76.64,
    'Teak wood',
    'Openwork carving reveals a fine lattice on the back of this small wooden elephant.',
    1650,
    4.8,
  ],
  [
    'Brass Peacock Diya',
    1590,
    5,
    'Lakshmi Iyer',
    'Kumbakonam',
    'Tamil Nadu',
    10.96,
    79.38,
    'Brass',
    'A hand-finished standing oil lamp topped with a finely detailed peacock.',
    1900,
    4.9,
  ],
  [
    'Madhubani Peacock Painting',
    2200,
    6,
    'Sita Jha',
    'Madhubani',
    'Bihar',
    26.35,
    86.07,
    'Handmade paper',
    'Fine ink lines and earthy pigments frame a peacock in a field of curling leaves.',
    2800,
    4.9,
  ],
].map(
  (
    [
      title,
      price,
      c,
      artisan_name,
      village,
      state,
      lat,
      lng,
      material,
      description,
      reference,
      rating,
    ],
    i,
  ) => ({
    id: 'c' + i,
    art: i,
    title,
    price,
    category: categories[c],
    artisan_name,
    village,
    state,
    lat,
    lng,
    material,
    description,
    reference,
    rating,
    seller_id: 'maker' + (i === 4 ? 0 : i),
    story:
      artisan_name +
      ' makes each piece in ' +
      village +
      ', ' +
      state +
      '. Small differences in colour and texture reflect the work of the hand.',
  }),
)
export const actors = [
  {
    id: 'buyer',
    name: 'Asha',
    kind: 'buyer',
    village: 'Bhimavaram',
    state: 'Andhra Pradesh',
  },
  ...catalog
    .filter((p) => p.art !== 4)
    .map((p) => ({
      id: p.seller_id,
      name: p.artisan_name,
      village: p.village,
      state: p.state,
      kind: 'artisan',
      craft: p.category,
      lat: p.lat,
      lng: p.lng,
    })),
  { id: 'admin', name: 'Preview admin', kind: 'admin', role: 'admin' },
].map((u) => ({ ...u, profile_complete: true }))
export function matching(products, input) {
  const text = input.trim().toLowerCase()
  const q = text.replace(/(under|below|less than|లోపు|से कम)\s*₹?\s*(\d+)/gi, '')
  const max = Number(
    text.match(/(?:under|below|less than|లోపు|से कम)\s*₹?\s*(\d+)/i)?.[1] ||
      Infinity,
  )
  const terms = q
    .split(/[^\p{L}\p{M}]+/u)
    .filter(
      (w) =>
        w.length > 2 &&
        !'show me the some would like buy order for find please want handmade get need with'
          .split(' ')
          .includes(w),
    )
    .map(
      (w) =>
        ({
          చీర: 'saree',
          చీరలు: 'saree',
          బుట్ట: 'basket',
          కుండ: 'pot',
          కుండలు: 'pot',
          నగలు: 'jewellery',
          చెక్క: 'wood',
          సారీ: 'saree',
          साड़ी: 'saree',
          गमला: 'vase',
          बर्तन: 'pot',
          கூடை: 'basket',
          சேலை: 'saree',
          ಸೀರೆ: 'saree',
          শাড়ি: 'saree',
          sari: 'saree',
          jewelry: 'jewellery',
        })[w] || w.replace(/s$/, ''),
    )
  return products
    .filter((p) => p.price <= max)
    .map((p) => [
      p,
      terms.filter((t) =>
        [p.title, p.category, p.village, p.state, p.material, p.artisan_name]
          .join(' ')
          .toLowerCase()
          .includes(t),
      ).length,
    ])
    .filter(([, n]) => !terms.length || n)
    .sort((a, b) => b[1] - a[1])
    .map(([p]) => p)
}
