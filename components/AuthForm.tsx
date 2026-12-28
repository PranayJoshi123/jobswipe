'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Loader2, Zap } from 'lucide-react'
import { api, errorText } from '@/lib/api'

export default function AuthForm({ mode }: { mode: 'login' | 'signup' }) {
  const isSignup = mode === 'signup'
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = Object.fromEntries(new FormData(e.currentTarget))
    setBusy(true)
    setError('')
    try {
      const res = await api<{ onboarded?: boolean }>(`/api/auth/${mode}`, 'POST', form)
      // A full page load, because the router may have cached "go to login" redirects from before.
      window.location.assign(res.onboarded ? '/swipe' : '/onboarding')
    } catch (err) {
      setError(errorText(err))
      setBusy(false)
    }
  }

  return (
    <div className="min-h-screen mesh-bg flex flex-col items-center justify-center px-4 py-10">
      <Link href="/" className="flex items-center gap-2 mb-8">
        <span className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #7c3aed, #4f46e5)' }}>
          <Zap className="w-5 h-5 text-white" />
        </span>
        <span className="text-lg font-bold text-white">JobSwipe</span>
      </Link>
      <form onSubmit={submit} className="panel w-full max-w-md rounded-3xl p-6 sm:p-8 space-y-4">
        <div>
          <h1 className="text-xl font-bold text-white">{isSignup ? 'Create your account' : 'Welcome back'}</h1>
          <p className="text-sm text-slate-400 mt-1">
            {isSignup ? 'Your details stay in your account and are only used for your applications.' : 'Log in to continue swiping.'}
          </p>
        </div>
        {isSignup && (
          <div>
            <label htmlFor="name" className="field-label">Full name</label>
            <input id="name" name="name" autoComplete="name" required className="input-field" />
          </div>
        )}
        <div>
          <label htmlFor="email" className="field-label">Email</label>
          <input id="email" name="email" type="email" autoComplete="email" required className="input-field" />
        </div>
        <div>
          <label htmlFor="password" className="field-label">Password</label>
          <input id="password" name="password" type="password" minLength={isSignup ? 8 : undefined} required
            autoComplete={isSignup ? 'new-password' : 'current-password'} className="input-field" />
          {isSignup && <p className="text-xs text-slate-500 mt-1.5">At least 8 characters.</p>}
        </div>
        {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
        <button type="submit" disabled={busy} className="btn-primary w-full py-3">
          {busy && <Loader2 className="w-4 h-4 animate-spin" />}
          {isSignup ? 'Sign up' : 'Log in'}
        </button>
        <p className="text-sm text-slate-400 text-center">
          {isSignup ? 'Already have an account? ' : 'New to JobSwipe? '}
          <Link href={isSignup ? '/login' : '/signup'} className="text-violet-400 font-semibold hover:text-violet-300">
            {isSignup ? 'Log in' : 'Sign up'}
          </Link>
        </p>
      </form>
    </div>
  )
}
