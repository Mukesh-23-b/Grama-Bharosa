import React, { useState, useEffect } from 'react'
import { Routes, Route, NavLink, useLocation, Navigate } from 'react-router-dom'
import {
  Menu,
  UserRound,
  Heart,
  ShoppingBag,
  Moon,
  Sun,
  Bell,
  MessageCircle,
  Store,
  Package,
  ClipboardList,
  ShieldCheck,
  MapPin,
  LogOut,
} from 'lucide-react'
import { useShop } from './lib/store'
import { cloud, session } from './lib/data'
import { Brand, Language, Empty, Modal, Bag, Orb, Motif } from './components/UI'
import Landing from './pages/Landing'
import { Market, Product } from './pages/Market'
import { Auth, Onboarding, DemoSwitch } from './pages/Auth'
import { Orders, Tracking, Requests, Checkout } from './pages/Orders'
import { Seller, Admin, Notifications, Chat, Maps } from './pages/Workshop'
import Agent from './pages/Agent'
function Header() {
  const {
    user,
    t,
    setPanel,
    panel,
    cart,
    dark,
    setDark,
    logout,
    db,
    go,
    profile,
    run,
  } = useShop()
  const unread = db.Notification.filter((n) => !n.read).length
  const links = [
    ['/', 'Home'],
    ['/marketplace', 'Marketplace'],
    ['/maps', 'Artisan map'],
    ['/seller', user?.kind === 'artisan' ? 'My workshop' : 'Sell with us'],
  ]
  const menu = [
    ['/wishlist', 'Saved', Heart],
    ['/orders', 'Orders', Package],
    ['/order-requests', 'Custom requests', ClipboardList],
    ['/chat', 'Messages', MessageCircle],
    ['/notifications', 'Notifications', Bell],
    ['/seller', 'My workshop', Store],
    ['/maps', 'Artisan map', MapPin],
    ...(user?.role === 'admin' ? [['/admin', 'Admin', ShieldCheck]] : []),
  ]
  const theme = (
    <button
      className="icon theme"
      aria-label="Toggle theme"
      onClick={() => setDark(!dark)}
    >
      {dark ? <Sun /> : <Moon />}
    </button>
  )
  const nav = links.map(([href, title]) => (
    <NavLink key={href} to={href} onClick={() => setPanel('')}>
      {t(title)}
    </NavLink>
  ))
  return (
    <>
      <header>
        <div className="wrap navline">
          <button
            className="icon mobile"
            aria-label="Open menu"
            onClick={() => setPanel('menu')}
          >
            <Menu />
          </button>
          <Brand />
          <nav>{nav}</nav>
          <div className="tools row">
            <Language />
            {theme}
            <button
              className="icon saveBtn"
              aria-label={t('Saved')}
              onClick={() => go('/wishlist')}
            >
              <Heart />
            </button>
            <button
              className="icon"
              aria-label={t('Your bag')}
              onClick={() => setPanel('bag')}
            >
              <ShoppingBag />
              {cart.length > 0 && (
                <b className="dot">
                  {cart.reduce((s, p) => s + p.quantity, 0)}
                </b>
              )}
            </button>
            <button
              className="login"
              aria-label={user ? 'Account' : t('Sign in')}
              onClick={() => (user ? setPanel('account') : go('/login'))}
            >
              <UserRound size={18} />
              <span>
                {user ? (user.name || 'Account').split(' ')[0] : t('Sign in')}
              </span>
              {unread > 0 && <b className="dot">{unread}</b>}
            </button>
          </div>
        </div>
      </header>
      {panel === 'bag' ? (
        <Bag />
      ) : (
        panel && (
          <Modal
            title={user?.name || 'Grama Bharosa'}
            close={() => setPanel('')}
            drawer
          >
            <div className="row spread">
              <Language />
              {theme}
            </div>
            {panel === 'menu' && <div className="mobileLinks">{nav}</div>}
            <div className="menuList">
              {menu.map(([href, title, Icon]) => (
                <button key={href} onClick={() => go(href)}>
                  <Icon />
                  {t(title)}
                  {title === 'Notifications' && !!unread && ' (' + unread + ')'}
                </button>
              ))}
              <button onClick={() => go('/agent')}>
                <Orb />
                {t('Ask Oryn')}
              </button>
            </div>
            {user?.email && !cloud && (
              <label className="row">
                <input
                  type="checkbox"
                  checked={!!user.mfa}
                  onChange={(e) => {
                    const mfa = e.target.checked
                    run(() => profile({ mfa }))
                  }}
                />
                Simulate two-step sign-in
              </label>
            )}
            {user ? (
              <button className="btn outline" onClick={logout}>
                <LogOut />
                {t('Sign out')}
              </button>
            ) : (
              <button className="btn" onClick={() => go('/login')}>
                {t('Sign in')}
              </button>
            )}
            <DemoSwitch />
          </Modal>
        )
      )}
    </>
  )
}
function Gate({ children }) {
  const { user } = useShop(),
    loc = useLocation()
  return user ? (
    children
  ) : (
    <Navigate
      to={'/login?next=' + encodeURIComponent(loc.pathname + loc.search)}
      replace
    />
  )
}
function Splash() {
  const [active, show] = useState(
    () => !session('gbIntro') && location.hash.length < 3,
  )
  useEffect(() => {
    session('gbIntro', '1')
    const timer = setTimeout(() => show(false), 850)
    return () => clearTimeout(timer)
  }, [])
  return active ? (
    <div className="splash">
      <Motif />
      <h2>Grama Bharosa</h2>
      <svg viewBox="0 0 600 110">
        <path d="M0 50 Q75 0 150 50T300 50T450 50T600 50V110H0Z" />
      </svg>
    </div>
  ) : null
}
export default function App() {
  const { user, t, go, loading } = useShop(),
    loc = useLocation()
  const agent = loc.pathname === '/agent'
  const protectedRoutes = {
    '/checkout': Checkout,
    '/orders': Orders,
    '/order/:id': Tracking,
    '/order-requests': Requests,
    '/chat': Chat,
    '/chat/:conversationId': Chat,
    '/seller': Seller,
    '/admin': Admin,
    '/notifications': Notifications,
  }
  return (
    <>
      <Splash />
      {!agent && <Header />}
      {user && !user.profile_complete ? (
        <Onboarding />
      ) : (
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/marketplace" element={<Market key="market" />} />
          <Route path="/wishlist" element={<Market key="saved" savedOnly />} />
          <Route path="/product/:id" element={<Product key={loc.pathname} />} />
          <Route path="/maps" element={<Maps />} />
          <Route path="/agent" element={<Agent />} />
          {[
            'login',
            'register',
            'forgot-password',
            'reset-password',
            'mfa',
          ].map((k) => (
            <Route
              key={k}
              path={'/' + k}
              element={user ? <Navigate to="/" replace /> : <Auth key={k} />}
            />
          ))}
          {Object.entries(protectedRoutes).map(([path, Page]) => (
            <Route
              key={path}
              path={path}
              element={
                <Gate>
                  {loading ? (
                    <div className="loader" />
                  ) : (
                    <Page key={loc.pathname} />
                  )}
                </Gate>
              }
            />
          ))}
          <Route path="*" element={<Empty title="Page not found" />} />
        </Routes>
      )}
      {!agent && loc.pathname !== '/' && !loc.pathname.startsWith('/chat') && (
        <button
          aria-label={t('Ask Oryn')}
          className="ask"
          onClick={() => go('/agent')}
        >
          <Orb />
        </button>
      )}
    </>
  )
}
