import { useEffect, useRef, useState } from "react";
import { getSocket } from "../socket";

interface PlayedMovements {
  id: string;
  move: string;
}
interface PlayerHealth {
  [playerId: string]: number;
}

interface GameResult {
  players: {
    id: string;
    userName: string;
    move: string;
  };
  winner: string;
  healthDamage: number;
}

export function useGameSocket(roomId: string | string[]) {
  const [winner, setWinner] = useState<string | null | undefined>(undefined);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [clicked, setClicked] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<boolean>(false);
  const [selectedMove, setSelectedMove] = useState<string | null>(null);
  const [playerId, setPlayerId] = useState<string | undefined>(undefined);
  const [confirmedPlayers, setConfirmedPlayers] = useState<string[]>([]);
  const [countDown, setCountDown] = useState<number | null>(null);
  const [players, setPlayers] = useState<{ id: string }[]>([]);
  const [disableCards, setDisableCards] = useState<boolean>(false);
  const [gameInitialized, setGameInitialized] = useState<boolean>(false);
  const [playedMovements, setPlayedMovements] = useState<PlayedMovements[]>([]);
  const [playerHealth, setPlayerHealth] = useState<PlayerHealth>({});
  const [healthDamage, setHealthDamage] = useState<number>(0);
  const [gameOver, setGameOver] = useState<boolean>(false);
  const [gameWinner, setGameWinner] = useState<string | null>(null);
  const [showBattleAnimation, setShowBattleAnimation] =
    useState<boolean>(false);
  const [battleStage, setBattleStage] = useState<
    "moves" | "impact" | "damage" | "complete"
  >("moves");
  const [previousHealth, setPreviousHealth] = useState<PlayerHealth>({});
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const socketRef = useRef(getSocket());

  const sleep = (ms: number) =>
    new Promise((resolve) => setTimeout(resolve, ms));

  useEffect(() => {
    const socket = socketRef.current;

    if (socket.connected) {
      socket.emit("joinRoom", roomId);
      setPlayerId(socket.id);
      console.log(`Me uní a la sala ${roomId}`);
      socket.emit("confirmPlayer", roomId);
    } else {
      socket.connect();
      socket.once("connect", () => {
        socket.emit("joinRoom", roomId);
        setPlayerId(socket.id);
        console.log("Me uní a la sala room1 tras conectar");
        socket.emit("confirmPlayer", roomId);
      });
    }

    const handleRoundEnd = async (data: GameResult) => {
      setTimeLeft(null);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setPreviousHealth({ ...playerHealth });
      setPlayedMovements(
        Array.isArray(data.players)
          ? data.players.map((p) => ({ id: p.id, move: p.move }))
          : [{ id: data.players.id, move: data.players.move }]
      );
      setWinner(data.winner);
      setHealthDamage(data.healthDamage || 0);
      setShowBattleAnimation(true);
      setDisableCards(true);
      setConfirmed(true);

      const animationPromise = (async () => {
        setBattleStage("moves");
        await sleep(2500);
        setBattleStage("impact");
        await sleep(2000);
        setBattleStage("damage");
        await sleep(2300);
        setBattleStage("complete");
        setShowBattleAnimation(false);
      })();
      await animationPromise;

      if (!gameOver) {
        await sleep(50);

        socketRef.current.emit("readyForRound", { roomId });
      }
    };

    const gameInit = (data: { countdown: number }) => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      const countdown = data.countdown || 3;
      setCountDown(countdown);
      setGameInitialized(true);
      setGameOver(false);
      setGameWinner(null);

      const startTime = Date.now();

      const interval = setInterval(() => {
        const elapsed = Math.floor((Date.now() - startTime) / 1000);
        const remaining = Math.max(countdown - elapsed, 0);
        setCountDown(remaining);

        if (remaining <= 0) {
          clearInterval(interval);
          console.log(
            `[${new Date().toLocaleTimeString()}] CLIENT: Emitiendo 'readyForRound'`
          );
          socket.emit("readyForRound", { roomId });
        }
      }, 20);
    };

    socket.on("playersUpdate", (data) => {
      setPlayers(data.players.map((id: string) => ({ id })));
    });

    socket.on("playAgainStatus", (data) => {
      setConfirmedPlayers(data.confirmed);
    });

    socket.on("playAgainConfirmed", () => {
      setGameOver(false);
      setGameWinner(null);
    });

    socket.on("healthUpdate", (data) => {
      setPlayerHealth(data.playerHealth);
    });

    socket.on("gameOver", (data) => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setGameOver(true);
      setGameWinner(data.winner);
    });

    socket.on("gameStart", gameInit);

    socket.on("rematch", gameInit);

    socket.on("roundStart", ({ timeLimit, endAt }) => {
      console.log(
        `[${new Date().toLocaleTimeString()}] CLIENT: Recibido 'roundStart'`
      );
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }

      const firstRemaining = Math.max(
        Math.floor((endAt - Date.now()) / 1000),
        0
      );
      console.log(timeLimit);

      setTimeLeft(firstRemaining);
      setConfirmed(false);
      setDisableCards(false);
      setSelectedMove(null);
      setClicked(null);
      setPlayedMovements([]);
      setWinner(undefined);
      setConfirmedPlayers([]);

      timerRef.current = setInterval(() => {
        const now = Date.now();
        const remaining = Math.max(Math.ceil((endAt - now) / 1000), 0);
        setTimeLeft(remaining);

        if (remaining <= 0) {
          clearInterval(timerRef.current!);
          timerRef.current = null;
        }
      }, 1000);
    });

    socket.on("roundEnd", handleRoundEnd);

    return () => {
      socket.off("playerJoined");
      socket.off("playersUpdate");
      socket.off("playAgainStatus");
      socket.off("playAgainConfirmed");
      socket.off("roundStart");
      socket.off("autoMove");
      socket.off("roundEnd");
      socket.off("gameOver");
      socket.off("healthUpdate");
      socket.off("rematch");
      socket.off("waitingForPlayers");
      socket.off("gameStart");
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);

  const handlePlayerMove = (move: string) => {
    setClicked(move);
    setSelectedMove(move);
  };

  const handleConfirmMove = () => {
    if (selectedMove === null) return;
    setConfirmed(true);
    setDisableCards(true);
    socketRef.current.emit("playerMove", {
      roomId,
      move: selectedMove,
    });
  };

  const handlePlayAgain = () => {
    setDisableCards(false);
    setConfirmed(false);
    setClicked(null);
    setSelectedMove(null);
    socketRef.current.emit("playAgain", { roomId });
  };

  return {
    handlePlayerMove,
    handleConfirmMove,
    handlePlayAgain,
    playerId,
    players,
    confirmedPlayers,
    countDown,
    gameInitialized,
    playedMovements,
    playerHealth,
    healthDamage,
    gameOver,
    gameWinner,
    showBattleAnimation,
    battleStage,
    previousHealth,
    winner,
    timeLeft,
    disableCards,
    confirmed,
    selectedMove,
    clicked,
  };
}
