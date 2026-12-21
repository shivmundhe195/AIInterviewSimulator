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
  LayoutDashboard, Mic, History, Settings,
  User, TrendingUp, Target, Award, Clock, Plus,
  LogOut, RefreshCw, Eye, X
} from 'lucide-react'

function Dashboard() {
  const navigate = useNavigate()

  const user = JSON.parse(localStorage.getItem('user') || 'null')

  const [interviews, setInterviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [historySearch, setHistorySearch] = useState('')
  const [historyStatus, setHistoryStatus] = useState('all')

  const filteredInterviews = interviews.filter((item) => {
    const matchesRole = (item.job_role || '')
      .toLowerCase()
      .includes(historySearch.toLowerCase())

    const matchesStatus = historyStatus === 'all' ||
      (item.status || '').toLowerCase() === historyStatus

    return matchesRole && matchesStatus
  })
  const [selectedInterview, setSelectedInterview] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState('')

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
      icon: <Mic size={24} />,
      color: 'text-blue-400'
    },
    {
      title: 'Average Score',
      value: `${average}/10`,
      icon: <Target size={24} />,
      color: 'text-green-400'
    },
    {
      title: 'Best Score',
      value: `${best}/10`,
      icon: <Award size={24} />,
      color: 'text-yellow-400'
    },
    {
      title: 'Completed',
      value: completed.length,
      icon: <Clock size={24} />,
      color: 'text-purple-400'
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
    <div className="min-h-screen bg-slate-950 text-white flex">

      <aside className="w-64 bg-slate-900 border-r border-slate-800 p-6 hidden md:block">
        <h1 className="text-xl font-bold text-blue-400 mb-10">
          AI Interview <span className="block text-white">Simulator</span>
        </h1>

        <nav className="space-y-3">
          <div className="flex items-center gap-3 bg-blue-600 p-3 rounded-xl">
            <LayoutDashboard size={20} /> Dashboard
          </div>

          <button
            onClick={() => navigate('/setup')}
            className="flex items-center gap-3 p-3 text-slate-400 hover:text-white w-full"
          >
            <Mic size={20} /> Interviews
          </button>

          <button
            onClick={() => document.getElementById('history')?.scrollIntoView({ behavior: 'smooth' })}
            className="flex items-center gap-3 p-3 text-slate-400 hover:text-white w-full"
          >
            <History size={20} /> History
          </button>

          <div className="flex items-center gap-3 p-3 text-slate-400">
            <Settings size={20} /> Settings
          </div>
        </nav>

        <button
          onClick={logout}
          className="flex items-center gap-3 text-red-400 mt-12 p-3 hover:bg-slate-800 rounded-lg w-full"
        >
          <LogOut size={20} /> Logout
        </button>
      </aside>

      <main className="flex-1 p-5 md:p-10 min-w-0">

        <header className="flex flex-wrap justify-between items-center gap-4 mb-10">
          <div>
            <h2 className="text-2xl font-bold">Dashboard</h2>
            <p className="text-slate-400 mt-1">
              Welcome back, {user?.name || 'Student'}! Ready to improve your interview skills?
            </p>
          </div>

          <div className="flex items-center gap-3">
            <User className="text-blue-400" />

            <span className="text-sm text-slate-300">
              {user?.name || 'Student'}
            </span>

            <button
              onClick={logout}
              className="bg-red-600 hover:bg-red-700 px-4 py-2 rounded-lg flex items-center gap-2"
            >
              <LogOut size={16} /> Logout
            </button>
          </div>
        </header>

        <section className="bg-gradient-to-r from-blue-700 to-indigo-700 rounded-2xl p-8 mb-8">
          <h2 className="text-3xl font-bold mb-3">
            Practice. Improve. Succeed.
          </h2>

          <p className="text-blue-100 mb-6">
            Prepare for your next interview with AI-powered practice.
          </p>

          <button
            onClick={() => navigate('/setup')}
            className="bg-white text-blue-700 px-6 py-3 rounded-xl font-semibold flex items-center gap-2 hover:bg-blue-50"
          >
            <Plus size={20} /> Start New Interview
          </button>
        </section>

        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-8">
          {stats.map((stat) => (
            <div
              key={stat.title}
              className="bg-slate-900 border border-slate-800 rounded-2xl p-6"
            >
              <div className={`${stat.color} mb-4`}>
                {stat.icon}
              </div>

              <p className="text-slate-400 text-sm">{stat.title}</p>

              <h3 className="text-3xl font-bold mt-2">
                {stat.value}
              </h3>
            </div>
          ))}
        </section>

        <section className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-8">

          <div id="history" className="bg-slate-900 border border-slate-800 rounded-2xl p-6 min-w-0">
            <div className="flex justify-between items-center mb-6 gap-3">
              <div>
                <h3 className="text-xl font-semibold">Recent Interviews</h3>
                <p className="text-slate-400 text-sm mt-1">
                  Your latest interview activity
                </p>
              </div>

              <button
                onClick={fetchHistory}
                className="text-blue-400 hover:text-blue-300"
                title="Refresh history"
              >
                <RefreshCw size={20} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
              <input
                type="text"
                placeholder="Search by job role..."
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-3 text-white placeholder-slate-400 focus:outline-none focus:border-blue-500"
              />

              <select
                value={historyStatus}
                onChange={(e) => setHistoryStatus(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-blue-500"
              >
                <option value="all">All Statuses</option>
                <option value="completed">Completed</option>
                <option value="pending">Pending</option>
              </select>
            </div>

            {loading ? (
              <p className="text-slate-400 text-center py-10">
                Loading interview history...
              </p>
            ) : error ? (
              <div className="text-center py-8">
                <p className="text-red-400 mb-4">{error}</p>
                <button
                  onClick={fetchHistory}
                  className="bg-blue-600 px-4 py-2 rounded-lg"
                >
                  Try Again
                </button>
              </div>
            ) : interviews.length === 0 ? (
              <div className="text-center py-10">
                <History size={40} className="mx-auto text-slate-600 mb-3" />
                <p className="text-slate-400">
                  No interviews yet. Start your first interview!
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredInterviews.length === 0 && (
                  <p className="text-slate-400 text-center py-8">
                    No interviews match your search or filter.
                  </p>
                )}

                {filteredInterviews.slice(0, 8).map((item) => (
                  <div
                    key={item.interview_id}
                    className="bg-slate-800/70 border border-slate-700 rounded-xl p-4"
                  >
                    <div className="flex justify-between items-start gap-3">
                      <div className="min-w-0">
                        <h4 className="font-semibold text-white">
                          {item.job_role}
                        </h4>

                        <p className="text-sm text-slate-400 mt-1">
                          {item.category} • {item.difficulty}
                        </p>
                      </div>

                      <span className={`text-xs px-3 py-1 rounded-full whitespace-nowrap ${
                        item.status?.toLowerCase() === 'completed'
                          ? 'bg-green-500/20 text-green-400'
                          : 'bg-yellow-500/20 text-yellow-400'
                      }`}>
                        {item.status}
                      </span>
                    </div>

                    <div className="flex flex-wrap justify-between gap-2 mt-4 text-sm">
                      <span className="text-slate-400">
                        {formatDate(item.created_at)}
                      </span>

                      <span className="text-blue-400 font-semibold">
                        {item.status?.toLowerCase() === 'completed'
                          ? `${Number(item.final_score || 0).toFixed(2)}/10`
                          : 'Not evaluated'}
                      </span>
                    </div>

                    <button
                      onClick={() => fetchInterviewDetails(item.interview_id)}
                      className="mt-4 w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium py-2.5 rounded-lg transition"
                    >
                      <Eye size={16} />
                      View Details
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <h3 className="text-xl font-semibold mb-2">
              Performance Overview
            </h3>

            <p className="text-slate-400 text-sm mb-6">
              Scores from your completed interviews
            </p>

            {completed.length === 0 ? (
              <div className="text-center py-10">
                <TrendingUp size={40} className="mx-auto text-slate-600 mb-3" />
                <p className="text-slate-400">
                  Complete an interview to see your performance.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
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

                        <span className="text-blue-400 font-semibold">
                          {score.toFixed(2)}/10
                        </span>
                      </div>

                      <div className="w-full bg-slate-800 rounded-full h-3 overflow-hidden">
                        <div
                          className="bg-gradient-to-r from-blue-500 to-indigo-500 h-3 rounded-full"
                          style={{ width: `${score * 10}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

            <div className="mt-8 pt-5 border-t border-slate-800">
              <p className="text-slate-400 text-sm">
                Completed interviews: {completed.length}
              </p>

              <p className="text-slate-400 text-sm mt-2">
                Average performance: {average}/10
              </p>
            </div>
          </div>

        </section>

        { (detailLoading || detailError || selectedInterview) && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-2xl">

              <div className="sticky top-0 bg-slate-900 border-b border-slate-800 p-5 flex justify-between items-center z-10">
                <div>
                  <h2 className="text-xl font-bold text-white">Interview Details</h2>
                  <p className="text-sm text-slate-400 mt-1">
                    Complete interview performance report
                  </p>
                </div>

                <button
                  onClick={() => {
                    setSelectedInterview(null)
                    setDetailError('')
                  }}
                  className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="p-5 md:p-6">

                {detailLoading && (
                  <p className="text-center text-blue-400 py-12">
                    Loading interview details...
                  </p>
                )}

                {detailError && (
                  <p className="text-center text-red-400 py-12">
                    {detailError}
                  </p>
                )}

                {selectedInterview && (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-7">
                      <div className="bg-slate-800 rounded-xl p-4">
                        <p className="text-sm text-slate-400">Job Role</p>
                        <p className="font-semibold mt-1">
                          {selectedInterview.interview.job_role}
                        </p>
                      </div>

                      <div className="bg-slate-800 rounded-xl p-4">
                        <p className="text-sm text-slate-400">Category</p>
                        <p className="font-semibold mt-1">
                          {selectedInterview.interview.category}
                        </p>
                      </div>

                      <div className="bg-slate-800 rounded-xl p-4">
                        <p className="text-sm text-slate-400">Final Score</p>
                        <p className="font-bold text-blue-400 text-xl mt-1">
                          {Number(selectedInterview.interview.final_score || 0).toFixed(2)}/10
                        </p>
                      </div>
                    </div>

                    <h3 className="text-lg font-bold mb-4">
                      Question-wise Evaluation
                    </h3>

                    <div className="space-y-5">
                      {selectedInterview.results.map((item, index) => (
                        <div
                          key={item.question_id}
                          className="bg-slate-800/70 border border-slate-700 rounded-xl p-5"
                        >
                          <div className="flex flex-wrap justify-between gap-2 mb-3">
                            <h4 className="font-semibold text-white">
                              Question {index + 1}
                            </h4>

                            <span className="text-xs bg-blue-500/20 text-blue-300 px-3 py-1 rounded-full">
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
                            <div className="bg-slate-900 rounded-lg p-4 text-sm text-slate-300 whitespace-pre-wrap">
                              {item.answer || 'No answer submitted.'}
                            </div>
                          </div>

                          {item.total_score !== null && (
                            <>
                              <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4 mb-5">
                                <p className="text-sm text-slate-400">Total Score</p>
                                <p className="text-2xl font-bold text-blue-400">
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
                                  <div key={label} className="bg-slate-900 rounded-lg p-3">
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
                                ['AI Feedback', item.feedback, 'text-blue-300'],
                                ['Strengths', item.strengths, 'text-green-300'],
                                ['Areas to Improve', item.weaknesses, 'text-orange-300'],
                                ['Improved Answer', item.improved_answer, 'text-purple-300']
                              ].map(([title, value, color]) => (
                                value && (
                                  <div key={title} className="mb-4">
                                    <h5 className={`text-sm font-semibold mb-2 ${color}`}>
                                      {title}
                                    </h5>
                                    <div className="bg-slate-900 rounded-lg p-4 text-sm text-slate-300 whitespace-pre-wrap leading-relaxed">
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
        <footer className="text-center text-slate-600 text-sm py-5">
          AI-Powered Adaptive Interview Simulator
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
