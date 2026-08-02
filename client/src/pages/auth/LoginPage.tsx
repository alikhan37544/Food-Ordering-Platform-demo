import React, { useState, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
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
              Login with Google
            </Button>

            <Button variant="ghost" size="lg" className="w-full" onClick={handleGuest} loading={loading}>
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
