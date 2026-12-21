import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Mail, Lock, Eye, EyeOff, ArrowRight, Sparkles, Activity, ShieldCheck } from 'lucide-react'
import api from '../services/api'

export default function Login() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const response = await api.post('/auth/login', form)
      localStorage.setItem('access_token', response.data.access_token)
      localStorage.setItem('user', JSON.stringify(response.data.user))
      navigate('/')
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed. Please check your credentials.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#171A19] text-[#F3F4F2] flex">

      <section className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-[#111514] p-12 xl:p-16 flex-col justify-between border-r border-[#343D37]">
        <div className="absolute -top-32 -left-24 w-96 h-96 bg-emerald-500/10 blur-3xl rounded-full" />
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-emerald-400/10 blur-3xl rounded-full" />

        <div className="relative flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/20 flex items-center justify-center">
            <Activity size={26} className="text-emerald-400" />
          </div>
          <div>
            <h1 className="font-bold text-xl">AI Interview</h1>
            <p className="text-emerald-400 text-xs tracking-widest uppercase">Simulator</p>
          </div>
        </div>

        <div className="relative max-w-xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 text-emerald-300 px-4 py-2 text-xs font-semibold mb-7">
            <Sparkles size={15} />
            YOUR PERSONAL AI INTERVIEW COACH
          </div>

          <h2 className="text-4xl xl:text-5xl font-bold leading-tight mb-6">
            Turn practice into
            <span className="block text-emerald-400">career confidence.</span>
          </h2>

          <p className="text-slate-400 text-lg leading-relaxed max-w-lg">
            Prepare smarter with adaptive interviews, voice-based practice
            and AI-powered feedback designed to help you improve.
          </p>

          <div className="grid grid-cols-2 gap-4 mt-10">
            <div className="bg-[#202723]/80 border border-[#343D37] rounded-2xl p-5">
              <Sparkles className="text-emerald-400 mb-3" size={22} />
              <p className="font-semibold">Adaptive AI</p>
              <p className="text-xs text-slate-500 mt-1">Questions that evolve with you</p>
            </div>
            <div className="bg-[#202723]/80 border border-[#343D37] rounded-2xl p-5">
              <ShieldCheck className="text-emerald-400 mb-3" size={22} />
              <p className="font-semibold">Smart Feedback</p>
              <p className="text-xs text-slate-500 mt-1">Understand where to improve</p>
            </div>
          </div>
        </div>

        <p className="relative text-xs text-slate-600">
          AI-Powered Adaptive Interview Simulator
        </p>
      </section>

      <section className="flex-1 flex items-center justify-center p-5 sm:p-8">
        <div className="w-full max-w-md">

          <div className="lg:hidden flex items-center gap-3 mb-12">
            <div className="w-11 h-11 rounded-xl bg-emerald-500/15 flex items-center justify-center">
              <Activity className="text-emerald-400" size={24} />
            </div>
            <div>
              <h1 className="font-bold text-lg">AI Interview</h1>
              <p className="text-emerald-400 text-xs uppercase tracking-widest">Simulator</p>
            </div>
          </div>

          <div className="mb-9">
            <p className="text-emerald-400 text-sm font-semibold mb-3">WELCOME BACK</p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">Sign in to your account</h2>
            <p className="text-slate-400 mt-3">Continue your interview preparation journey.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Email address</label>
              <div className="relative">
                <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  required
                  className="w-full !bg-[#202723] !border-[#343D37] rounded-xl py-3.5 pl-12 pr-4 text-white"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="text-sm font-medium text-slate-300">Password</label>
              </div>
              <div className="relative">
                <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                  required
                  className="w-full !bg-[#202723] !border-[#343D37] rounded-xl py-3.5 pl-12 pr-12 text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-emerald-400"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl p-3 text-sm">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-[#07130E] font-bold rounded-xl py-3.5 shadow-lg shadow-emerald-950/30"
            >
              {loading ? 'Signing in...' : 'Sign In'}
              {!loading && <ArrowRight size={18} />}
            </button>
          </form>

          <p className="text-center text-sm text-slate-400 mt-8">
            Don't have an account?{' '}
            <Link to="/signup" className="text-emerald-400 font-semibold hover:text-emerald-300">
              Create account
            </Link>
          </p>

          <p className="text-center text-xs text-slate-600 mt-12">
            Secure access to your interview workspace
          </p>
        </div>
      </section>
    </div>
  )
}
