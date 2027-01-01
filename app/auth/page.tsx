'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { getSupabase } from '@/lib/supabase'

export default function Auth() {
  return (
    <Suspense fallback={<main className="page"><section className="section"><div className="container">Loading…</div></section></main>}>
      <AuthForm />
    </Suspense>
  )
}

function AuthForm() {
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot' | 'reset'>('login')
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [notConfigured, setNotConfigured] = useState(false)

  const router = useRouter()
  const params = useSearchParams()
  const next = params.get('next') || '/post'

  useEffect(() => {
    const supabase = getSupabase()
    if (!supabase) {
      setNotConfigured(true)
      return
    }

    let active = true

    if (params.get('mode') === 'reset') setMode('reset')

    const { data: subscription } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY' && active) {
        setMode('reset')
        setError('')
        setSuccess('Choose a new password for your account.')
      }
    })

    async function handleRecoveryLink() {
      const code = params.get('code')

      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code)
        if (error && active) {
          setError('This password reset link is invalid or expired. Please request a new one.')
        }
        return
      }

      const hash = new URLSearchParams(window.location.hash.slice(1))
      const linkError = hash.get('error_description') || hash.get('error')

      if (linkError && active) {
        setError('This password reset link could not be verified. Please request a new one.')
      }
    }

    handleRecoveryLink()

    return () => {
      active = false
      subscription.subscription.unsubscribe()
    }
  }, [params])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setSuccess('')

    const supabase = getSupabase()
    if (!supabase) {
      setNotConfigured(true)
      return
    }

    setBusy(true)

    try {
      if (mode === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/auth?mode=reset`
        })
        if (error) throw error

        setSuccess('If an account exists for that email, a password reset link has been requested. Check your inbox and spam folder.')
      } else if (mode === 'reset') {
        if (password.length < 6) throw new Error('Your password must have at least 6 characters.')
        if (password !== confirmPassword) throw new Error('The passwords do not match.')

        const tokenHash = params.get('token_hash')
        if (tokenHash) {
          const { error: verifyError } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: 'recovery'
          })
          if (verifyError) throw verifyError
        }

        const { error } = await supabase.auth.updateUser({ password })
        if (error) throw error

        setPassword('')
        setConfirmPassword('')
        setSuccess('Your password has been changed. You can now log in.')
        setMode('login')
        await supabase.auth.signOut()
      } else if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({ email, password })
        if (error) throw error

        if (data.user) {
          const { error: profileError } = await supabase.from('profiles').upsert({
            id: data.user.id,
            full_name: fullName,
            phone
          })
          if (profileError) throw profileError
        }

        if (!data.session) {
          setSuccess('Account created. Check your email to confirm your account, then log in.')
          setMode('login')
          return
        }

        router.push(next)
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
        router.push(next)
      }
    } catch (err: any) {
      setError(err?.message || 'Something went wrong. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const heading =
    mode === 'login' ? 'Welcome back' :
    mode === 'signup' ? 'Create your Nesta account' :
    mode === 'forgot' ? 'Reset your password' :
    'Choose a new password'

  return (
    <main className="page">
      <section className="section">
        <div className="container" style={{ maxWidth: 520 }}>
          <div className="panel">
            <div className="eyebrow">NESTA ACCOUNT</div>
            <h1 style={{ margin: '6px 0 8px' }}>{heading}</h1>

            <p className="muted">
              {mode === 'login' ? 'Log in to post a house or manage your listings.' :
               mode === 'signup' ? 'Create an account to post your house.' :
               mode === 'forgot' ? 'Enter the email address linked to your account.' :
               'Enter and confirm your new password.'}
            </p>

            {notConfigured && (
              <div className="notice" style={{ marginTop: 12 }}>
                Supabase is not configured on this deployment. Authentication cannot work until the environment variables are configured.
              </div>
            )}

            <form className="form" onSubmit={submit}>
              {mode === 'signup' && (
                <>
                  <input className="field" placeholder="Full name" value={fullName} onChange={e => setFullName(e.target.value)} required />
                  <input className="field" placeholder="Phone (e.g. 0712 345 678)" value={phone} onChange={e => setPhone(e.target.value)} required />
                </>
              )}

              {mode !== 'reset' && (
                <input className="field" type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} required />
              )}

              {(mode === 'login' || mode === 'signup' || mode === 'reset') && (
                <input className="field" type="password" placeholder={mode === 'reset' ? 'New password' : 'Password'} value={password} onChange={e => setPassword(e.target.value)} required minLength={6} />
              )}

              {mode === 'reset' && (
                <input className="field" type="password" placeholder="Confirm new password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required minLength={6} />
              )}

              {error && <div className="notice" style={{ color: '#b3261e' }}>{error}</div>}
              {success && <div className="notice">{success}</div>}

              <button className="btn btn-primary" type="submit" disabled={busy || notConfigured}>
                {busy ? 'Please wait…' :
                 mode === 'login' ? 'Log in' :
                 mode === 'signup' ? 'Create account' :
                 mode === 'forgot' ? 'Send reset link' :
                 'Save new password'}
              </button>

              {mode === 'login' && (
                <>
                  <button type="button" className="btn btn-secondary" onClick={() => { setError(''); setSuccess(''); setMode('forgot') }}>
                    Forgot password?
                  </button>
                  <button type="button" className="btn btn-secondary" onClick={() => { setError(''); setSuccess(''); setMode('signup') }}>
                    Need an account? Sign up
                  </button>
                </>
              )}

              {(mode === 'signup' || mode === 'forgot') && (
                <button type="button" className="btn btn-secondary" onClick={() => { setError(''); setSuccess(''); setMode('login') }}>
                  Back to log in
                </button>
              )}

              {mode === 'reset' && (
                <button type="button" className="btn btn-secondary" onClick={() => { setError(''); setSuccess(''); setMode('login') }}>
                  Back to log in
                </button>
              )}
            </form>
          </div>
        </div>
      </section>
    </main>
  )
}
