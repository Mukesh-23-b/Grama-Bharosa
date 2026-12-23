import wheel from '../assets/wheel.jpg'
import loom from '../assets/loom.jpg'
import { cloud } from '../lib/data'
import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ShoppingBag,
  Mic,
  Handshake,
  PackageCheck,
  Store,
  MessageCircle,
  Search,
  HeartHandshake,
  Globe2,
} from 'lucide-react'
import { motion } from 'framer-motion'
import { useShop } from '../lib/store'
import { hero, photo, money, catalog } from '../lib/catalog'
import { Brand, Grid, Motif, Orb, Modal } from '../components/UI'
const steps = [
  [
    Store,
    'Makers list their work',
    'A photo and a few spoken words help an artisan prepare a listing.',
  ],
  [
    Search,
    'You find a craft',
    'Browse by craft, place or material. Ask Oryn in your language.',
  ],
  [
    MessageCircle,
    'Talk to the maker',
    'Discuss the details or request a custom piece.',
  ],
  [
    Handshake,
    'Agree on a price',
    'Make an offer and confirm payment terms together.',
  ],
  [
    PackageCheck,
    'Follow your order',
    'Track the piece from the workshop to your door.',
  ],
]
export default function Landing() {
  const { t, products, add, go } = useShop(),
    [quick, setQuick] = useState(null)
  const list = products.length ? products : catalog
  return (
    <>
      <section className="hero">
        <div className="wrap composition">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="heroText"
          >
            <div className="eyebrow">
              <span className="rule" />
              GRAMA BHAROSA
            </div>
            <h1>
              {t('From Their Hands.')}
              <br />
              <em>{t('To The World.')}</em>
            </h1>
            <p>
              {t(
                'Discover handcrafted pieces from rural India, made with care and sold directly by the artisans.',
              )}
            </p>
            <div className="row ctas">
              <Link to="/marketplace" className="btn clay">
                <ShoppingBag size={20} />
                {t('Explore marketplace')}
              </Link>
              <Link to="/agent" className="btn oryn">
                <Orb />
                {t('Ask Oryn')}
              </Link>
            </div>
          </motion.div>
          <div className="galleryArt">
            <Motif large />
            <div className="arch">
              <img
                src={wheel}
                alt="A potter shaping a terracotta vessel on the wheel"
              />
            </div>
            {[0, 1].map((i) => (
              <button
                key={i}
                className={'floatPic fp' + i}
                onClick={() =>
                  products.length
                    ? setQuick(products[i] || products[0])
                    : go('/marketplace')
                }
                aria-label={'Preview ' + (list[i] || list[0]).title}
              >
                <img src={photo(list[i] || list[0])} alt="" />
              </button>
            ))}
            <span className="spark s1" />
            <span className="spark s2" />
            <span className="spark s3" />
          </div>
        </div>
      </section>
      <section className="wrap feature">
        <div className="row spread sectionTitle">
          <h2>
            {t('Featured crafts')}
            <span className="flourish" />
          </h2>
          <Link to="/marketplace" className="link">
            {t('View all')}
          </Link>
        </div>
        {products.length ? (
          <Grid items={products.slice(0, 4)} />
        ) : (
          <p>
            The shop is ready for its first craft.{' '}
            <Link className="link" to="/seller">
              Open a workshop
            </Link>
          </p>
        )}
      </section>
      <section className="process">
        <div className="wrap">
          <h2>{t('How it works')}</h2>
          <div className="steps">
            {steps.map(([Icon, title, body]) => (
              <div key={title}>
                <Icon size={28} />
                <h3>{title}</h3>
                <p>{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      {products.length > 0 && (
        <section className="feature">
          <div className="wrap sectionTitle">
            <h2>{t('From the workshops')}</h2>
          </div>
          <div className="strip">
            <div>
              {[...products.slice(0, 10), ...products.slice(0, 10)].map(
                (p, i) => (
                  <button key={i} onClick={() => setQuick(p)}>
                    <img alt="" src={photo(p)} />
                    <span>
                      {p.title}
                      <b>{money(p.price)}</b>
                    </span>
                  </button>
                ),
              )}
            </div>
          </div>
        </section>
      )}
      <section className="wrap story">
        <img src={loom} alt="Weaving on a traditional loom" />
        <div>
          <div className="kicker">{t('Direct from the artisan')}</div>
          <h2>{t('Every craft has a maker.')}</h2>
          <p>
            Ask who carved the wood, how the dye was mixed or whether a pattern
            can be made in another colour. Here the artisan answers you directly
            and sets their own price.
          </p>
          <div className="row tags">
            <span>
              <HeartHandshake />
              No middlemen
            </span>
            <span>
              <Globe2 />
              12 languages
            </span>
            <span>
              <Mic />
              Voice search
            </span>
          </div>
          <Link className="btn" to="/seller">
            {t('Start selling')}
          </Link>
        </div>
      </section>
      <footer>
        <div className="wrap row spread">
          <Brand />
          <Link to="/marketplace">{t('Marketplace')}</Link>
          <Link to="/maps">{t('Artisan map')}</Link>
          <Link to="/agent">{t('Ask Oryn')}</Link>
        </div>
        {!cloud && (
          <div className="wrap demoNote">
            Local preview · Sample artisans, AI product images, ratings and prices. Orders stay on
            this device.
          </div>
        )}
      </footer>
      {quick && (
        <Modal title={quick.title} close={() => setQuick(null)}>
          <img className="preview" alt={quick.title} src={photo(quick)} />
          <p>
            {quick.artisan_name} · {quick.village}, {quick.state}
          </p>
          <p>{quick.description}</p>
          <h3>{money(quick.price)}</h3>
          <div className="row">
            <Link className="btn outline grow" to={'/product/' + quick.id}>
              View craft
            </Link>
            <button
              className="btn grow"
              onClick={() => {
                add(quick)
                setQuick(null)
              }}
            >
              {t('Add to bag')}
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}
