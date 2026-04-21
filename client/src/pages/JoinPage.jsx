import { useState } from "react";
import socket from "../socket";

export default function JoinPage({ onJoined }) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleJoin = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    setError("");

    socket.emit("player:join", { name: name.trim() }, (res) => {
      setLoading(false);
      if (res.ok) {
        onJoined(name.trim());
      } else {
        setError(res.error || "Could not join");
      }
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-700 flex items-center justify-center p-4">
      <div className="w-full max-w-md animate-bounce-in">
        {/* Logo / Title */}
        <div className="text-center mb-8">
          <div className="text-7xl mb-3">🏆</div>
          <h1 className="text-5xl font-black text-white drop-shadow-lg">
            Team Quiz
          </h1>
          <p className="text-purple-200 font-semibold mt-2 text-lg">
            Enter your name to join!
          </p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-3xl shadow-2xl p-8">
          <form onSubmit={handleJoin} className="space-y-5">
            <div>
              <label className="block text-gray-700 font-bold mb-2 text-sm uppercase tracking-wider">
                Your Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Alex"
                maxLength={20}
                className="w-full border-3 border-gray-200 rounded-2xl px-5 py-4 text-xl font-bold text-gray-800 focus:outline-none focus:border-violet-500 transition-colors"
                style={{ borderWidth: "3px" }}
                autoFocus
              />
            </div>

            {error && (
              <div className="bg-red-50 border-2 border-red-200 text-red-600 rounded-xl px-4 py-3 font-semibold text-sm">
                ⚠️ {error}
              </div>
            )}

            <button
              type="submit"
              disabled={!name.trim() || loading}
              className="w-full bg-gradient-to-r from-violet-500 to-purple-600 text-white font-black text-xl rounded-2xl py-4 shadow-lg transition-all duration-150 hover:brightness-110 hover:scale-[1.02] active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Joining..." : "Join Game →"}
            </button>
          </form>
        </div>

        <p className="text-center text-purple-200 font-semibold mt-6 text-sm">
          Wait for the host to start the game
        </p>
      </div>
    </div>
  );
}
