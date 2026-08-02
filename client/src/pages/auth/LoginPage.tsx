import React, { useState, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Apple } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Card } from '../../components/ui/Card'

type Role = 'customer' | 'merchant' | 'superadmin'

interface RoleConfig {
  bgClass: string
  icon: string
  heading: string
  subtext: string
  badgeLabel: string | null
  ctaLabel: string
  showGuestSocial: boolean
  title: string
}

const roleConfig: Record<Role, RoleConfig> = {
  customer: {
    bgClass: 'bg-[var(--color-surface)]',
    icon: '🍔',
    heading: 'Sign in to order',
    subtext: 'Welcome back! Order your favourites.',
    badgeLabel: null,
    ctaLabel: 'Sign In',
    showGuestSocial: true,
    title: 'Burger Republic — Customer Login',
  },
  merchant: {
    bgClass: 'bg-[var(--color-primary-light)]',
    icon: '🏪',
    heading: 'Owner Portal',
    subtext: 'Manage your restaurant — orders, stats, menu',
    badgeLabel: 'Owner',
    ctaLabel: 'Sign In to Owner Portal',
    showGuestSocial: false,
    title: 'Burger Republic — Owner Portal',
  },
  superadmin: {
    bgClass: 'bg-[var(--color-secondary)]',
    icon: '🛡️',
    heading: 'Platform Administration',
    subtext: 'Super Admin — manage users, businesses, and platform settings',
    badgeLabel: 'Super Admin',
    ctaLabel: 'Sign In to Admin Panel',
    showGuestSocial: false,
    title: 'Burger Republic — Platform Administration',
  },
}

interface LoginPageProps {
  role?: Role
}

export function LoginPage({ role = 'customer' }: LoginPageProps) {
  const config = roleConfig[role]
  const { login, loginAsGuest } = useAuth()
  const [searchParams] = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const returnUrl = searchParams.get('return') ?? undefined

  useEffect(() => {
    document.title = config.title
  }, [config.title])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      await login(email, password, returnUrl)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  const handleGuest = async () => {
    setError(null)
    setLoading(true)
    try {
      await loginAsGuest()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Guest login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={`min-h-screen flex items-center justify-center ${config.bgClass} px-4`}>
      <Card className="w-full max-w-md" padding="lg">
        <div className="text-center mb-6">
          <span className="text-4xl">{config.icon}</span>
          <div className="flex items-center justify-center gap-2 mt-2">
            <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">{config.heading}</h1>
            {config.badgeLabel && (
              <span className="rounded-full px-2 py-0.5 text-xs font-medium bg-[var(--color-primary)] text-white">
                {config.badgeLabel}
              </span>
            )}
          </div>
          <p className="text-sm text-[var(--color-text-secondary)] mt-1">{config.subtext}</p>
        </div>

        {error && (
          <div className="bg-[var(--color-error)]/10 text-[var(--color-error)] px-4 py-2 rounded-[var(--radius-md)] text-sm mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
          />
          <Input
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Your password"
            required
          />
          <Button type="submit" variant="primary" size="lg" className="w-full" loading={loading}>
            {config.ctaLabel}
          </Button>
        </form>

        {config.showGuestSocial && (
          <div className="mt-4 space-y-3">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[var(--color-border)]" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-[var(--color-surface-raised)] px-2 text-[var(--color-text-secondary)]">or</span>
              </div>
            </div>

            <Button variant="outline" size="lg" className="w-full" onClick={handleGuest} loading={loading}>
              Continue as Guest
            </Button>

            <Button variant="ghost" size="lg" className="w-full" onClick={handleGuest} loading={loading}>
              <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
              Login with Google
            </Button>

            <Button variant="ghost" size="lg" className="w-full" onClick={handleGuest} loading={loading}>
              <Apple className="w-5 h-5 mr-2" />
              Login with Apple
            </Button>
          </div>
        )}

        {role === 'customer' && (
          <>
            <p className="text-center text-sm text-[var(--color-text-secondary)] mt-6">
              Don't have an account?{' '}
              <Link to="/register" className="text-[var(--color-primary)] font-medium hover:underline">
                Register
              </Link>
            </p>
            <p className="text-center text-xs text-[var(--color-text-secondary)] mt-2">
              Owner or admin?{' '}
              <Link to="/merchant/login" className="text-[var(--color-text-secondary)] hover:underline">
                Staff login
              </Link>
            </p>
          </>
        )}
      </Card>
    </div>
  )
}
