import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, useNavigate } from 'react-router-dom'
import InterviewSetup from './pages/InterviewSetup'
import Login from './pages/Login'
import Signup from './pages/Signup'
import ProtectedRoute from './components/ProtectedRoute'
import InterviewPage from './pages/InterviewPage'
import Results from './pages/Results'
import api from './services/api'

import {
  LayoutDashboard, Mic, History, Settings, User,
  TrendingUp, Target, Award, Clock, Plus, LogOut,
  RefreshCw, Eye, X, Search, ArrowUpRight,
  Sparkles, ChevronRight, Activity, CalendarDays,
  Briefcase, Menu, Play
} from 'lucide-react'

function Dashboard() {
  const navigate = useNavigate()
  const user = JSON.parse(localStorage.getItem('user') || 'null')

  const [interviews, setInterviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [historySearch, setHistorySearch] = useState('')
  const [historyStatus, setHistoryStatus] = useState('all')
  const [selectedInterview, setSelectedInterview] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [activeSession, setActiveSession] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("activeInterviewSession") || "null");
    } catch {
      return null;
    }
  });


  const filteredInterviews = interviews.filter((item) => {
    const matchesRole = (item.job_role || '')
      .toLowerCase()
      .includes(historySearch.toLowerCase())

    const matchesStatus = historyStatus === 'all' ||
      (item.status || '').toLowerCase() === historyStatus

    return matchesRole && matchesStatus
  })

  const fetchInterviewDetails = async (interviewId) => {
    try {
      setDetailLoading(true)
      setDetailError('')
      setSelectedInterview(null)

      const response = await api.get(`/interview/history/${interviewId}`)
      setSelectedInterview(response.data)
    } catch (err) {
      console.error('Interview detail error:', err)
      setDetailError(
        err.response?.data?.error || 'Unable to load interview details.'
      )
    } finally {
      setDetailLoading(false)
    }
  }

  const logout = () => {
    localStorage.removeItem('access_token')
    localStorage.removeItem('user')
    navigate('/login')
  }

  const fetchHistory = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await api.get('/interview/history')
      setInterviews(response.data.history || [])
    } catch (err) {
      console.error('History error:', err)
      setError(err.response?.data?.error || 'Unable to load interview history.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchHistory()
  }, [])

  const completed = interviews.filter(
    item => item.status?.toLowerCase() === 'completed'
  )

  const scores = completed.map(
    item => Number(item.final_score) || 0
  )

  const average = scores.length
    ? (scores.reduce((sum, score) => sum + score, 0) / scores.length).toFixed(2)
    : '0.00'

  const best = scores.length
    ? Math.max(...scores).toFixed(2)
    : '0.00'

  const stats = [
    {
      title: 'Total Interviews',
      value: interviews.length,
      icon: Mic,
      note: 'Practice sessions',
    },
    {
      title: 'Average Score',
      value: `${average}/10`,
      icon: Target,
      note: 'Overall performance',
    },
    {
      title: 'Best Score',
      value: `${best}/10`,
      icon: Award,
      note: 'Personal best',
    },
    {
      title: 'Completed',
      value: completed.length,
      icon: Clock,
      note: 'Finished sessions',
    }
  ]

  const formatDate = (date) => {
    if (!date) return 'Date unavailable'

    return new Date(date).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    })
  }

  return (
    <div className="min-h-screen bg-[#171A19] text-[#F3F4F2] flex">

      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#111514] border-r border-[#343D37] p-6 flex flex-col transition-transform duration-300 md:translate-x-0 md:static md:min-h-screen ${
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      }`}>

        <div className="flex items-center gap-3 mb-12">
          <div className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-500/20 flex items-center justify-center">
            <Activity className="text-emerald-400" size={24} />
          </div>
          <div>
            <h1 className="font-bold text-white text-lg leading-tight">
              AI Interview
            </h1>
            <p className="text-emerald-400 text-xs tracking-widest uppercase">
              Simulator
            </p>
          </div>
        </div>

        <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-4">
          Workspace
        </p>

        <nav className="space-y-2">
          <div className="flex items-center gap-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-3.5 rounded-xl font-medium">
            <LayoutDashboard size={19} />
            Dashboard
          </div>

          <button
            onClick={() => {
                localStorage.removeItem("activeInterviewSession");
                setActiveSession(null);
                navigate('/setup');
              }}
            className="flex items-center gap-3 p-3.5 text-slate-400 hover:text-white hover:bg-[#222826] rounded-xl w-full text-left"
          >
            <Mic size={19} />
            Interviews
            <ChevronRight size={16} className="ml-auto opacity-50" />
          </button>

          <button
            onClick={() => {
              document.getElementById('history')?.scrollIntoView({ behavior: 'smooth' })
              setSidebarOpen(false)
            }}
            className="flex items-center gap-3 p-3.5 text-slate-400 hover:text-white hover:bg-[#222826] rounded-xl w-full text-left"
          >
            <History size={19} />
            History
          </button>
        </nav>

        <div className="mt-auto">
          <div className="bg-[#202723] border border-[#343D37] rounded-xl p-4 mb-5">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles size={16} className="text-emerald-400" />
              <span className="text-sm font-semibold">Keep improving</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Every practice session brings you closer to your dream role.
            </p>
          </div>

          <div className="flex items-center gap-3 border-t border-[#343D37] pt-5">
            <div className="w-10 h-10 rounded-full bg-emerald-500/15 flex items-center justify-center text-emerald-400 font-bold">
              {(user?.name || 'S').charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold truncate">
                {user?.name || 'Student'}
              </p>
              <p className="text-xs text-slate-500">Interview Candidate</p>
            </div>
            <button
              onClick={logout}
              title="Logout"
              className="text-slate-400 hover:text-red-400 p-2 rounded-lg hover:bg-red-500/10"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <button
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/60 md:hidden"
        />
      )}

      {/* Main content */}
      <main className="flex-1 min-w-0 p-5 md:p-8 xl:p-10">

        {/* Header */}
        <header className="flex flex-wrap justify-between items-center gap-4 mb-9">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="md:hidden p-2 rounded-lg bg-[#222826] text-slate-300"
            >
              <Menu size={22} />
            </button>

            <div>
              <p className="text-emerald-400 text-sm font-medium mb-1">
                YOUR WORKSPACE
              </p>
              <h2 className="text-2xl md:text-3xl font-bold tracking-tight">
                Dashboard
              </h2>
              <p className="text-slate-400 text-sm mt-1">
                Welcome back, {user?.name || 'Student'}. Let's keep growing.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 bg-[#222826] border border-[#343D37] px-4 py-2.5 rounded-xl">
              <CalendarDays size={16} className="text-emerald-400" />
              <span className="text-sm text-slate-300">
                {new Date().toLocaleDateString('en-IN', {
                  day: 'numeric', month: 'short', year: 'numeric'
                })}
              </span>
            </div>

            <button
              onClick={() => {
                localStorage.removeItem("activeInterviewSession");
                setActiveSession(null);
                navigate('/setup');
              }}
              className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-[#07130E] px-4 py-2.5 rounded-xl font-semibold text-sm shadow-lg shadow-emerald-950/30"
            >
              <Plus size={18} />
              <span className="hidden sm:inline">New Interview</span>
              <span className="sm:hidden">New</span>
            </button>
          </div>
        </header>

        {/* Hero */}
        <section className="relative overflow-hidden rounded-3xl border border-emerald-500/20 bg-gradient-to-br from-[#12382B] via-[#17352B] to-[#202723] p-7 md:p-10 mb-8">
          <div className="absolute -right-16 -top-24 w-80 h-80 rounded-full border border-emerald-400/10" />
          <div className="absolute -right-4 -top-12 w-56 h-56 rounded-full border border-emerald-400/10" />
          <div className="absolute right-20 bottom-[-100px] w-64 h-64 rounded-full bg-emerald-400/10 blur-3xl" />

          <div className="relative max-w-2xl">
            <div className="inline-flex items-center gap-2 bg-emerald-400/10 border border-emerald-300/20 text-emerald-300 text-xs font-semibold px-3 py-1.5 rounded-full mb-5">
              <Sparkles size={14} />
              AI-POWERED PRACTICE
            </div>

            <h2 className="text-3xl md:text-4xl font-bold leading-tight mb-4">
              Practice with purpose.
              <span className="block text-emerald-300">
                Interview with confidence.
              </span>
            </h2>

            <p className="text-emerald-50/70 leading-relaxed mb-7 max-w-xl">
              Sharpen your skills with adaptive AI interviews, personalized
              feedback and meaningful performance insights.
            </p>

            <button
              onClick={() => {
                localStorage.removeItem("activeInterviewSession");
                setActiveSession(null);
                navigate('/setup');
              }}
              className="inline-flex items-center gap-2 bg-emerald-400 hover:bg-emerald-300 text-[#10251B] px-6 py-3 rounded-xl font-bold shadow-lg shadow-black/20"
            >
              <Plus size={19} />
              Start New Interview
              <ArrowUpRight size={17} />
            </button>
          </div>
        </section>

        {activeSession?.interviewId && activeSession?.question && (
          <section className="bg-[#202723] border border-emerald-500/30 rounded-2xl p-5 md:p-6 mb-8">
            <div className="flex flex-wrap justify-between items-center gap-4">
              <div>
                <div className="flex items-center gap-2 text-emerald-400 text-sm font-semibold mb-2">
                  <Activity size={17} />
                  SAVED INTERVIEW
                </div>

                <h3 className="text-xl font-bold text-white">
                  {activeSession.config?.role || activeSession.config?.job_role || "Interview in progress"}
                </h3>

                <p className="text-sm text-slate-400 mt-2">
                  Question {activeSession.questionNumber || 1} of {activeSession.totalQuestions || 5}
                  {" · "}
                  {activeSession.difficulty || "Easy"} difficulty
                </p>
              </div>

              <button
                onClick={() => navigate("/interview", {
                  state: { resumeSession: activeSession, mode: "resume" }
                })}
                className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-[#07130E] px-5 py-3 rounded-xl font-bold"
              >
                <Play size={18} />
                Resume Interview
              </button>
            </div>
          </section>
        )}

        {/* Statistics */}
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
          {stats.map((stat, index) => {
            const Icon = stat.icon

            return (
              <div
                key={stat.title}
                className="bg-[#202723] border border-[#343D37] rounded-2xl p-5 md:p-6 hover:border-emerald-500/40 hover:shadow-xl hover:shadow-black/10"
              >
                <div className="flex justify-between items-start mb-5">
                  <div className="w-11 h-11 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400">
                    <Icon size={22} />
                  </div>
                  <span className="text-xs text-slate-500">
                    0{index + 1}
                  </span>
                </div>

                <p className="text-sm text-slate-400">{stat.title}</p>
                <h3 className="text-3xl font-bold mt-1 tracking-tight">
                  {stat.value}
                </h3>
                <p className="text-xs text-slate-500 mt-2">{stat.note}</p>
              </div>
            )
          })}
        </section>

        {/* History and performance */}
        <section className="grid grid-cols-1 xl:grid-cols-5 gap-6 mb-8">

          {/* Interview history */}
          <div id="history" className="xl:col-span-3 bg-[#202723] border border-[#343D37] rounded-2xl p-5 md:p-6 min-w-0">
            <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
              <div>
                <h3 className="text-lg font-bold">Recent Interviews</h3>
                <p className="text-sm text-slate-400 mt-1">
                  Track your practice journey
                </p>
              </div>

              <button
                onClick={fetchHistory}
                disabled={loading}
                title="Refresh history"
                className="p-2.5 rounded-xl bg-[#2A332E] border border-[#3C4840] text-emerald-400 hover:bg-emerald-500/10"
              >
                <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
              <div className="relative">
                <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  placeholder="Search job role..."
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  className="w-full bg-[#171A19] border border-[#3C4840] rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-slate-500"
                />
              </div>

              <select
                value={historyStatus}
                onChange={(e) => setHistoryStatus(e.target.value)}
                className="w-full bg-[#171A19] border border-[#3C4840] rounded-xl px-4 py-3 text-sm text-slate-300"
              >
                <option value="all">All Statuses</option>
                <option value="completed">Completed</option>
                <option value="pending">Pending</option>
              </select>
            </div>

            {loading ? (
              <div className="text-center py-12">
                <RefreshCw size={24} className="animate-spin text-emerald-400 mx-auto mb-3" />
                <p className="text-slate-400 text-sm">Loading interview history...</p>
              </div>
            ) : error ? (
              <div className="text-center py-8">
                <p className="text-red-400 mb-4 text-sm">{error}</p>
                <button
                  onClick={fetchHistory}
                  className="bg-emerald-600 hover:bg-emerald-500 px-4 py-2 rounded-lg text-sm"
                >
                  Try Again
                </button>
              </div>
            ) : interviews.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 flex items-center justify-center mx-auto mb-4">
                  <History size={26} className="text-emerald-400" />
                </div>
                <p className="font-medium mb-1">Your journey starts here</p>
                <p className="text-slate-400 text-sm mb-5">
                  Complete your first interview to see your history.
                </p>
                <button
                  onClick={() => {
                localStorage.removeItem("activeInterviewSession");
                setActiveSession(null);
                navigate('/setup');
              }}
                  className="text-emerald-400 text-sm font-semibold hover:text-emerald-300"
                >
                  Start your first interview →
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredInterviews.length === 0 && (
                  <p className="text-slate-400 text-center py-8 text-sm">
                    No interviews match your search or filter.
                  </p>
                )}

                {filteredInterviews.slice(0, 8).map((item) => (
                  <div
                    key={item.interview_id}
                    className="bg-[#171A19] border border-[#343D37] rounded-xl p-4 hover:border-emerald-500/30"
                  >
                    <div className="flex justify-between items-start gap-3">
                      <div className="min-w-0">
                        <h4 className="font-semibold text-white truncate">
                          {item.job_role}
                        </h4>
                        <p className="text-xs text-slate-500 mt-1">
                          {item.category} · {item.difficulty}
                        </p>
                      </div>

                      <span className={`text-xs px-3 py-1.5 rounded-full whitespace-nowrap ${
                        item.status?.toLowerCase() === 'completed'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20'
                      }`}>
                        {item.status}
                      </span>
                    </div>

                    <div className="flex flex-wrap justify-between items-center gap-3 mt-4">
                      <span className="text-xs text-slate-500 flex items-center gap-1.5">
                        <CalendarDays size={14} />
                        {formatDate(item.created_at)}
                      </span>

                      <span className="text-sm text-emerald-400 font-bold">
                        {item.status?.toLowerCase() === 'completed'
                          ? `${Number(item.final_score || 0).toFixed(2)}/10`
                          : 'Not evaluated'}
                      </span>
                    </div>

                    <button
                      onClick={() => fetchInterviewDetails(item.interview_id)}
                      className="mt-4 w-full flex items-center justify-center gap-2 bg-[#252E29] hover:bg-emerald-500/10 border border-[#3C4840] hover:border-emerald-500/30 text-emerald-400 text-sm font-semibold py-2.5 rounded-lg"
                    >
                      <Eye size={16} />
                      View Interview Details
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Performance */}
          <div className="xl:col-span-2 bg-[#202723] border border-[#343D37] rounded-2xl p-5 md:p-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                <TrendingUp size={21} className="text-emerald-400" />
              </div>
              <div>
                <h3 className="font-bold">Performance Overview</h3>
                <p className="text-xs text-slate-500">Your recent scores</p>
              </div>
            </div>

            {completed.length === 0 ? (
              <div className="text-center py-12">
                <Activity size={38} className="mx-auto text-slate-600 mb-3" />
                <p className="text-slate-400 text-sm">
                  Complete an interview to see your performance.
                </p>
              </div>
            ) : (
              <div className="space-y-6 mt-7">
                {completed.slice(0, 8).map((item) => {
                  const score = Math.max(
                    0,
                    Math.min(10, Number(item.final_score) || 0)
                  )

                  return (
                    <div key={item.interview_id}>
                      <div className="flex justify-between gap-3 mb-2 text-sm">
                        <span className="text-slate-300 truncate">
                          {item.job_role}
                        </span>
                        <span className="text-emerald-400 font-bold whitespace-nowrap">
                          {score.toFixed(2)}/10
                        </span>
                      </div>

                      <div className="w-full bg-[#111514] rounded-full h-2.5 overflow-hidden">
                        <div
                          className="bg-gradient-to-r from-emerald-600 to-emerald-300 h-2.5 rounded-full transition-all duration-700"
                          style={{ width: `${score * 10}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

            <div className="mt-8 pt-5 border-t border-[#343D37] grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-slate-500">Completed</p>
                <p className="text-xl font-bold mt-1">{completed.length}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Average score</p>
                <p className="text-xl font-bold text-emerald-400 mt-1">
                  {average}/10
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Interview details modal */}
        {(detailLoading || detailError || selectedInterview) && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 md:p-6">
            <div className="bg-[#202723] border border-[#3C4840] rounded-2xl w-full max-w-4xl max-h-[92vh] overflow-y-auto shadow-2xl">

              <div className="sticky top-0 bg-[#202723]/95 backdrop-blur border-b border-[#343D37] p-5 flex justify-between items-center z-10">
                <div>
                  <p className="text-xs text-emerald-400 uppercase tracking-widest font-semibold mb-1">
                    Performance report
                  </p>
                  <h2 className="text-xl font-bold text-white">
                    Interview Details
                  </h2>
                </div>

                <button
                  onClick={() => {
                    setSelectedInterview(null)
                    setDetailError('')
                  }}
                  className="p-2 rounded-lg bg-[#2A332E] hover:bg-[#343D37] text-slate-300"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="p-5 md:p-6">
                {detailLoading && (
                  <div className="text-center py-16">
                    <RefreshCw size={28} className="animate-spin text-emerald-400 mx-auto mb-3" />
                    <p className="text-slate-400">Loading interview details...</p>
                  </div>
                )}

                {detailError && (
                  <p className="text-center text-red-400 py-12">{detailError}</p>
                )}

                {selectedInterview && (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
                      <div className="bg-[#171A19] border border-[#343D37] rounded-xl p-4">
                        <p className="text-xs text-slate-500 mb-2">Job Role</p>
                        <p className="font-semibold">{selectedInterview.interview.job_role}</p>
                      </div>

                      <div className="bg-[#171A19] border border-[#343D37] rounded-xl p-4">
                        <p className="text-xs text-slate-500 mb-2">Category</p>
                        <p className="font-semibold">{selectedInterview.interview.category}</p>
                      </div>

                      <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-4">
                        <p className="text-xs text-emerald-300 mb-2">Final Score</p>
                        <p className="font-bold text-2xl text-emerald-400">
                          {Number(selectedInterview.interview.final_score || 0).toFixed(2)}/10
                        </p>
                      </div>
                    </div>

                    <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                      <Target size={19} className="text-emerald-400" />
                      Question-wise Evaluation
                    </h3>

                    <div className="space-y-5">
                      {selectedInterview.results.map((item, index) => (
                        <div
                          key={item.question_id}
                          className="bg-[#171A19] border border-[#343D37] rounded-xl p-5"
                        >
                          <div className="flex flex-wrap justify-between gap-2 mb-4">
                            <h4 className="font-semibold text-white">
                              Question {index + 1}
                            </h4>
                            <span className="text-xs bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 px-3 py-1 rounded-full">
                              {item.difficulty || 'N/A'}
                            </span>
                          </div>

                          <p className="text-slate-200 leading-relaxed mb-5">
                            {item.question}
                          </p>

                          <div className="mb-5">
                            <p className="text-sm font-semibold text-slate-300 mb-2">
                              Your Answer
                            </p>
                            <div className="bg-[#222826] border border-[#343D37] rounded-lg p-4 text-sm text-slate-300 whitespace-pre-wrap">
                              {item.answer || 'No answer submitted.'}
                            </div>
                          </div>

                          {item.total_score !== null && (
                            <>
                              <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-4 mb-5">
                                <p className="text-sm text-slate-400">Total Score</p>
                                <p className="text-2xl font-bold text-emerald-400">
                                  {Number(item.total_score).toFixed(2)}/10
                                </p>
                              </div>

                              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-5">
                                {[
                                  ['Correctness', item.correctness],
                                  ['Relevance', item.relevance],
                                  ['Completeness', item.completeness],
                                  ['Clarity', item.clarity],
                                  ['Explanation Quality', item.explanation_quality]
                                ].map(([label, value]) => (
                                  <div key={label} className="bg-[#222826] border border-[#343D37] rounded-lg p-3">
                                    <p className="text-xs text-slate-400">{label}</p>
                                    <p className="font-semibold text-white mt-1">
                                      {value !== null && value !== undefined
                                        ? `${Number(value).toFixed(1)}/10`
                                        : 'N/A'}
                                    </p>
                                  </div>
                                ))}
                              </div>

                              {[
                                ['AI Feedback', item.feedback, 'text-emerald-300'],
                                ['Strengths', item.strengths, 'text-green-300'],
                                ['Areas to Improve', item.weaknesses, 'text-orange-300'],
                                ['Improved Answer', item.improved_answer, 'text-emerald-300']
                              ].map(([title, value, color]) => (
                                value && (
                                  <div key={title} className="mb-4">
                                    <h5 className={`text-sm font-semibold mb-2 ${color}`}>
                                      {title}
                                    </h5>
                                    <div className="bg-[#222826] border border-[#343D37] rounded-lg p-4 text-sm text-slate-300 whitespace-pre-wrap leading-relaxed">
                                      {value}
                                    </div>
                                  </div>
                                )
                              ))}
                            </>
                          )}

                          {item.total_score === null && (
                            <p className="text-yellow-400 text-sm">
                              This question has not been evaluated yet.
                            </p>
                          )}
                        </div>
                      ))}

                      {selectedInterview.results.length === 0 && (
                        <p className="text-center text-slate-400 py-8">
                          No questions found for this interview.
                        </p>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        <footer className="text-center text-slate-600 text-xs py-6 border-t border-[#343D37]">
          AI-Powered Adaptive Interview Simulator
          <span className="mx-2 text-emerald-500">·</span>
          Built for continuous improvement
        </footer>
      </main>
    </div>
  )
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />

        <Route path="/" element={
          <ProtectedRoute><Dashboard /></ProtectedRoute>
        } />

        <Route path="/setup" element={
          <ProtectedRoute><InterviewSetup /></ProtectedRoute>
        } />

        <Route path="/interview" element={
          <ProtectedRoute><InterviewPage /></ProtectedRoute>
        } />

        <Route path="/results" element={
          <ProtectedRoute><Results /></ProtectedRoute>
        } />
      </Routes>
    </BrowserRouter>
  )
}

export default App


