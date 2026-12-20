import { Link, NavLink, Route, Routes } from 'react-router'
import Incidents from './pages/Incidents.jsx'
import IncidentDetail from './pages/IncidentDetail.jsx'
import NewIncident from './pages/NewIncident.jsx'
import Services from './pages/Services.jsx'

export default function App() {
  return (
    <>
      <header className="topbar">
        <div className="wrap">
          <Link to="/" className="brand">
            <img src="/icon.svg" alt="" width="26" height="26" />
            Blip
          </Link>
          <nav>
            <NavLink to="/" end>Incidents</NavLink>
            <NavLink to="/services">Services</NavLink>
          </nav>
          <Link to="/new" className="button">Report<span> incident</span></Link>
        </div>
      </header>
      <main className="wrap">
        <Routes>
          <Route path="/" element={<Incidents />} />
          <Route path="/new" element={<NewIncident />} />
          <Route path="/incidents/:id" element={<IncidentDetail />} />
          <Route path="/services" element={<Services />} />
          <Route path="*" element={<p className="empty">There’s nothing at this address. <Link to="/">Go to incidents</Link></p>} />
        </Routes>
      </main>
    </>
  )
}
