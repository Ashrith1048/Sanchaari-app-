import { lazy, Suspense, useState } from 'react'
import { MotionConfig } from 'motion/react'
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom'
import { Intro, shouldShowIntro } from './components/Intro'
import { ShareHost } from './components/ShareSheet'
import { AuthProvider } from './lib/auth'
import { I18nProvider } from './lib/i18n'
import { Spinner, ToastProvider } from './components/ui'
import { AppShell } from './components/AppShell'
import { AuthScreen } from './components/AuthScreen'
import Landing from './pages/Landing'
import Home from './pages/app/Home'
import Explore from './pages/app/Explore'
import TripDetail from './pages/app/TripDetail'

const Place = lazy(() => import('./pages/app/Place'))
const PostView = lazy(() => import('./pages/app/Place').then((m) => ({ default: m.PostView })))
const Checkout = lazy(() => import('./pages/app/Checkout'))
const Passport = lazy(() => import('./pages/app/Passport'))
const Room = lazy(() => import('./pages/app/Room'))
const Create = lazy(() => import('./pages/app/Create'))
const Trips = lazy(() => import('./pages/app/Trips'))
const Saved = lazy(() => import('./pages/app/Trips').then((m) => ({ default: m.Saved })))
const Profile = lazy(() => import('./pages/app/Profile'))
const Messages = lazy(() => import('./pages/app/Messages'))
const Thread = lazy(() => import('./pages/app/Messages').then((m) => ({ default: m.Thread })))
const Alerts = lazy(() => import('./pages/app/Alerts'))
const MapPage = lazy(() => import('./pages/app/MapPage'))
const Connect = lazy(() => import('./pages/app/Connect'))
const PassportBook = lazy(() => import('./pages/app/PassportBook'))
const Recap = lazy(() => import('./pages/app/Recap'))
const Follows = lazy(() => import('./pages/app/Follows'))
const Settings = lazy(() => import('./pages/app/Settings'))
const EditProfile = lazy(() => import('./pages/app/Settings').then((m) => ({ default: m.EditProfile })))
const Family = lazy(() => import('./pages/Family'))
const Terms = lazy(() => import('./pages/Legal').then((m) => ({ default: m.Terms })))
const Privacy = lazy(() => import('./pages/Legal').then((m) => ({ default: m.Privacy })))
const Credits = lazy(() => import('./pages/Legal').then((m) => ({ default: m.Credits })))
const H = () => import('./pages/host/Host')
const HostLayout = lazy(() => H().then((m) => ({ default: m.HostLayout })))
const HostApply = lazy(() => H().then((m) => ({ default: m.HostApply })))
const HostDashboard = lazy(() => H().then((m) => ({ default: m.HostDashboard })))
const HostTrips = lazy(() => H().then((m) => ({ default: m.HostTrips })))
const HostRequests = lazy(() => H().then((m) => ({ default: m.HostRequests })))
const HostTripEditor = lazy(() => H().then((m) => ({ default: m.HostTripEditor })))
const HostTripManage = lazy(() => H().then((m) => ({ default: m.HostTripManage })))
const HostPayouts = lazy(() => H().then((m) => ({ default: m.HostPayouts })))
const A = () => import('./pages/admin/Admin')
const AdminLayout = lazy(() => A().then((m) => ({ default: m.AdminLayout })))
const AdminOverview = lazy(() => A().then((m) => ({ default: m.AdminOverview })))
const AdminHosts = lazy(() => A().then((m) => ({ default: m.AdminHosts })))
const AdminTrips = lazy(() => A().then((m) => ({ default: m.AdminTrips })))
const AdminReports = lazy(() => A().then((m) => ({ default: m.AdminReports })))
const AdminContent = lazy(() => A().then((m) => ({ default: m.AdminContent })))
const AdminUsers = lazy(() => A().then((m) => ({ default: m.AdminUsers })))
const AdminPayments = lazy(() => A().then((m) => ({ default: m.AdminPayments })))
const AdminSettings = lazy(() => A().then((m) => ({ default: m.AdminSettings })))
const AdminReview = lazy(() => A().then((m) => ({ default: m.AdminReview })))

function NotFound() {
  return <div className="grid min-h-dvh place-items-center p-8 text-center"><div><p className="font-display text-3xl">This page wandered off.</p><Link to="/" className="mt-4 inline-block font-semibold text-teal-800">Go home</Link></div></div>
}

/** Plays the opening animation once per visit, on the website and the traveller app. */
function IntroGate() {
  const loc = useLocation()
  const [show, setShow] = useState(() => shouldShowIntro(loc.pathname))
  return show ? <Intro onDone={() => setShow(false)} /> : null
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user"><I18nProvider><AuthProvider><ToastProvider><BrowserRouter>
      <IntroGate />
      <ShareHost />
      <Suspense fallback={<Spinner className="py-24" />}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/app/login" element={<AuthScreen portal="traveller" />} />
          <Route path="/app/passport" element={<Passport />} />
          <Route path="/app/u/:handle/passport" element={<PassportBook />} />
          <Route path="/app/recap" element={<Recap />} />
          <Route path="/app" element={<AppShell />}>
            <Route index element={<Home />} />
            <Route path="explore" element={<Explore />} />
            <Route path="place/:slug" element={<Place />} />
            <Route path="trip/:id" element={<TripDetail />} />
            <Route path="checkout/:id" element={<Checkout />} />
            <Route path="room/:id" element={<Room />} />
            <Route path="create" element={<Create />} />
            <Route path="trips" element={<Trips />} />
            <Route path="u/:handle" element={<Profile />} />
            <Route path="u/:handle/follows" element={<Follows />} />
            <Route path="p/:id" element={<PostView />} />
            <Route path="messages" element={<Messages />} />
            <Route path="m/:id" element={<Thread />} />
            <Route path="alerts" element={<Alerts />} />
            <Route path="map" element={<MapPage />} />
            <Route path="connect" element={<Connect />} />
            <Route path="saved" element={<Saved />} />
            <Route path="settings" element={<Settings />} />
            <Route path="settings/profile" element={<EditProfile />} />
          </Route>
          <Route path="/host/login" element={<AuthScreen portal="host" />} />
          <Route path="/host/apply" element={<HostApply />} />
          <Route path="/host" element={<HostLayout />}>
            <Route index element={<HostDashboard />} />
            <Route path="trips" element={<HostTrips />} />
            <Route path="trips/new" element={<HostTripEditor />} />
            <Route path="trips/:id" element={<HostTripManage />} />
            <Route path="trips/:id/edit" element={<HostTripEditor />} />
            <Route path="requests" element={<HostRequests />} />
            <Route path="payouts" element={<HostPayouts />} />
            <Route path="alerts" element={<Alerts host />} />
            <Route path="profile" element={<EditProfile after="/host" />} />
            <Route path="room/:id" element={<Room />} />
          </Route>
          <Route path="/admin/login" element={<AuthScreen portal="admin" />} />
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminOverview />} />
            <Route path="hosts" element={<AdminHosts />} />
            <Route path="trips" element={<AdminTrips />} />
            <Route path="reports" element={<AdminReports />} />
            <Route path="content" element={<AdminContent />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="payments" element={<AdminPayments />} />
            <Route path="settings" element={<AdminSettings />} />
            <Route path="review" element={<AdminReview />} />
          </Route>
          <Route path="/f/:token" element={<Family />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/credits" element={<Credits />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </BrowserRouter></ToastProvider></AuthProvider></I18nProvider></MotionConfig>
  )
}
