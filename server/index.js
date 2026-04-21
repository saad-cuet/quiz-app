const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] },
});

const HOST_PIN = "host1234";
const QUESTION_TIME = 20; // seconds per question

const questions = [
  {
    id: 1,
    text: "Walmart's total revenue for FY2026 (fiscal year ended Jan 31, 2026) was closest to:",
    options: ["$650B", "$680B", "$713.2B", "$760B"],
    correct: 2,
    points: 100,
  },
  {
    id: 2,
    text: "Walmart recently announced it is organizing International Operations & Platform Integration into 6 functional teams. Which of the following is one of those teams?",
    options: [
      "Global Risk & Compliance",
      "Digital Commerce Expansion",
      "Governance, AI Acceleration & Insights",
      "Customer Experience Excellence",
    ],
    correct: 2,
    points: 100,
  },
  {
    id: 3,
    text: "Which of the following is NOT considered an 'Orange Qualifier' risk area under Walmart's assessment methodology?",
    options: [
      "Recruitment fees charged to workers",
      "Unauthorized subcontracting by a facility",
      "Excessive overtime beyond legal limits",
      "Failure to maintain a fire evacuation plan",
    ],
    correct: 2,
    points: 100,
  },
  {
    id: 4,
    text: "Which of the following is NOT an AI tool?",
    options: ["ChatGPT", "Google Gemini", "Microsoft Copliot", "Claude"],
    correct: 2,
    points: 100,
  },
  {
    id: 5,
    text: "Which of the following best describes what AI can do today at Walmart — and what it still can't do?",
    options: [
      "AI can make final compliance decisions and approve suppliers",
      "AI can understand context, judgement, and business risk on its own",
      "AI can summarise, draft, and analyse data — but people still make the decisions",
      "AI can replace meetings, emails, and follow ups completely",
    ],
    correct: 2,
    points: 100,
  },
];

// Game state
let gameState = {
  status: "lobby", // lobby | question | reveal | leaderboard | ended
  players: {}, // socketId -> { name, score, answers: [] }
  currentQuestion: 0,
  questionStartTime: null,
  answeredThisRound: new Set(),
  timer: null,
};

function getLeaderboard() {
  return Object.values(gameState.players)
    .map((p) => ({ name: p.name, score: p.score }))
    .sort((a, b) => b.score - a.score);
}

function broadcastLobby() {
  io.emit("lobby:update", {
    players: Object.values(gameState.players).map((p) => p.name),
  });
}

function sendQuestion(index) {
  if (index >= questions.length) {
    endGame();
    return;
  }

  gameState.status = "question";
  gameState.currentQuestion = index;
  gameState.answeredThisRound = new Set();
  gameState.questionStartTime = Date.now();

  const q = questions[index];
  const payload = {
    index,
    total: questions.length,
    text: q.text,
    options: q.options,
    timeLimit: QUESTION_TIME,
  };

  io.emit("game:question", payload);

  if (gameState.timer) clearTimeout(gameState.timer);
  gameState.timer = setTimeout(() => {
    revealAnswer();
  }, QUESTION_TIME * 1000);
}

function revealAnswer() {
  if (gameState.timer) clearTimeout(gameState.timer);
  gameState.status = "reveal";

  const q = questions[gameState.currentQuestion];
  io.emit("game:reveal", {
    correct: q.correct,
    leaderboard: getLeaderboard(),
  });
}

function endGame() {
  gameState.status = "ended";
  if (gameState.timer) clearTimeout(gameState.timer);
  io.emit("game:end", { leaderboard: getLeaderboard() });
}

io.on("connection", (socket) => {
  console.log("Connected:", socket.id); // Send current state to reconnecting clients

  socket.emit("game:state", {
    status: gameState.status,
    players: Object.values(gameState.players).map((p) => p.name),
    leaderboard: getLeaderboard(),
  }); // --- HOST ---

  socket.on("host:auth", ({ pin }, cb) => {
    if (pin === HOST_PIN) {
      socket.join("hosts");
      cb({ ok: true });
    } else {
      cb({ ok: false, error: "Invalid PIN" });
    }
  });

  socket.on("host:start", () => {
    if (gameState.status !== "lobby") return;
    sendQuestion(0);
  });

  socket.on("host:next", () => {
    if (gameState.status === "reveal") {
      sendQuestion(gameState.currentQuestion + 1);
    } else if (gameState.status === "question") {
      revealAnswer();
    }
  });

  socket.on("host:reset", () => {
    if (gameState.timer) clearTimeout(gameState.timer);
    gameState = {
      status: "lobby",
      players: {},
      currentQuestion: 0,
      questionStartTime: null,
      answeredThisRound: new Set(),
      timer: null,
    };
    io.emit("game:reset");
    broadcastLobby();
  }); // --- PLAYER ---

  socket.on("player:join", ({ name }, cb) => {
    const trimmed = name.trim();
    if (!trimmed) return cb({ ok: false, error: "Name cannot be empty" });

    const taken = Object.values(gameState.players).some(
      (p) => p.name.toLowerCase() === trimmed.toLowerCase(),
    );
    if (taken) return cb({ ok: false, error: "Name already taken" });

    if (gameState.status !== "lobby") {
      return cb({ ok: false, error: "Game already in progress" });
    }

    gameState.players[socket.id] = { name: trimmed, score: 0, answers: [] };
    broadcastLobby();
    cb({ ok: true });
  });

  socket.on("player:answer", ({ answerIndex }, cb) => {
    const player = gameState.players[socket.id];
    if (!player) return;
    if (gameState.status !== "question") return;
    if (gameState.answeredThisRound.has(socket.id)) return;

    gameState.answeredThisRound.add(socket.id);

    const q = questions[gameState.currentQuestion];
    const elapsed = (Date.now() - gameState.questionStartTime) / 1000;
    const isCorrect = answerIndex === q.correct;
    let earned = 0;

    if (isCorrect) {
      // Speed bonus: full points at 0s, half points at QUESTION_TIME
      const speedMultiplier = Math.max(0.5, 1 - elapsed / (QUESTION_TIME * 2));
      earned = Math.round(q.points * speedMultiplier);
      player.score += earned;
    }

    player.answers.push({
      questionId: q.id,
      answerIndex,
      correct: isCorrect,
      earned,
    });

    if (cb) cb({ ok: true, correct: isCorrect, earned }); // Broadcast answered count to hosts

    io.to("hosts").emit("host:answered", {
      count: gameState.answeredThisRound.size,
      total: Object.keys(gameState.players).length,
    }); // Auto-reveal when everyone has answered

    if (
      gameState.answeredThisRound.size >= Object.keys(gameState.players).length
    ) {
      revealAnswer();
    }
  });

  socket.on("disconnect", () => {
    if (gameState.players[socket.id]) {
      delete gameState.players[socket.id];
      broadcastLobby();
    }
    console.log("Disconnected:", socket.id);
  });
});

// Health check
app.get("/api/status", (req, res) => res.json({ ok: true }));

// In production, serve the built React app
if (process.env.NODE_ENV === "production") {
  const clientDist = path.join(__dirname, "..", "client", "dist");
  app.use(express.static(clientDist));
  app.get("*", (req, res) => {
    res.sendFile(path.join(clientDist, "index.html"));
  });
}

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
