import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Briefcase, Brain, Mic, Type, Play, Loader2 } from "lucide-react";
import api from "../services/api";

function InterviewSetup() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    role: "Software Developer",
    category: "Technical",
    difficulty: "Medium",
    questions: "5",
    mode: "Text",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleStart = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await api.post("/interview/generate", {
        job_role: form.role,
        category: form.category,
        difficulty: form.difficulty,
        count: Number(form.questions),
      });

      const { interview_id, questions } = response.data;

      if (!interview_id || !questions?.length) {
        throw new Error("Interview data is incomplete.");
      }

      navigate("/interview", {
        state: {
          interviewId: interview_id,
          config: form,
          questions,
        },
      });

    } catch (err) {
      console.error(err);
      setError(
        err.response?.data?.error ||
        err.response?.data?.message ||
        err.message ||
        "Unable to generate questions."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white p-6 md:p-10">
      <button
        onClick={() => navigate("/")}
        className="flex items-center gap-2 text-slate-400 hover:text-white mb-8"
      >
        <ArrowLeft size={20} /> Back to Dashboard
      </button>

      <div className="max-w-3xl mx-auto">
        <h1 className="text-3xl font-bold text-blue-400 mb-2">
          Configure Your Interview
        </h1>

        <p className="text-slate-400 mb-8">
          Customize your AI-powered interview practice session.
        </p>

        <form
          onSubmit={handleStart}
          className="bg-slate-900 border border-slate-800 rounded-2xl p-6 md:p-8 space-y-6"
        >
          <div>
            <label className="flex items-center gap-2 mb-2">
              <Briefcase size={18} /> Job Role
            </label>
            <select name="role" value={form.role} onChange={handleChange}
              className="w-full bg-slate-800 rounded-lg p-3">
              {["Software Developer", "Web Developer", "Python Developer",
                "Data Analyst", "Java Developer", "Frontend Developer",
                "Backend Developer"].map(x => <option key={x}>{x}</option>)}
            </select>
          </div>

          <div>
            <label className="flex items-center gap-2 mb-2">
              <Brain size={18} /> Interview Category
            </label>
            <select name="category" value={form.category} onChange={handleChange}
              className="w-full bg-slate-800 rounded-lg p-3">
              {["Technical", "HR", "Behavioral", "Mixed"].map(x =>
                <option key={x}>{x}</option>)}
            </select>
          </div>

          <div>
            <label className="block mb-2">Difficulty Level</label>
            <div className="grid grid-cols-3 gap-3">
              {["Easy", "Medium", "Hard"].map(level => (
                <button key={level} type="button"
                  onClick={() => setForm({ ...form, difficulty: level })}
                  className={`p-3 rounded-lg border ${
                    form.difficulty === level
                      ? "bg-blue-600 border-blue-500"
                      : "bg-slate-800 border-slate-700"
                  }`}>
                  {level}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block mb-2">Number of Questions</label>
            <select name="questions" value={form.questions} onChange={handleChange}
              className="w-full bg-slate-800 rounded-lg p-3">
              {["5", "10", "15", "20"].map(x =>
                <option key={x} value={x}>{x} Questions</option>)}
            </select>
          </div>

          <div>
            <label className="block mb-3">Answer Mode</label>
            <div className="grid grid-cols-2 gap-4">
              {[
                { name: "Text", icon: <Type size={20} /> },
                { name: "Voice", icon: <Mic size={20} /> },
              ].map(item => (
                <button key={item.name} type="button"
                  onClick={() => setForm({ ...form, mode: item.name })}
                  className={`flex justify-center items-center gap-2 p-4 rounded-lg border ${
                    form.mode === item.name
                      ? "bg-blue-600 border-blue-500"
                      : "bg-slate-800 border-slate-700"
                  }`}>
                  {item.icon} {item.name}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="bg-red-900/30 border border-red-500 text-red-300 p-4 rounded-lg">
              {error}
            </div>
          )}

          <button type="submit" disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 p-4 rounded-xl font-semibold flex justify-center items-center gap-2">
            {loading ? <><Loader2 className="animate-spin" /> Generating...</>
              : <><Play size={20} /> Start Interview</>}
          </button>
        </form>
      </div>
    </div>
  );
}

export default InterviewSetup;
