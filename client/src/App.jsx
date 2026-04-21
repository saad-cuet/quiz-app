import { useState, useEffect } from "react";
import socket from "./socket";
import JoinPage from "./pages/JoinPage";
import PlayerGame from "./pages/PlayerGame";
import HostPage from "./pages/HostPage";

export default function App() {
  const isHost = window.location.hash === "#/host";

  const [screen, setScreen] = useState(isHost ? "host" : "join");
  const [playerName, setPlayerName] = useState("");

  useEffect(() => {
    socket.connect();
    return () => socket.disconnect();
  }, []);

  if (isHost) {
    return <HostPage />;
  }

  if (screen === "join") {
    return (
      <JoinPage
        onJoined={(name) => {
          setPlayerName(name);
          setScreen("game");
        }}
      />
    );
  }

  return (
    <PlayerGame playerName={playerName} onReset={() => setScreen("join")} />
  );
}
