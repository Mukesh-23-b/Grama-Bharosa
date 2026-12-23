import { matching, money } from './catalog'
export function respond(products, raw, rows, lang) {
  const q = raw
    .toLowerCase()
    .replace(/(\d),(?=\d{3})/g, '$1')
    .replace(/[?!.,]+$/, '')
    .trim()
  const te =
    lang === 'te' ||
    /[\u0c00-\u0c7f]|\b(evaru|entha|rendu|kavali|chupinchu|chesaru)\b/.test(q)
  const say = (a, b) => (te ? b : a)
  const out = (reply, list = [], n = 1) => ({ reply, list, n })
  const previous = [...rows].reverse().find((r) => r.list.length)
  const item = previous?.list[/second/.test(q) ? 1 : 0]
  if (
    /^(hi|hey|hello|good morning|good afternoon|namaste|నమస్కారం|హాయ్|హలో)(?:$| )/.test(
      q,
    ) &&
    q.split(' ').length <= 2
  )
    return out(
      say(
        "Hi, I'm Oryn! What are you looking for today? Try a vase, a saree or a gift under ₹1,500.",
        'నమస్కారం! మీకు ఏం కావాలి? చీరలు, కుండలు లేదా బహుమతులు చూపించగలను.',
      ),
    )
  if (/^(thanks|thank you|ధన్యవాదాలు)/.test(q))
    return out(
      say(
        "You're welcome! Would you like to see another craft?",
        'సంతోషం! ఇంకేమైనా చూపించనా?',
      ),
    )
  if (/who are you|what can you do|^help$|how are you/.test(q))
    return out(
      say(
        "I'm Oryn, your shopping guide. Tell me a craft or a budget. Then ask who made it or how much two would cost.",
        'నేను ఓరిన్. మీకు కావలసిన వస్తువు లేదా బడ్జెట్ చెప్పండి.',
      ),
    )
  const normalized = q
    .replace(/కుండీలు|ఫ్లవర్ వాజ్|వాజ్|వేస్|vases/g, 'vase')
    .replace(/చీరలు|cheeralu/g, 'saree')
    .replace(/బుట్టలు/g, 'basket')
    .replace(/(\d+)\s*(?:రూపాయల|rupees)?\s*(?:లోపు|lopu)/g, 'under $1')
    .replace(/up to|within|budget of|cheaper than/g, 'under')
  const limit = Number(
    normalized.match(
      /(?:under|below|less than)\s*(?:₹|rs\.?|rupees)?\s*(\d+)/,
    )?.[1] || Infinity,
  )
  const counts = { one: 1, two: 2, three: 3, four: 4, five: 5, rendu: 2 }
  const count = q
    .replace(/(?:under|below|within|up to|less than)\s*₹?\s*\d+/g, '')
    .match(/\b(one|two|three|four|five|rendu|\d{1,2})\b/)?.[1]
  const n = Math.max(
    1,
    Number(counts[count] || count || (/రెండు/.test(q) ? 2 : 1)),
  )
  const maker =
    !!(item && /^(yes|yes please|అవును|చెప్పు)$/.test(q)) ||
    /who (made|makes|is the)|seller|maker|artisan|evaru|ఎవరు/.test(q)
  const detail =
    /tell me more|material|made of|details|where is|where does|where was/.test(
      q,
    )
  const cost = /how much|cost|price|total|entha|ఎంత|ధర/.test(q)
  const cheaper = /cheaper|less expensive|cheapest/.test(q)
  let term = normalized
    .replace(/(?:under|below|less than)\s*(?:₹|rs\.?|rupees)?\s*\d+/g, '')
    .replace(
      /\b(one|two|three|four|five|gift|gifts|options|anything|something|rendu|chupinchu|kavali|how|much|does|cost|price|total|made|who|the|this|that|about|tell|seller|maker|artisan|cheapest|cheaper|can|you|recommend|give|and|are|there|any)\b/g,
      ' ',
    )
    .replace(/నాకు|చూపించు|కావాలి|రెండు|చూపించండి|ధర|ఎంత|ఎవరు/g, ' ')
    .trim()
  let list = term ? matching(products, term) : []
  const direct = item && /^(yes|yes please|అవును|చెప్పు)$/.test(q) ? item : list[0] || item
  if ((maker || detail || cost) && !cheaper && limit === Infinity) {
    if (!direct)
      return out(
        say(
          'Which item do you mean? Try “Jaipur vase”.',
          'ఏ వస్తువు గురించి అడుగుతున్నారు?',
        ),
      )
    const p = direct
    if (maker)
      return out(
        say(
          p.artisan_name +
            ' makes the ' +
            p.title +
            ' in ' +
            p.village +
            ', ' +
            p.state +
            '.',
          p.title +
            ' తయారు చేసినవారు ' +
            p.artisan_name +
            '. ఊరు ' +
            p.village +
            '.',
        ),
      )
    if (detail)
      return out(
        [p.title, p.material, p.village, p.description]
          .filter(Boolean)
          .join(' · '),
      )
    return out(
      say(
        p.title +
          ' costs ' +
          money(p.price) +
          ' each. ' +
          (n > 1
            ? n + ' would cost ' + money(n * p.price) + ' before delivery.'
            : ''),
        p.title +
          ' ఒక్కటి ' +
          money(p.price) +
          '. మొత్తం ' +
          money(n * p.price) +
          '.',
      ),
      [p],
      n,
    )
  }
  if (
    !term ||
    /^(?:\d+|cheaper|less expensive|show me|anything|something|some|a|please|\s)+$/.test(
      term,
    ) ||
    (/gift/.test(q) && !list.length)
  )
    list = products
  if (cheaper && item && !/cheapest/.test(q))
    list = products.filter((p) => p.price < item.price)
  if (cheaper) list = [...list].sort((a, b) => a.price - b.price)
  list = list
    .filter((p) => p.price * (/total|altogether/.test(q) ? n : 1) <= limit)
    .slice(0, 5)
  if (!list.length)
    return out(
      say(
        "I couldn't find a match. Try a different craft or a higher budget.",
        'సరిపోయే వస్తువు దొరకలేదు. వేరే వస్తువు లేదా బడ్జెట్ చెప్పండి.',
      ),
    )
  const p = list[0]
  return out(
    say(
      (cheaper ? 'A lower-priced option is ' : 'I found the ') +
        p.title +
        ' for ' +
        money(p.price) +
        ' each. ' +
        (n > 1
          ? n + ' cost ' + money(n * p.price) + ' before delivery. '
          : '') +
        'Would you like to know who made it?',
      p.title +
        ' ఒక్కటి ' +
        money(p.price) +
        '. ' +
        (n > 1 ? 'మొత్తం ' + money(n * p.price) + '. ' : '') +
        'ఎవరు తయారు చేశారో చెప్పనా?',
    ),
    list,
    n,
  )
}
