import { useState, useEffect, useRef } from "react";
import socket from "../socket";

const ANSWER_COLORS = [
  "bg-red-500 hover:bg-red-400",
  "bg-blue-500 hover:bg-blue-400",
  "bg-yellow-500 hover:bg-yellow-400",
  "bg-green-500 hover:bg-green-400",
];

const ANSWER_SHAPES = ["▲", "◆", "●", "■"];

export default function PlayerGame({ playerName, onReset }) {
  const [phase, setPhase] = useState("lobby"); // lobby | question | reveal | ended
  const [question, setQuestion] = useState(null);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [result, setResult] = useState(null); // { correct, earned }
  const [correctAnswer, setCorrectAnswer] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [timeLeft, setTimeLeft] = useState(0);
  const [totalScore, setTotalScore] = useState(0);
  const timerRef = useRef(null);

  useEffect(() => {
    socket.on("game:question", (data) => {
      setQuestion(data);
      setPhase("question");
      setSelectedAnswer(null);
      setResult(null);
      setCorrectAnswer(null);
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
      setQuestion(null);
      setSelectedAnswer(null);
      setResult(null);
      setTotalScore(0);
      onReset();
    });

    return () => {
      socket.off("game:question");
      socket.off("game:reveal");
      socket.off("game:end");
      socket.off("game:reset");
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [onReset]);

  const handleAnswer = (index) => {
    if (selectedAnswer !== null || phase !== "question") return;
    setSelectedAnswer(index);
    if (timerRef.current) clearInterval(timerRef.current);

    socket.emit("player:answer", { answerIndex: index }, (res) => {
      if (res) {
        setResult(res);
        setTotalScore((s) => s + (res.earned || 0));
      }
    });
  };

  const myRank = leaderboard.findIndex((p) => p.name === playerName) + 1;

  // --- LOBBY ---

  if (phase === "lobby") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-700 flex items-center justify-center p-4">
               {" "}
        <div className="text-center animate-bounce-in">
                    <div className="text-8xl mb-4"> </div>         {" "}
          <h1 className="text-4xl font-black text-white mb-2">You're in!</h1>   
               {" "}
          <p className="text-2xl font-bold text-yellow-300 mb-6">
            {playerName}
          </p>
                   {" "}
          <div className="bg-white/20 rounded-2xl px-8 py-4 backdrop-blur-sm">
                       {" "}
            <p className="text-white font-semibold text-lg">
              Waiting for the host to start...
            </p>
                       {" "}
            <div className="flex justify-center gap-1 mt-3">
                           {" "}
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="w-3 h-3 bg-white rounded-full animate-bounce"
                  style={{ animationDelay: `${i * 0.15}s` }}
                />
              ))}
                         {" "}
            </div>
                     {" "}
          </div>
                 {" "}
        </div>
             {" "}
      </div>
    );
  } // --- QUESTION ---

  if (phase === "question") {
    const progress = timeLeft / (question?.timeLimit || 20);
    const timerColor =
      timeLeft > 10
        ? "bg-green-400"
        : timeLeft > 5
          ? "bg-yellow-400"
          : "bg-red-400";

    return (
      <div className="min-h-screen bg-gray-900 flex flex-col">
                {/* Header */}       {" "}
        <div className="bg-gray-800 px-4 py-3 flex items-center justify-between">
                   {" "}
          <span className="text-gray-400 font-bold text-sm">
                        Q {question.index + 1}/{question.total}         {" "}
          </span>
                   {" "}
          <span className="text-white font-black text-lg">{playerName}</span>   
               {" "}
          <span className="text-yellow-400 font-black">{totalScore} pts</span> 
               {" "}
        </div>
                {/* Timer bar */}       {" "}
        <div className="h-2 bg-gray-700 transition-all duration-1000">
                   {" "}
          <div
            className={`h-full ${timerColor} transition-all duration-1000`}
            style={{ width: `${progress * 100}%` }}
          />
                 {" "}
        </div>
                {/* Timer number */}       {" "}
        <div className="flex justify-center pt-4">
                   {" "}
          <div
            className={`w-14 h-14 rounded-full ${timerColor} flex items-center justify-center text-2xl font-black text-white shadow-lg`}
          >
                        {timeLeft}         {" "}
          </div>
                 {" "}
        </div>
                {/* Question */}       {" "}
        <div className="flex-1 flex flex-col px-4 py-4 gap-4">
                   {" "}
          <div className="bg-white rounded-2xl p-5 shadow-lg text-center">
                       {" "}
            <p className="text-gray-800 font-bold text-xl leading-snug">
              {question.text}
            </p>
                     {" "}
          </div>
                    {/* Answers */}         {" "}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                       {" "}
            {question.options.map((opt, i) => {
              let extraClass = "";
              if (selectedAnswer !== null) {
                if (i === selectedAnswer) {
                  extraClass = result?.correct
                    ? "ring-4 ring-white brightness-110"
                    : "opacity-60";
                } else {
                  extraClass = "opacity-40";
                }
              }
              return (
                <button
                  key={i}
                  onClick={() => handleAnswer(i)}
                  disabled={selectedAnswer !== null}
                  className={`answer-btn ${ANSWER_COLORS[i]} ${extraClass}`}
                >
                                   {" "}
                  <span className="mr-2 text-xl">{ANSWER_SHAPES[i]}</span>     
                              {opt}               {" "}
                </button>
              );
            })}
                     {" "}
          </div>
                    {/* Waiting feedback */}         {" "}
          {selectedAnswer !== null && (
            <div className="text-center text-white font-bold animate-fade-in">
                           {" "}
              {result?.correct ? (
                <p className="text-green-400 text-2xl">
                  ✓ Correct! +{result.earned} pts
                </p>
              ) : (
                <p className="text-red-400 text-2xl">✗ Wrong answer</p>
              )}
                           {" "}
              <p className="text-gray-400 text-sm mt-1">
                Waiting for others...
              </p>
                         {" "}
            </div>
          )}
                   {" "}
          {selectedAnswer === null && timeLeft === 0 && (
            <div className="text-center text-gray-400 font-bold animate-fade-in">
                            Time's up!            {" "}
            </div>
          )}
                 {" "}
        </div>
             {" "}
      </div>
    );
  } // --- REVEAL ---

  if (phase === "reveal") {
    return (
      <div className="min-h-screen bg-gray-900 flex flex-col items-center p-4 pt-8">
               {" "}
        <h2 className="text-white font-black text-2xl mb-1">
          Answer Revealed!
        </h2>
               {" "}
        <p className="text-gray-400 mb-6 font-semibold">
                    Correct answer:          {" "}
          <span className="text-yellow-300">
            {question?.options?.[correctAnswer]}
          </span>
                 {" "}
        </p>
                {/* Personal result */}       {" "}
        <div
          className={`w-full max-w-sm rounded-2xl p-5 text-center mb-6 shadow-lg animate-bounce-in ${
            result?.correct
              ? "bg-green-500"
              : selectedAnswer === null
                ? "bg-gray-700"
                : "bg-red-500"
          }`}
        >
                   {" "}
          {result?.correct ? (
            <>
                            <div className="text-5xl mb-1"> </div>             {" "}
              <p className="text-white font-black text-2xl">
                +{result.earned} points
              </p>
                           {" "}
              <p className="text-white/80 font-semibold">
                Total: {totalScore} pts
              </p>
                         {" "}
            </>
          ) : selectedAnswer === null ? (
            <>
                            <div className="text-5xl mb-1"> </div>             {" "}
              <p className="text-white font-black text-xl">Time ran out!</p>   
                     {" "}
            </>
          ) : (
            <>
                            <div className="text-5xl mb-1"> </div>             {" "}
              <p className="text-white font-black text-xl">Wrong answer</p>     
                     {" "}
              <p className="text-white/80 font-semibold">
                Total: {totalScore} pts
              </p>
                         {" "}
            </>
          )}
                 {" "}
        </div>
                {/* Mini leaderboard */}       {" "}
        <div className="w-full max-w-sm">
                   {" "}
          <h3 className="text-gray-400 font-bold text-sm uppercase tracking-wider mb-2 text-center">
                        Current Standings          {" "}
          </h3>
                   {" "}
          <div className="space-y-2">
                       {" "}
            {leaderboard.slice(0, 5).map((p, i) => (
              <div
                key={p.name}
                className={`flex items-center justify-between rounded-xl px-4 py-2 ${
                  p.name === playerName ? "bg-violet-600" : "bg-gray-800"
                }`}
              >
                               {" "}
                <span className="text-gray-400 font-bold w-6">{i + 1}.</span>   
                           {" "}
                <span
                  className={`flex-1 font-bold ${p.name === playerName ? "text-white" : "text-gray-300"}`}
                >
                                    {p.name}               {" "}
                </span>
                               {" "}
                <span className="text-yellow-400 font-black">{p.score}</span>   
                         {" "}
              </div>
            ))}
                     {" "}
          </div>
                   {" "}
          {myRank > 5 && (
            <div className="flex items-center justify-between rounded-xl px-4 py-2 bg-violet-600 mt-1">
                           {" "}
              <span className="text-gray-300 font-bold w-6">{myRank}.</span>   
                       {" "}
              <span className="flex-1 font-bold text-white">
                {playerName} (you)
              </span>
                           {" "}
              <span className="text-yellow-400 font-black">{totalScore}</span> 
                       {" "}
            </div>
          )}
                 {" "}
        </div>
               {" "}
        <p className="text-gray-500 font-semibold mt-6 text-sm">
          Waiting for next question...
        </p>
             {" "}
      </div>
    );
  } // --- ENDED ---

  if (phase === "ended") {
    const podium = leaderboard.slice(0, 3);
    return (
      <div className="min-h-screen bg-gradient-to-br from-yellow-400 via-orange-400 to-red-500 flex flex-col items-center justify-center p-4">
               {" "}
        <div className="text-center animate-bounce-in w-full max-w-md">
                    <div className="text-7xl mb-2"> </div>         {" "}
          <h1 className="text-4xl font-black text-white mb-1">Game Over!</h1>   
               {" "}
          <p className="text-white/80 font-semibold mb-6">Final Results</p>     
              {/* Podium */}         {" "}
          <div className="flex items-end justify-center gap-3 mb-6">
                       {" "}
            {[1, 0, 2].map((pos) => {
              const p = podium[pos];
              if (!p) return <div key={pos} className="w-24" />;
              const heights = ["h-24", "h-32", "h-16"];
              const medals = [" ", " ", " "];
              return (
                <div key={pos} className="flex flex-col items-center">
                                   {" "}
                  <p className="text-white font-black text-sm mb-1 truncate w-20 text-center">
                                        {p.name}                 {" "}
                  </p>
                                   {" "}
                  <p className="text-yellow-100 font-bold text-xs mb-1">
                    {p.score} pts
                  </p>
                                   {" "}
                  <div
                    className={`${heights[pos]} w-20 bg-white/30 rounded-t-xl flex items-center justify-center text-3xl`}
                  >
                                        {medals[pos]}                 {" "}
                  </div>
                                 {" "}
                </div>
              );
            })}
                     {" "}
          </div>
                    {/* Full leaderboard */}         {" "}
          <div className="bg-white rounded-2xl shadow-xl p-4 space-y-2 max-h-60 overflow-y-auto">
                       {" "}
            {leaderboard.map((p, i) => (
              <div
                key={p.name}
                className={`flex items-center gap-3 rounded-xl px-3 py-2 ${
                  p.name === playerName ? "bg-violet-100" : "bg-gray-50"
                }`}
              >
                               {" "}
                <span className="text-gray-500 font-bold w-6 text-sm">
                  {i + 1}
                </span>
                               {" "}
                <span
                  className={`flex-1 font-bold ${p.name === playerName ? "text-violet-700" : "text-gray-800"}`}
                >
                                    {p.name} {p.name === playerName && "(you)"} 
                               {" "}
                </span>
                               {" "}
                <span className="text-orange-500 font-black">{p.score}</span>   
                         {" "}
              </div>
            ))}
                     {" "}
          </div>
                   {" "}
          <div className="mt-4 bg-white/20 rounded-2xl px-6 py-3">
                       {" "}
            <p className="text-white font-bold">
                            Your rank: #{myRank} with {totalScore} points      
                   {" "}
            </p>
                     {" "}
          </div>
                 {" "}
        </div>
             {" "}
      </div>
    );
  }

  return null;
}
