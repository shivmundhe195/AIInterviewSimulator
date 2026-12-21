import { useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, Trophy } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from "recharts";

function Results() {
  const navigate = useNavigate();
  const location = useLocation();

  const result = location.state?.result;

  if (!result) {
    return (
      <div className="min-h-screen bg-[#171A19] text-white flex items-center justify-center">
        <div>
          <h2 className="text-2xl mb-4">Results Not Available</h2>
          <button onClick={() => navigate("/")}
            className="bg-emerald-600 px-5 py-3 rounded-lg">
            Dashboard
          </button>
        </div>
      </div>
    );
  }

  const chartData = result.results.map((item, index) => ({
    name: `Q${index + 1}`,
    Score: item.total_score,
  }));

  const average = result.final_score;

  return (
    <div className="min-h-screen bg-[#171A19] text-white p-6 md:p-10">
      <button onClick={() => navigate("/")}
        className="flex items-center gap-2 text-slate-400 mb-8">
        <ArrowLeft size={20} /> Dashboard
      </button>

      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-10">
          <Trophy size={48} className="text-yellow-400 mx-auto mb-4" />
          <h1 className="text-3xl font-bold text-emerald-400">
            Interview Results
          </h1>
          <p className="text-slate-400 mt-2">
            Your AI-powered performance evaluation
          </p>
        </div>

        <div className="bg-[#202723] border border-[#343D37] rounded-2xl p-8 text-center mb-8">
          <p className="text-slate-400 mb-2">Final Score</p>
          <h2 className="text-6xl font-bold text-green-400">
            {average}/10
          </h2>
          <p className="text-slate-400 mt-3">
            {average >= 8 ? "Excellent Performance" :
             average >= 5 ? "Good Effort - Keep Improving" :
             "Needs More Practice"}
          </p>
          <p className="text-sm text-slate-500 mt-2">
            {result.total_questions} questions evaluated
          </p>
        </div>

        <div className="bg-[#202723] border border-[#343D37] rounded-2xl p-6 mb-8">
          <h2 className="text-xl font-bold mb-6">
            Question-wise Performance
          </h2>

          <div className="w-full h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 15, right: 25, left: 10, bottom: 10 }}
                barCategoryGap="35%"
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="name"
                  interval={0}
                  tick={{ fill: "#cbd5e1", fontSize: 13 }}
                  axisLine={{ stroke: "#475569" }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 10]}
                  ticks={[0, 2, 4, 6, 8, 10]}
                  width={35}
                  tick={{ fill: "#cbd5e1", fontSize: 12 }}
                  axisLine={false}
                />
                <Tooltip
                  formatter={(value) => [`${value}/10`, "Score"]}
                  contentStyle={{
                    backgroundColor: "#1e293b",
                    border: "1px solid #475569",
                    borderRadius: "10px",
                    color: "#ffffff"
                  }}
                />
                <Bar
                  dataKey="Score"
                  fill="#6366f1"
                  radius={[8, 8, 0, 0]}
                  maxBarSize={55}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="space-y-6">
          {result.results.map((item, index) => (
            <div key={item.question_id}
              className="bg-[#202723] border border-[#343D37] rounded-2xl p-6">

              <div className="flex justify-between gap-4 mb-4">
                <h3 className="font-bold text-lg">
                  Question {index + 1}
                </h3>
                <span className="text-green-400 font-bold">
                  {item.total_score}/10
                </span>
              </div>

              <p className="text-slate-300 mb-4">{item.question}</p>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-5">
                {[
                  ["Correctness", item.correctness],
                  ["Relevance", item.relevance],
                  ["Completeness", item.completeness],
                  ["Clarity", item.clarity],
                  ["Explanation", item.explanation_quality],
                ].map(([label, score]) => (
                  <div key={label} className="bg-[#2A332E] p-3 rounded-lg">
                    <p className="text-slate-400 text-sm">{label}</p>
                    <p className="text-xl font-bold">{score}/10</p>
                  </div>
                ))}
              </div>

              <div className="space-y-4">
                <div>
                  <h4 className="text-emerald-400 font-semibold">AI Feedback</h4>
                  <p className="text-slate-300 mt-1">{item.feedback}</p>
                </div>

                <div>
                  <h4 className="text-green-400 font-semibold">Strengths</h4>
                  <p className="text-slate-300 mt-1">{item.strengths}</p>
                </div>

                <div>
                  <h4 className="text-orange-400 font-semibold">Weaknesses</h4>
                  <p className="text-slate-300 mt-1">{item.weaknesses}</p>
                </div>

                <div>
                  <h4 className="text-emerald-400 font-semibold">Improved Answer</h4>
                  <p className="text-slate-300 mt-1">{item.improved_answer}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <button onClick={() => navigate("/setup")}
          className="w-full bg-emerald-600 hover:bg-emerald-500 p-4 rounded-xl font-semibold mt-8">
          Start Another Interview
        </button>
      </div>
    </div>
  );
}

export default Results;



