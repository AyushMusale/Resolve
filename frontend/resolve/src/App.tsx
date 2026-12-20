import { useCallback, useEffect, useState } from 'react'
import { FloatingMenu } from './components/FloatingMenu'
import { AdminLoginPage } from './pages/AdminLoginPage'
import { AdminPage } from './pages/AdminPage'
import { HomePage } from './pages/HomePage'
import { MyTicketsPage } from './pages/MyTicketsPage'

function scrollToSection(id: string) {
  const prefersReduced = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches
  document.getElementById(id)?.scrollIntoView({
    behavior: prefersReduced ? 'auto' : 'smooth',
    block: 'start',
  })
}

function App() {
  const [pathname, setPathname] = useState(() => window.location.pathname)

  useEffect(() => {
    const handlePopState = () => setPathname(window.location.pathname)
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  const navigate = useCallback((path: string, sectionId?: string) => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path)
      setPathname(path)
    }
    if (sectionId) {
      requestAnimationFrame(() => scrollToSection(sectionId))
    } else {
      window.scrollTo({ top: 0 })
    }
  }, [])

  const goToLogin = useCallback(() => navigate('/login'), [navigate])
  const goToAdmin = useCallback(() => navigate('/admin'), [navigate])
  const goHome = useCallback(() => navigate('/', 'home'), [navigate])
  const goRaiseTicket = useCallback(
    () => navigate('/', 'raise-ticket'),
    [navigate]
  )
  const goMyTickets = useCallback(() => navigate('/my-tickets'), [navigate])

  if (pathname === '/login') {
    return <AdminLoginPage onSuccess={goToAdmin} onBackHome={goHome} />
  }

  if (pathname === '/admin') {
    return <AdminPage onRedirectLogin={goToLogin} />
  }

  return (
    <>
      <FloatingMenu
        onNavigateHome={goHome}
        onNavigateRaiseTicket={goRaiseTicket}
        onNavigateMyTickets={goMyTickets}
      />

      {pathname === '/my-tickets' ? (
        <MyTicketsPage
          onBackHome={goHome}
          onRaiseTicket={goRaiseTicket}
        />
      ) : (
        <HomePage
          onNavigateMyTickets={goMyTickets}
          onScrollToSection={scrollToSection}
        />
      )}
    </>
  )
}

export default App
