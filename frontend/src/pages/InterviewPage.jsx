import { useState, useRef, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Mic,
  Square,
  Send,
  ArrowLeft,
  Brain,
  Loader2,
  Volume2,
  Pause,
  Play,
  LogOut,
} from "lucide-react";
import api from "../services/api";

function InterviewPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const storedSession = (() => {
    try {
      return JSON.parse(localStorage.getItem("activeInterviewSession") || "null");
    } catch {
      return null;
    }
  })();

  const isResumeMode = location.state?.mode === "resume";
  const resumeSession = isResumeMode
    ? (location.state?.resumeSession || storedSession)
    : null;
  const config = location.state?.config || resumeSession?.config || {};

  const [interviewId, setInterviewId] = useState(resumeSession?.interviewId || null);
  const [question, setQuestion] = useState(resumeSession?.question || null);
  const [questionNumber, setQuestionNumber] = useState(resumeSession?.questionNumber || 0);
  const [totalQuestions, setTotalQuestions] = useState(
    Number(resumeSession?.totalQuestions || config.questions || 5)
  );

  const safeTotal = Math.max(1, Number(totalQuestions) || 5);
  const safeCurrent = Math.max(1, Number(questionNumber) || 1);
  const progress = Math.min(100, (safeCurrent / safeTotal) * 100);
  const [answer, setAnswer] = useState(resumeSession?.answer || "");
  const [difficulty, setDifficulty] = useState(
    resumeSession?.difficulty || config.difficulty || "Easy"
  );

  const [loading, setLoading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [error, setError] = useState("");
  const [paused, setPaused] = useState(false);

  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  // Automatically preserve the active interview in this browser.
  useEffect(() => {
    if (!interviewId || !question) return;

    const session = {
      interviewId,
      question,
      questionNumber,
      totalQuestions,
      answer,
      difficulty,
      config,
      savedAt: new Date().toISOString()
    };

    localStorage.setItem("activeInterviewSession", JSON.stringify(session));
  }, [interviewId, question, questionNumber, totalQuestions, answer, difficulty]);

  const saveAndGoDashboard = () => {
    if (recording || transcribing || loading) return;

    if (!window.confirm("Save your interview progress and go to Dashboard?")) {
      return;
    }

    window.speechSynthesis?.cancel();
    navigate("/");
  };

  const leaveInterview = () => {
    if (recording || transcribing || loading) return;

    if (!window.confirm("Leave this interview? Your current progress will be saved so you can resume later.")) {
      return;
    }

    window.speechSynthesis?.cancel();
    navigate("/");
  };


  // Start adaptive interview
  const startInterview = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.post("/interview/start", {
        job_role: config.role || config.job_role,
        category: config.category,
        difficulty: config.difficulty || "Easy",
        count: Number(config.questions || 5),
      });

      setInterviewId(response.data.interview_id);
      setQuestion(response.data.question);
      setQuestionNumber(response.data.current_question || 1);
      setTotalQuestions(response.data.total_questions);
      setDifficulty(response.data.question.difficulty);
    } catch (err) {
      setError(
        err.response?.data?.error ||
        err.response?.data?.message ||
        "Unable to start interview."
      );
    } finally {
      setLoading(false);
    }
  };

  // Start voice recording
  const startRecording = async () => {
    try {
      setError("");

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });

      streamRef.current = stream;
      chunksRef.current = [];

      const options = MediaRecorder.isTypeSupported(
        "audio/webm;codecs=opus"
      )
        ? { mimeType: "audio/webm;codecs=opus" }
        : {};

      const recorder = new MediaRecorder(stream, options);

      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        const audioBlob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });

        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;

        if (!audioBlob.size) {
          setError("No audio recorded. Please try again.");
          return;
        }

        const formData = new FormData();

        formData.append(
          "audio",
          audioBlob,
          "interview-answer.webm"
        );

        try {
          setTranscribing(true);

          // Do not manually set multipart Content-Type.
          const response = await api.post(
            "/interview/transcribe",
            formData
          );

          setAnswer(response.data.transcript || "");
        } catch (err) {
          setError(
            err.response?.data?.error ||
            "Unable to transcribe audio. Please try again."
          );
        } finally {
          setTranscribing(false);
        }
      };

      recorder.start();
      setRecording(true);
    } catch (err) {
      setError(
        "Microphone access denied. Please allow microphone permission."
      );
    }
  };

  // Stop voice recording
  const stopRecording = () => {
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
    }

    setRecording(false);
  };

  // Text-to-speech
  const speakQuestion = () => {
    if (!question?.question) return;

    window.speechSynthesis.cancel();

    const speech = new SpeechSynthesisUtterance(
      question.question
    );

    speech.lang = "en-US";
    speech.rate = 0.9;

    window.speechSynthesis.speak(speech);
  };

  // Submit answer and get next adaptive question
  const submitAnswer = async () => {
    if (!answer.trim()) {
      setError("Please enter or record your answer.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await api.post("/interview/answer", {
        interview_id: interviewId,
        question_id: question.id,
        answer: answer.trim(),
      });

      // Interview completed
      if (response.data.completed) {
        localStorage.removeItem("activeInterviewSession");
        navigate("/results", {
          state: {
            result: response.data.result,
          },
        });

        return;
      }

      // Update next adaptive question
      setQuestion(response.data.next_question);
      setQuestionNumber(response.data.current_question || 1);
      setDifficulty(response.data.next_question.difficulty);
      setAnswer("");
    } catch (err) {
      setError(
        err.response?.data?.error ||
        err.response?.data?.message ||
        "Unable to submit answer."
      );
    } finally {
      setLoading(false);
    }
  };

  // Start screen
  if (!interviewId && !loading) {
    return (
      <div className="min-h-screen bg-[#171A19] text-white flex items-center justify-center p-6">
        <div className="w-full max-w-lg bg-[#202723] border border-[#343D37] rounded-2xl p-8">
          <Brain size={45} className="text-emerald-400 mb-5" />

          <h1 className="text-2xl font-bold mb-3">
            Adaptive AI Interview
          </h1>

          <p className="text-slate-400 mb-6">
            Your next question will automatically adapt
            according to your answer performance.
          </p>

          <div className="space-y-2 mb-6 text-sm">
            <p>Job Role: {config.role || config.job_role}</p>
            <p>Category: {config.category}</p>
            <p>Starting Difficulty: {difficulty}</p>
            <p>Total Questions: {totalQuestions}</p>
          </div>

          {error && (
            <p className="text-red-400 mb-4">{error}</p>
          )}

          <button
            onClick={startInterview}
            className="w-full bg-emerald-600 hover:bg-emerald-500 py-3 rounded-xl font-semibold"
          >
            Start Interview
          </button>
        </div>
      </div>
    );
  }

  if (loading && !question) {
    return (
      <div className="min-h-screen bg-[#171A19] text-white flex items-center justify-center">
        <Loader2 className="animate-spin mr-3" />
        Starting your interview...
      </div>
    );
  }

  if (!question) return null;

  return (
    <div className="min-h-screen bg-[#171A19] text-white p-5 md:p-10">
      <div className="max-w-4xl mx-auto">

        <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
          <button
            onClick={saveAndGoDashboard}
            disabled={loading || recording || transcribing}
            className="flex items-center gap-2 text-slate-400 hover:text-white disabled:opacity-40"
          >
            <ArrowLeft size={18} />
            Dashboard
          </button>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setPaused(true)}
              disabled={loading || recording || transcribing}
              className="flex items-center gap-2 bg-amber-500/10 border border-amber-500/30 text-amber-300 hover:bg-amber-500/20 px-4 py-2 rounded-lg disabled:opacity-40"
            >
              <Pause size={17} />
              Take a Break
            </button>

            <button
              onClick={leaveInterview}
              disabled={loading || recording || transcribing}
              className="flex items-center gap-2 bg-red-500/10 border border-red-500/30 text-red-300 hover:bg-red-500/20 px-4 py-2 rounded-lg disabled:opacity-40"
            >
              <LogOut size={17} />
              Leave Interview
            </button>
          </div>
        </div>

        {paused && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-5">
            <div className="w-full max-w-md bg-[#202723] border border-[#343D37] rounded-2xl p-8 text-center">
              <div className="w-16 h-16 rounded-2xl bg-amber-500/10 flex items-center justify-center mx-auto mb-5">
                <Pause size={30} className="text-amber-300" />
              </div>

              <h2 className="text-2xl font-bold mb-3">Interview Paused</h2>
              <p className="text-slate-400 mb-7">
                Take your time. Your current question and answer are saved.
              </p>

              <button
                onClick={() => setPaused(false)}
                className="w-full flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-[#07130E] py-3 rounded-xl font-bold"
              >
                <Play size={18} />
                Resume Interview
              </button>

              <button
                onClick={saveAndGoDashboard}
                className="mt-3 w-full text-slate-400 hover:text-white py-2"
              >
                Go to Dashboard
              </button>
            </div>
          </div>
        )}

        <div className="bg-[#202723] border border-[#343D37] rounded-2xl p-6 md:p-8">

          <div className="flex justify-between items-center mb-6">
            <div>
              <p className="text-emerald-400 text-sm font-semibold">
                ADAPTIVE INTERVIEW
              </p>

              <h1 className="text-2xl font-bold mt-1">
                Interview Session
              </h1>
            </div>

            <span className="bg-emerald-500/20 text-emerald-300 px-4 py-2 rounded-full text-sm">
              {difficulty}
            </span>
          </div>

          <div className="flex justify-between text-sm text-slate-400 mb-3">
            <span>
              Question {safeCurrent} of {safeTotal}
            </span>

            <span>
              {Math.round(
                (safeCurrent / safeTotal) * 100
              )}%
            </span>
          </div>

          <div className="w-full h-2 bg-[#2A332E] rounded-full mb-8">
            <div
              className="h-2 bg-emerald-500 rounded-full transition-all"
              style={{
                width: `${
                  (safeCurrent / safeTotal) * 100
                }%`,
              }}
            />
          </div>

          <div className="bg-[#2A332E]/70 rounded-xl p-6 mb-6">
            <p className="text-sm text-emerald-300 mb-3">
              QUESTION {questionNumber}
            </p>

            <h2 className="text-xl md:text-2xl font-semibold leading-relaxed">
              {question.question}
            </h2>

            <button
              onClick={speakQuestion}
              className="mt-5 flex items-center gap-2 text-emerald-300 hover:text-emerald-200"
            >
              <Volume2 size={19} />
              Listen to Question
            </button>
          </div>

          <label className="block text-sm font-medium mb-3">
            Your Answer
          </label>

          <textarea
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="Type your answer here or record your voice..."
            rows={7}
            className="w-full bg-[#2A332E] border border-[#3C4840] rounded-xl p-4 outline-none focus:border-indigo-500 resize-none"
            disabled={loading || transcribing}
          />

          <div className="flex flex-wrap gap-3 mt-4">

            {!recording ? (
              <button
                onClick={startRecording}
                disabled={loading || transcribing}
                className="flex items-center gap-2 bg-rose-600 hover:bg-rose-700 px-5 py-3 rounded-xl disabled:opacity-50"
              >
                <Mic size={18} />
                Start Recording
              </button>
            ) : (
              <button
                onClick={stopRecording}
                className="flex items-center gap-2 bg-red-700 hover:bg-red-800 px-5 py-3 rounded-xl"
              >
                <Square size={18} />
                Stop Recording
              </button>
            )}

            {transcribing && (
              <span className="flex items-center gap-2 text-emerald-300">
                <Loader2 className="animate-spin" size={18} />
                Transcribing audio...
              </span>
            )}

          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-300 rounded-xl p-3 mt-5">
              {error}
            </div>
          )}

          <div className="flex justify-end mt-8">
            <button
              onClick={submitAnswer}
              disabled={
                loading ||
                transcribing ||
                recording ||
                !answer.trim()
              }
              className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-7 py-3 rounded-xl font-semibold"
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" size={18} />
                  Evaluating...
                </>
              ) : (
                <>
                  Submit Answer
                  <Send size={18} />
                </>
              )}
            </button>
          </div>

        </div>

        <p className="text-center text-slate-500 text-sm mt-6">
          AI-powered adaptive evaluation adjusts your
          interview difficulty based on your performance.
        </p>

      </div>
    </div>
  );
}

export default InterviewPage;






