import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from 'lucide-react'
import { AuthLayout } from '../components/layout/AuthLayout'
import { useAuth } from '../hooks/useAuth'
import { isValidEmail } from '../utils/authService'
import { cn } from '../utils/cn'

export function LoginPage() {
  const { login, authNotice, clearAuthNotice } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const redirectPath = location.state?.from?.pathname || '/'
  const registeredMessage = location.state?.registeredMessage || ''

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(true)
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState({ email: '', password: '', form: '' })
  const [submitting, setSubmitting] = useState(false)

  const handleEmailChange = (e) => {
    setEmail(e.target.value)
    if (authNotice) clearAuthNotice()
    if (errors.email || errors.form) {
      setErrors((prev) => ({ ...prev, email: '', form: '' }))
    }
  }

  const handlePasswordChange = (e) => {
    setPassword(e.target.value)
    if (authNotice) clearAuthNotice()
    if (errors.password || errors.form) {
      setErrors((prev) => ({ ...prev, password: '', form: '' }))
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrors({ email: '', password: '', form: '' })

    const trimmedEmail = email.trim()
    if (!trimmedEmail) {
      setErrors({ email: 'Email address is required.', password: '', form: '' })
      return
    }
    if (!isValidEmail(trimmedEmail)) {
      setErrors({ email: 'Please enter a valid email address.', password: '', form: '' })
      return
    }
    if (!password) {
      setErrors({ email: '', password: 'Password is required.', form: '' })
      return
    }

    setSubmitting(true)
    const result = await login({ email: trimmedEmail, password, remember })
    setSubmitting(false)

    if (!result.ok) {
      setErrors({
        email: result.field === 'email' ? result.error : '',
        password: result.field === 'password' ? result.error : '',
        form: result.field === 'form' ? result.error : '',
      })
      return
    }

    navigate(
      redirectPath === '/login' || redirectPath === '/register' || redirectPath === '/forgot-password'
        ? '/'
        : redirectPath,
      { replace: true }
    )
  }

  return (
    <AuthLayout>
      <div className="mb-4">
        <h2 className="font-display text-xl font-bold tracking-tight text-slate-50 sm:text-[22px]">
          Welcome Back
        </h2>
        <p className="mt-0.5 text-xs text-slate-400">
          Sign in to access your EV intelligence dashboard.
        </p>
      </div>

      {registeredMessage && !errors.form && !authNotice && (
        <div
          role="status"
          className="mb-3.5 flex items-start gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/12 px-3 py-2 text-[11.5px] text-emerald-200"
        >
          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
          <span>{registeredMessage}</span>
        </div>
      )}

      {authNotice && !errors.form && (
        <div
          role="alert"
          className="mb-3.5 flex items-start gap-2 rounded-xl border border-amber-500/35 bg-amber-500/12 px-3 py-2 text-[11.5px] text-amber-200"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
          <span>{authNotice}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate autoComplete="off" className="space-y-3.5">
        <div>
          <label htmlFor="login-email" className="mb-1 block text-xs font-medium text-slate-300">
            Email Address
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="login-email"
              name="ev-login-email"
              type="email"
              autoComplete="off"
              value={email}
              onChange={handleEmailChange}
              placeholder="Enter your email address"
              aria-invalid={Boolean(errors.email)}
              className={cn(
                'w-full rounded-xl border bg-slate-900/80 py-2.5 pr-3.5 pl-9 text-sm text-slate-100 placeholder-slate-500 transition focus:outline-none',
                errors.email
                  ? 'border-rose-500/70 focus:border-rose-400'
                  : 'border-slate-700/80 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20'
              )}
            />
          </div>
          {errors.email && (
            <p role="alert" className="mt-1 text-[11px] font-medium text-rose-300">
              {errors.email}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="login-password" className="mb-1 block text-xs font-medium text-slate-300">
            Password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="login-password"
              name="ev-login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={password}
              onChange={handlePasswordChange}
              placeholder="Enter your password"
              aria-invalid={Boolean(errors.password)}
              className={cn(
                'w-full rounded-xl border bg-slate-900/80 py-2.5 pr-10 pl-9 text-sm text-slate-100 placeholder-slate-500 transition focus:outline-none',
                errors.password
                  ? 'border-rose-500/70 focus:border-rose-400'
                  : 'border-slate-700/80 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20'
              )}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:bg-slate-800 hover:text-cyan-300 focus-visible:outline-2 focus-visible:outline-cyan-400"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.password && (
            <p role="alert" className="mt-1 text-[11px] font-medium text-rose-300">
              {errors.password}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 pt-0.5 text-xs">
          <label htmlFor="remember-me" className="inline-flex cursor-pointer items-center gap-2 text-slate-300">
            <input
              id="remember-me"
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="h-3.5 w-3.5 cursor-pointer rounded"
            />
            <span>Remember Me</span>
          </label>

          <Link
            to="/forgot-password"
            className="font-medium text-cyan-300 transition hover:text-cyan-200 hover:underline focus-visible:outline-2 focus-visible:outline-cyan-400"
          >
            Forgot Password?
          </Link>
        </div>

        {errors.form && (
          <p
            role="alert"
            className="flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-[11px] font-medium text-rose-300"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0 text-rose-400" />
            <span>{errors.form}</span>
          </p>
        )}

        <motion.button
          whileHover={{ scale: submitting ? 1 : 1.01 }}
          whileTap={{ scale: submitting ? 1 : 0.99 }}
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 via-sky-500 to-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-[0_8px_22px_rgba(6,182,212,0.28)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
        >
          <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <ArrowRight className="h-4 w-4" />
          )}
        </motion.button>
      </form>

      <p className="mt-5 border-t border-slate-800/80 pt-4 text-center text-xs text-slate-400">
        Don&apos;t have an account?{' '}
        <Link
          to="/register"
          className="font-semibold text-cyan-300 transition hover:text-cyan-200 hover:underline focus-visible:outline-2 focus-visible:outline-cyan-400"
        >
          Create Account
        </Link>
      </p>
    </AuthLayout>
  )
}
