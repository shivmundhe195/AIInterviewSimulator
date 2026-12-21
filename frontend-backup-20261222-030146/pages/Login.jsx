import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";

function Login() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    email: "",
    password: ""
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await api.post("/auth/login", form);

      localStorage.setItem("access_token", response.data.access_token);
      localStorage.setItem("user", JSON.stringify(response.data.user));

      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-5 text-white">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-8">
        <h1 className="text-3xl font-bold text-blue-400 mb-2">Welcome Back</h1>
        <p className="text-slate-400 mb-7">Login to AI Interview Simulator</p>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block mb-2">Email</label>
            <input name="email" type="email" required value={form.email}
              onChange={handleChange}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 outline-none focus:border-blue-500" />
          </div>

          <div>
            <label className="block mb-2">Password</label>
            <input name="password" type="password" required value={form.password}
              onChange={handleChange}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 outline-none focus:border-blue-500" />
          </div>

          {error && <p className="text-red-400 text-sm">{error}</p>}

          <button disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 p-3 rounded-lg font-semibold">
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        <p className="text-slate-400 mt-6 text-center">
          New user? <Link to="/signup" className="text-blue-400">Create Account</Link>
        </p>
      </div>
    </div>
  );
}

export default Login;
