import { useState, useEffect, useRef } from "react";
import socket from "../socket";

const ANSWER_COLORS = [
  "bg-red-500",
  "bg-blue-500",
  "bg-yellow-500",
  "bg-green-500",
];
const ANSWER_SHAPES = ["▲", "◆", "●", "■"];

export default function HostPage() {
  const [authed, setAuthed] = useState(false);
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState("");

  const [phase, setPhase] = useState("lobby"); // lobby | question | reveal | ended
  const [players, setPlayers] = useState([]);
  const [question, setQuestion] = useState(null);
  const [correctAnswer, setCorrectAnswer] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const timerRef = useRef(null);

  useEffect(() => {
    socket.on("lobby:update", ({ players: p }) => setPlayers(p));

    socket.on("game:question", (data) => {
      setQuestion(data);
      setPhase("question");
      setCorrectAnswer(null);
      setAnsweredCount(0);
      setTimeLeft(data.timeLimit);

      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = setInterval(() => {
        setTimeLeft((t) => {
          if (t <= 1) {
            clearInterval(timerRef.current);
            return 0;
          }
          return t - 1;
        });
      }, 1000);
    });

    socket.on("host:answered", ({ count }) => setAnsweredCount(count));

    socket.on("game:reveal", (data) => {
      if (timerRef.current) clearInterval(timerRef.current);
      setCorrectAnswer(data.correct);
      setLeaderboard(data.leaderboard);
      setPhase("reveal");
    });

    socket.on("game:end", (data) => {
      if (timerRef.current) clearInterval(timerRef.current);
      setLeaderboard(data.leaderboard);
      setPhase("ended");
    });

    socket.on("game:reset", () => {
      setPhase("lobby");
      setPlayers([]);
      setQuestion(null);
      setLeaderboard([]);
    });

    return () => {
      socket.off("lobby:update");
      socket.off("game:question");
      socket.off("host:answered");
      socket.off("game:reveal");
      socket.off("game:end");
      socket.off("game:reset");
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const handlePinSubmit = (e) => {
    e.preventDefault();
    socket.emit("host:auth", { pin }, (res) => {
      if (res.ok) {
        setAuthed(true);
      } else {
        setPinError(res.error || "Invalid PIN");
      }
    });
  };

  const handleStart = () => socket.emit("host:start");
  const handleNext = () => socket.emit("host:next");
  const handleReset = () => {
    if (window.confirm("Reset the game? All scores will be cleared.")) {
      socket.emit("host:reset");
    }
  }; // --- AUTH SCREEN ---
  if (!authed) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-800 to-slate-900 flex items-center justify-center p-4">
        <div className="w-full max-w-sm animate-bounce-in">
          <div className="text-center mb-6">
            <div className="text-6xl mb-2">🎯</div>
            <h1 className="text-3xl font-black text-white">Host Panel</h1>
            <p className="text-slate-400 mt-1">
              Enter your host PIN to continue
            </p>
          </div>
          <div className="bg-white rounded-3xl shadow-2xl p-6">
            <form onSubmit={handlePinSubmit} className="space-y-4">
              <input
                type="password"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="Host PIN"
                className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 text-xl font-bold text-gray-800 focus:outline-none focus:border-slate-500"
                autoFocus
              />
              {pinError && (
                <p className="text-red-500 font-semibold text-sm">
                  ⚠️ {pinError}
                </p>
              )}
              <button
                type="submit"
                disabled={!pin}
                className="w-full bg-slate-700 hover:bg-slate-600 text-white font-black text-lg rounded-xl py-3 transition-all active:scale-95 disabled:opacity-50"
              >
                Enter →
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // --- LOBBY ---
  if (phase === "lobby") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-800 to-slate-900 p-6">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-3xl font-black text-white">Host Dashboard</h1>
              <p className="text-slate-400">
                Players joining — share the app URL!
              </p>
            </div>
            <button
              onClick={handleReset}
              className="text-slate-500 hover:text-red-400 text-sm font-bold transition-colors"
            >
              Reset
            </button>
          </div>

          {/* Player count */}
          <div className="bg-white/10 rounded-2xl p-5 mb-5 text-center">
            <p className="text-6xl font-black text-white">{players.length}</p>
            <p className="text-slate-300 font-bold mt-1">Players joined</p>
          </div>

          {/* Player list */}
          {players.length > 0 && (
            <div className="bg-white/5 rounded-2xl p-4 mb-5">
              <div className="flex flex-wrap gap-2">
                {players.map((name) => (
                  <span
                    key={name}
                    className="bg-violet-600 text-white font-bold px-3 py-1 rounded-full text-sm animate-fade-in"
                  >
                    {name}
                  </span>
                ))}
              </div>
            </div>
          )}

          <button
            onClick={handleStart}
            disabled={players.length < 1}
            className="w-full bg-gradient-to-r from-green-500 to-emerald-600 text-white font-black text-2xl rounded-2xl py-5 shadow-xl hover:brightness-110 transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            🚀 Start Game
          </button>
          {players.length < 1 && (
            <p className="text-slate-500 text-center mt-2 text-sm">
              Waiting for at least 1 player to join
            </p>
          )}
        </div>
      </div>
    );
  }

  // --- QUESTION (host view) ---
  if (phase === "question") {
    const progress = timeLeft / (question?.timeLimit || 20);
    const timerColor =
      timeLeft > 10
        ? "text-green-400"
        : timeLeft > 5
          ? "text-yellow-400"
          : "text-red-400";

    return (
      <div className="min-h-screen bg-slate-900 p-6">
        <div className="max-w-3xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-4">
            <span className="text-slate-400 font-bold">
              Q {question.index + 1} of {question.total}
            </span>
            <div className={`text-5xl font-black ${timerColor}`}>
              {timeLeft}s
            </div>
            <span className="text-slate-400 font-bold">
              {answeredCount}/{players.length} answered
            </span>
          </div>

          {/* Progress bar */}
          <div className="h-2 bg-slate-700 rounded-full mb-6 overflow-hidden">
            <div
              className="h-full bg-violet-500 transition-all duration-1000 rounded-full"
              style={{ width: `${progress * 100}%` }}
            />
          </div>

          {/* Question */}
          <div className="bg-white rounded-2xl p-6 text-center mb-6 shadow-lg">
            <p className="text-gray-800 font-black text-2xl">{question.text}</p>
          </div>

          {/* Answers */}
          <div className="grid grid-cols-2 gap-3 mb-6">
            {question.options.map((opt, i) => (
              <div
                key={i}
                className={`${ANSWER_COLORS[i]} rounded-2xl p-4 text-white font-bold text-lg`}
              >
                <span className="mr-2">{ANSWER_SHAPES[i]}</span>
                {opt}
              </div>
            ))}
          </div>

          {/* Answered progress bar */}
          <div className="bg-white/5 rounded-xl p-3 mb-4">
            <div className="flex justify-between text-slate-400 text-sm font-bold mb-1">
              <span>Responses</span>
              <span>
                {answeredCount}/{players.length}
              </span>
            </div>
            <div className="h-3 bg-slate-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-violet-500 transition-all duration-300 rounded-full"
                style={{
                  width: `${players.length ? (answeredCount / players.length) * 100 : 0}%`,
                }}
              />
            </div>
          </div>

          <button
            onClick={handleNext}
            className="w-full bg-orange-500 hover:bg-orange-400 text-white font-black text-xl rounded-2xl py-4 transition-all active:scale-95"
          >
            ⏭ Skip / Reveal Answer
          </button>
        </div>
      </div>
    );
  }

  // --- REVEAL ---
  if (phase === "reveal") {
    return (
      <div className="min-h-screen bg-slate-900 p-6">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-2xl font-black text-white text-center mb-2">
            Answer Revealed!
          </h2>
          <p className="text-slate-400 text-center mb-5">
            Correct:{" "}
            <span className="text-yellow-300 font-bold">
              {question?.options?.[correctAnswer]}
            </span>
          </p>

          {/* Answer breakdown */}
          <div className="grid grid-cols-2 gap-3 mb-6">
            {question.options.map((opt, i) => (
              <div
                key={i}
                className={`${ANSWER_COLORS[i]} rounded-2xl p-4 text-white font-bold text-lg ${
                  i === correctAnswer ? "ring-4 ring-white" : "opacity-50"
                }`}
              >
                <span className="mr-2">{ANSWER_SHAPES[i]}</span>
                {opt}
                {i === correctAnswer && <span className="ml-2">✓</span>}
              </div>
            ))}
          </div>

          {/* Leaderboard */}
          <div className="bg-white/5 rounded-2xl p-4 mb-6">
            <h3 className="text-slate-300 font-black text-lg mb-3 text-center">
              🏆 Leaderboard
            </h3>
            <div className="space-y-2">
              {leaderboard.map((p, i) => (
                <div
                  key={p.name}
                  className="flex items-center gap-3 bg-white/5 rounded-xl px-4 py-2"
                >
                  <span className="text-slate-400 font-bold w-6">{i + 1}</span>
                  <span className="flex-1 text-white font-bold">{p.name}</span>
                  <span className="text-yellow-400 font-black">{p.score}</span>
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={handleNext}
            className="w-full bg-gradient-to-r from-violet-600 to-purple-600 hover:brightness-110 text-white font-black text-xl rounded-2xl py-4 transition-all active:scale-95"
          >
            {question.index + 1 < question.total
              ? "➡ Next Question"
              : "🏁 Show Final Results"}
          </button>
        </div>
      </div>
    );
  }

  // --- ENDED ---
  if (phase === "ended") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-yellow-400 via-orange-400 to-red-500 p-6">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-6 animate-bounce-in">
            <div className="text-7xl mb-2">🏆</div>
            <h1 className="text-4xl font-black text-white">Game Over!</h1>
            <p className="text-white/80 font-semibold">Final Results</p>
          </div>

          {/* Podium */}
          <div className="flex items-end justify-center gap-4 mb-6">
            {[1, 0, 2].map((pos) => {
              const p = leaderboard[pos];
              if (!p) return <div key={pos} className="w-28" />;
              const heights = ["h-28", "h-36", "h-20"];
              const medals = ["🥇", "🥈", "🥉"];
              return (
                <div key={pos} className="flex flex-col items-center">
                  <p className="text-white font-black text-sm mb-1 truncate w-24 text-center">
                    {p.name}
                  </p>
                  <p className="text-yellow-100 font-bold text-xs mb-1">
                    {p.score} pts
                  </p>
                  <div
                    className={`${heights[pos]} w-24 bg-white/30 rounded-t-xl flex items-center justify-center text-4xl`}
                  >
                    {medals[pos]}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Full list */}
          <div className="bg-white rounded-2xl shadow-xl p-4 space-y-2 mb-4">
            {leaderboard.map((p, i) => (
              <div
                key={p.name}
                className="flex items-center gap-3 bg-gray-50 rounded-xl px-4 py-2"
              >
                <span className="text-gray-500 font-bold w-6">{i + 1}</span>
                <span className="flex-1 text-gray-800 font-bold">{p.name}</span>
                <span className="text-orange-500 font-black">{p.score}</span>
              </div>
            ))}
          </div>

          <button
            onClick={handleReset}
            className="w-full bg-white/20 hover:bg-white/30 text-white font-black text-lg rounded-2xl py-3 transition-all active:scale-95"
          >
            🔄 Play Again
          </button>
        </div>
      </div>
    );
  }

  return null;
}
