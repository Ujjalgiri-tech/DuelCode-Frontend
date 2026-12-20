import { AuthProvider } from './context/AuthContext'
import { AuthModalProvider } from './context/AuthModalContext'
import { ThemeProvider } from './context/ThemeContext'
import { AppRoutes } from './routes/AppRoutes'

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AuthModalProvider>
          {/* AuthModal is rendered inside AppRoutes' RootLayout so it has
              router context (its forms call useNavigate). */}
          <AppRoutes />
        </AuthModalProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}

export default App
