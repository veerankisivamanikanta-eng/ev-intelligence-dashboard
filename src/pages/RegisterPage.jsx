import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  Loader2,
} from 'lucide-react'
import { AuthLayout } from '../components/layout/AuthLayout'
import { useAuth } from '../hooks/useAuth'
import { evaluatePasswordStrength, isValidEmail } from '../utils/authService'
import { cn } from '../utils/cn'

export function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [errors, setErrors] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    form: '',
  })
  const [submitting, setSubmitting] = useState(false)

  const strength = useMemo(() => evaluatePasswordStrength(password), [password])

  const clearFieldError = (field) => {
    if (errors[field] || errors.form) {
      setErrors((prev) => ({ ...prev, [field]: '', form: '' }))
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const nextErrors = { fullName: '', email: '', password: '', confirmPassword: '', form: '' }
    let hasError = false

    const cleanName = fullName.trim()
    const cleanEmail = email.trim()

    if (!cleanName) {
      nextErrors.fullName = 'Full name is required.'
      hasError = true
    } else if (cleanName.length < 2) {
      nextErrors.fullName = 'Please enter at least 2 characters.'
      hasError = true
    }

    if (!cleanEmail) {
      nextErrors.email = 'Email address is required.'
      hasError = true
    } else if (!isValidEmail(cleanEmail)) {
      nextErrors.email = 'Please enter a valid email address.'
      hasError = true
    }

    if (!password) {
      nextErrors.password = 'Password is required.'
      hasError = true
    } else if (password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters long.'
      hasError = true
    }

    if (!confirmPassword) {
      nextErrors.confirmPassword = 'Please confirm your password.'
      hasError = true
    } else if (password !== confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match.'
      hasError = true
    }

    if (hasError) {
      setErrors(nextErrors)
      return
    }

    setSubmitting(true)
    const result = await register({
      fullName: cleanName,
      email: cleanEmail,
      password,
      confirmPassword,
    })
    setSubmitting(false)

    if (!result.ok) {
      setErrors({
        fullName: result.field === 'fullName' ? result.error : '',
        email: result.field === 'email' ? result.error : '',
        password: result.field === 'password' ? result.error : '',
        confirmPassword: result.field === 'confirmPassword' ? result.error : '',
        form: result.field === 'form' ? result.error : '',
      })
      return
    }

    navigate('/login', {
      replace: true,
      state: {
        registeredMessage: 'Account created successfully! Please sign in with your new credentials.',
      },
    })
  }

  return (
    <AuthLayout footerNotice="Accounts are stored securely in PostgreSQL via the FastAPI backend using Argon2id password hashing.">
      <div className="mb-3.5">
        <h2 className="font-display text-xl font-bold tracking-tight text-slate-50 sm:text-[22px]">
          Create Your Account
        </h2>
        <p className="mt-0.5 text-xs text-slate-400">
          Join EV Intelligence and access your smart EV battery intelligence dashboard.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate autoComplete="off" className="space-y-3">
        {/* Full Name */}
        <div>
          <label htmlFor="reg-name" className="mb-1 block text-xs font-medium text-slate-300">
            Full Name
          </label>
          <div className="relative">
            <User className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="reg-name"
              name="ev-reg-name"
              type="text"
              autoComplete="off"
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value)
                clearFieldError('fullName')
              }}
              placeholder="Enter your full name"
              aria-invalid={Boolean(errors.fullName)}
              className={cn(
                'w-full rounded-xl border bg-slate-900/80 py-2 pr-3.5 pl-9 text-sm text-slate-100 placeholder-slate-500 transition focus:outline-none',
                errors.fullName
                  ? 'border-rose-500/70 focus:border-rose-400'
                  : 'border-slate-700/80 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20'
              )}
            />
          </div>
          {errors.fullName && (
            <p role="alert" className="mt-1 text-[11px] font-medium text-rose-300">
              {errors.fullName}
            </p>
          )}
        </div>

        {/* Email */}
        <div>
          <label htmlFor="reg-email" className="mb-1 block text-xs font-medium text-slate-300">
            Email Address
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="reg-email"
              name="ev-reg-email"
              type="email"
              autoComplete="off"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                clearFieldError('email')
              }}
              placeholder="Enter your email address"
              aria-invalid={Boolean(errors.email)}
              className={cn(
                'w-full rounded-xl border bg-slate-900/80 py-2 pr-3.5 pl-9 text-sm text-slate-100 placeholder-slate-500 transition focus:outline-none',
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

        {/* Password + Strength Meter */}
        <div>
          <label htmlFor="reg-password" className="mb-1 block text-xs font-medium text-slate-300">
            Password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="reg-password"
              name="ev-reg-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value)
                clearFieldError('password')
              }}
              placeholder="Minimum 8 characters"
              aria-invalid={Boolean(errors.password)}
              className={cn(
                'w-full rounded-xl border bg-slate-900/80 py-2 pr-10 pl-9 text-sm text-slate-100 placeholder-slate-500 transition focus:outline-none',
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

          {password && (
            <div className="mt-1.5 space-y-1">
              <div className="flex items-center gap-1.5" aria-label={`Password strength: ${strength.label}`}>
                {[1, 2, 3, 4].map((lvl) => (
                  <span
                    key={lvl}
                    className={cn(
                      'h-1 flex-1 rounded-full transition-colors',
                      lvl <= strength.score ? strength.color : 'bg-slate-800'
                    )}
                  />
                ))}
                <span className="ml-1 text-[10px] font-semibold text-slate-300">{strength.label}</span>
              </div>
              {strength.hint && <p className="text-[10px] text-slate-400">{strength.hint}</p>}
            </div>
          )}

          {errors.password && (
            <p role="alert" className="mt-1 text-[11px] font-medium text-rose-300">
              {errors.password}
            </p>
          )}
        </div>

        {/* Confirm Password */}
        <div>
          <label htmlFor="reg-confirm" className="mb-1 block text-xs font-medium text-slate-300">
            Confirm Password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="reg-confirm"
              name="ev-reg-confirm"
              type={showConfirm ? 'text' : 'password'}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value)
                clearFieldError('confirmPassword')
              }}
              placeholder="Re-enter your password"
              aria-invalid={Boolean(errors.confirmPassword)}
              className={cn(
                'w-full rounded-xl border bg-slate-900/80 py-2 pr-10 pl-9 text-sm text-slate-100 placeholder-slate-500 transition focus:outline-none',
                errors.confirmPassword
                  ? 'border-rose-500/70 focus:border-rose-400'
                  : 'border-slate-700/80 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20'
              )}
            />
            <button
              type="button"
              onClick={() => setShowConfirm((prev) => !prev)}
              aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:bg-slate-800 hover:text-cyan-300 focus-visible:outline-2 focus-visible:outline-cyan-400"
            >
              {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.confirmPassword && (
            <p role="alert" className="mt-1 text-[11px] font-medium text-rose-300">
              {errors.confirmPassword}
            </p>
          )}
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
          className="mt-1 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 via-sky-500 to-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-[0_8px_22px_rgba(6,182,212,0.28)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
        >
          <span>{submitting ? 'Creating Account...' : 'Create Account'}</span>
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <ArrowRight className="h-4 w-4" />
          )}
        </motion.button>
      </form>

      <p className="mt-4 border-t border-slate-800/80 pt-3.5 text-center text-xs text-slate-400">
        Already have an account?{' '}
        <Link
          to="/login"
          className="font-semibold text-cyan-300 transition hover:text-cyan-200 hover:underline focus-visible:outline-2 focus-visible:outline-cyan-400"
        >
          Sign In
        </Link>
      </p>
    </AuthLayout>
  )
}
