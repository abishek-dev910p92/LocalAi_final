import React from 'react'
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom'
import Header from './components/Header'
import Footer from './components/Footer'
import BottomNavigation from './components/BottomNavigation'
import Home from './pages/Home'
import About from './pages/About'
import Contact from './pages/Contact'
import Login from './pages/Login'
import Register from './pages/Register'
import Profile from './pages/Profile'
import ReportDashboard from './pages/ReportDashboard'
import Category from './pages/Category'
import PostDetail from './pages/PostDetail'
import NotFound from './pages/NotFound'
import { AuthProvider } from './auth/AuthContext'
import RequireAuth from './auth/RequireAuth'
import PrivacyPolicy from './pages/privacy_policy'
import Report from './components/Report'
function AppContent() {
  const location = useLocation()
  const isLoginPage = location.pathname === '/login'
  
  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-blue-50 via-white to-blue-100">
      {!isLoginPage && location.pathname !== '/register' && <Header />}
      
      <main className="flex-1">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/privacy-policy" element={<PrivacyPolicy />} />
            <Route path="/profile" element={<RequireAuth><Profile /></RequireAuth>} />
            <Route path="/reports" element={<RequireAuth><ReportDashboard /></RequireAuth>} />
            <Route path="/:category" element={<Category />} />
            <Route path="/:category/:slug" element={<PostDetail />} />
            <Route path="/incidents/:id" element={<PostDetail />} />
            <Route path="/report" element={<Report />} />
            <Route path="/404" element={<NotFound />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
      
      <Footer />
      <BottomNavigation />
    </div>
  )
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </Router>
  )
}

export default App
