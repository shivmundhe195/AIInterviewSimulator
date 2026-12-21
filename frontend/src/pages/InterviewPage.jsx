import { useState, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Mic,
  Square,
  Send,
  ArrowLeft,
  Brain,
  Loader2,
  Volume2,
} from "lucide-react";
import api from "../services/api";

function InterviewPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const config = location.state?.config || {};

  const [interviewId, setInterviewId] = useState(null);
  const [question, setQuestion] = useState(null);
  const [questionNumber, setQuestionNumber] = useState(0);
  const [totalQuestions, setTotalQuestions] = useState(
    Number(config.questions || 5)
  );

  const safeTotal = Math.max(1, Number(totalQuestions) || 5);
  const safeCurrent = Math.max(1, Number(questionNumber) || 1);
  const progress = Math.min(100, (safeCurrent / safeTotal) * 100);
  const [answer, setAnswer] = useState("");
  const [difficulty, setDifficulty] = useState(
    config.difficulty || "Easy"
  );

  const [loading, setLoading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [error, setError] = useState("");

  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);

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
      setQuestionNumber(response.data.current_question);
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
        navigate("/results", {
          state: {
            result: response.data.result,
          },
        });

        return;
      }

      // Update next adaptive question
      setQuestion(response.data.next_question);
      setQuestionNumber(response.data.current_question);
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
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">
        <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl p-8">
          <Brain size={45} className="text-indigo-400 mb-5" />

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
            className="w-full bg-indigo-600 hover:bg-indigo-700 py-3 rounded-xl font-semibold"
          >
            Start Interview
          </button>
        </div>
      </div>
    );
  }

  if (loading && !question) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
        <Loader2 className="animate-spin mr-3" />
        Starting your interview...
      </div>
    );
  }

  if (!question) return null;

  return (
    <div className="min-h-screen bg-slate-950 text-white p-5 md:p-10">
      <div className="max-w-4xl mx-auto">

        <button
          onClick={() => navigate("/")}
          className="flex items-center gap-2 text-slate-400 hover:text-white mb-8"
        >
          <ArrowLeft size={18} />
          Dashboard
        </button>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 md:p-8">

          <div className="flex justify-between items-center mb-6">
            <div>
              <p className="text-indigo-400 text-sm font-semibold">
                ADAPTIVE INTERVIEW
              </p>

              <h1 className="text-2xl font-bold mt-1">
                Interview Session
              </h1>
            </div>

            <span className="bg-indigo-500/20 text-indigo-300 px-4 py-2 rounded-full text-sm">
              {difficulty}
            </span>
          </div>

          <div className="flex justify-between text-sm text-slate-400 mb-3">
            <span>
              Question {safeCurrent} of {safeTotal}
            </span>

            <span>
              {Math.round(
                (questionNumber / totalQuestions) * 100
              )}%
            </span>
          </div>

          <div className="w-full h-2 bg-slate-800 rounded-full mb-8">
            <div
              className="h-2 bg-indigo-500 rounded-full transition-all"
              style={{
                width: `${
                  (questionNumber / totalQuestions) * 100
                }%`,
              }}
            />
          </div>

          <div className="bg-slate-800/70 rounded-xl p-6 mb-6">
            <p className="text-sm text-indigo-300 mb-3">
              QUESTION {questionNumber}
            </p>

            <h2 className="text-xl md:text-2xl font-semibold leading-relaxed">
              {question.question}
            </h2>

            <button
              onClick={speakQuestion}
              className="mt-5 flex items-center gap-2 text-indigo-300 hover:text-indigo-200"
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
            className="w-full bg-slate-800 border border-slate-700 rounded-xl p-4 outline-none focus:border-indigo-500 resize-none"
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
              <span className="flex items-center gap-2 text-indigo-300">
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
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 px-7 py-3 rounded-xl font-semibold"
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

