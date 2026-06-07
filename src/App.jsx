import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Home from './pages/Home'
import Setup from './pages/Setup'
import CheckIn from './pages/CheckIn'
import Deposit from './pages/Deposit'
import './App.css'

export default function App() {
  return (
    <BrowserRouter>
      <div className="app">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/setup" element={<Setup />} />
          <Route path="/checkin" element={<CheckIn />} />
          <Route path="/deposit" element={<Deposit />} />
        </Routes>
      </div>
    </BrowserRouter>
  )
}
