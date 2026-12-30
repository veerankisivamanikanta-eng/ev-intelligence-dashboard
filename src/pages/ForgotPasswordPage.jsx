import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Mail, ArrowLeft, ArrowRight, Info } from 'lucide-react'
import { AuthLayout } from '../components/layout/AuthLayout'
import { isValidEmail } from '../utils/authService'
import { cn } from '../utils/cn'

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const handleSubmit = (e) => {
    e.preventDefault()
    setError('')
    const cleanEmail = email.trim()
    if (!cleanEmail) {
      setError('Email address is required.')
      return
    }
    if (!isValidEmail(cleanEmail)) {
      setError('Please enter a valid email address.')
      return
    }
    setSubmitted(true)
  }

  return (
    <AuthLayout footerNotice="Password recovery requires a backend mail service and will be enabled in the next development phase.">
      <div className="mb-4">
        <h2 className="font-display text-xl font-bold tracking-tight text-slate-50 sm:text-[22px]">
          Forgot Password
        </h2>
        <p className="mt-0.5 text-xs text-slate-400">
          Enter your email address to check recovery availability.
        </p>
      </div>

      {submitted ? (
        <div className="space-y-4">
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-xl border border-cyan-500/35 bg-cyan-500/10 p-3.5 text-xs text-cyan-100"
          >
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
            <div className="space-y-1">
              <p className="font-semibold text-cyan-100">Backend Integration Pending</p>
              <p className="leading-relaxed text-cyan-100/90">
                No email has been sent to <strong className="text-white">{email.trim()}</strong>. Actual password recovery will be available after the backend API and email service are integrated.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Link
              to="/login"
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 via-sky-500 to-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-[0_8px_22px_rgba(6,182,212,0.28)] transition hover:brightness-110"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Sign In</span>
            </Link>
            <button
              type="button"
              onClick={() => {
                setSubmitted(false)
                setEmail('')
              }}
              className="rounded-xl border border-slate-700 bg-slate-900/70 px-4 py-2.5 text-xs font-medium text-slate-300 transition hover:border-cyan-500/40 hover:text-cyan-200"
            >
              Try Another
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate autoComplete="off" className="space-y-4">
          <div>
            <label htmlFor="forgot-email" className="mb-1 block text-xs font-medium text-slate-300">
              Email Address
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="forgot-email"
                type="email"
                autoComplete="off"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  if (error) setError('')
                }}
                placeholder="Enter your registered email"
                aria-invalid={Boolean(error)}
                className={cn(
                  'w-full rounded-xl border bg-slate-900/80 py-2.5 pr-3.5 pl-9 text-sm text-slate-100 placeholder-slate-500 transition focus:outline-none',
                  error
                    ? 'border-rose-500/70 focus:border-rose-400'
                    : 'border-slate-700/80 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20'
                )}
              />
            </div>
            {error && (
              <p role="alert" className="mt-1 text-[11px] font-medium text-rose-300">
                {error}
              </p>
            )}
          </div>

          <motion.button
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 via-sky-500 to-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-[0_8px_22px_rgba(6,182,212,0.28)] transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
          >
            <span>Submit</span>
            <ArrowRight className="h-4 w-4" />
          </motion.button>
        </form>
      )}

      <p className="mt-5 border-t border-slate-800/80 pt-4 text-center text-xs text-slate-400">
        Remembered your password?{' '}
        <Link
          to="/login"
          className="font-semibold text-cyan-300 transition hover:text-cyan-200 hover:underline"
        >
          Sign In
        </Link>
      </p>
    </AuthLayout>
  )
}
