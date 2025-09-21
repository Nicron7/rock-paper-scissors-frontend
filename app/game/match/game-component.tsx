"use client";

import { useState, useEffect, useRef } from "react";
import Card from "../../components/Card";
import { Icon, IconifyIcon } from "@iconify-icon/react";
import FistIcon from "@iconify-icons/game-icons/fist";
import HandIcon from "@iconify-icons/game-icons/hand";
import ScissorsIcon from "@iconify-icons/game-icons/scissors";
import { motion, AnimatePresence } from "motion/react";
import CustomButton from "../../components/buttons/CustomButton";
import { getSocket } from "@/app/socket";
import LoaderCard from "@/app/components/LoaderCard";

interface GameResult {
  text: string;
  icon: string;
  styles: string;
}

interface ButtonProps {
  title: string;
  img: IconifyIcon;
  move: string;
}

export default function GameComponent() {
  const [messages, setMessages] = useState<string[]>([]);
  const [winner, setWinner] = useState<string | null | undefined>(undefined);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [clicked, setClicked] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<boolean>(false);
  const [selectedMove, setSelectedMove] = useState<string | null>(null);
  const [gameFinished, setGameFinished] = useState<boolean>(false);
  const [playerId, setPlayerId] = useState<string | undefined>(undefined);
  const [confirmedPlayers, setConfirmedPlayers] = useState<string[]>([]);
  const [countDown, setCountDown] = useState<number | null>(null);
  const [players, setPlayers] = useState<{ id: string }[]>([]);
  const [timeLimit, setTimeLimit] = useState<number>(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const socketRef = useRef(getSocket());

  useEffect(() => {
    const socket = socketRef.current;

    if (socket.connected) {
      socket.emit("joinRoom", "room1");
      setPlayerId(socket.id);
      console.log("Me uní a la sala room1");
      socket.emit("confirmPlayer", "room1");
    } else {
      socket.connect();
      socket.once("connect", () => {
        socket.emit("joinRoom", "room1");
        setPlayerId(socket.id);
        console.log("Me uní a la sala room1 tras conectar");
        socket.emit("confirmPlayer", "room1");
      });
    }

    const gameInit = (data: any) => {
      let countdown = data.countdown || 3;
      setCountDown(countdown);

      const startTime = Date.now();

      const interval = setInterval(() => {
        const elapsed = Math.floor((Date.now() - startTime) / 1000);
        const remaining = Math.max(countdown - elapsed, 0);
        setCountDown(remaining);

        if (remaining <= 0) {
          clearInterval(interval);
          socket.emit("readyForRound", { roomId: "room1" });
        }
      }, 20);
    };

    socket.on("playerJoined", (data) => {
      setMessages((prevMessages) => [
        ...prevMessages,
        `Jugador conectado ${data.playerId}`,
      ]);
    });

    socket.on("playersUpdate", (data) => {
      setPlayers(data.players.map((id: string) => ({ id })));
    });

    socket.on("playAgainStatus", (data) => {
      setConfirmedPlayers(data.confirmed);
    });

    socket.on("playAgainConfirmed", () => {
      setGameFinished(false);
    });

    socket.on("gameStart", gameInit);

    socket.on("rematch", gameInit);

    socket.on("roundStart", (data) => {
      setGameFinished(false);
      setWinner(undefined);
      setConfirmedPlayers([]);
      setMessages([]);
      setMessages((prevMessages) => [
        ...prevMessages,
        `Nueva ronda, ${data.timeLimit}s para jugar!`,
      ]);

      const { timeLimit, startAt } = data;
      setTimeLimit(timeLimit);

      const endAt = startAt + timeLimit * 1000;

      if (timerRef.current) clearInterval(timerRef.current);

      timerRef.current = setInterval(() => {
        const now = Date.now();
        const remaining = Math.max(Math.floor((endAt - now) / 1000), 0);
        setTimeLeft(remaining);

        if (remaining <= 0) {
          clearInterval(timerRef.current!);
          timerRef.current = null;
        }
      }, 100);
    });

    socket.on("autoMove", (data) => {
      setMessages((prevMessages) => [
        ...prevMessages,
        `No elegiste a tiempo, se te asignó ${data.move}`,
      ]);
    });

    socket.on("roundEnd", (data) => {
      setTimeLeft(null);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setMessages((prevMessages) => [
        ...prevMessages,
        `Ronda terminada:`,
        ...data.players.map((p: any) => `${p.id} jugó ${p.move}`),
      ]);

      setWinner(data.winner);
      setGameFinished(true);
    });

    socket.on("waitingForPlayers", () => {
      setGameFinished(true);
    });

    return () => {
      socket.off("playerJoined");
      socket.off("playersUpdate");
      socket.off("playAgainStatus");
      socket.off("playAgainConfirmed");
      socket.off("roundStart");
      socket.off("autoMove");
      socket.off("roundEnd");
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

  const hadleConfirmMove = () => {
    if (selectedMove === null) return;
    setConfirmed(true);
    socketRef.current.emit("playerMove", {
      roomId: "room1",
      move: selectedMove,
    });
  };

  const handlePlayAgain = () => {
    setConfirmed(false);
    setClicked(null);
    setSelectedMove(null);
    socketRef.current.emit("playAgain", { roomId: "room1" });
  };

  const Buttons: ButtonProps[] = [
    {
      title: "Piedra",
      img: FistIcon,
      move: "piedra",
    },
    {
      title: "Papel",
      img: HandIcon,
      move: "papel",
    },
    {
      title: "Tijera",
      img: ScissorsIcon,
      move: "tijera",
    },
  ];

  const gameResult: GameResult[] = [
    winner === playerId
      ? {
          text: "¡Has ganado!",
          icon: "game-icons:laurel-crown",
          styles: "text-slate-800",
        }
      : winner === null
      ? {
          text: "Empate",
          icon: "game-icons:crossed-swords",
          styles: "text-slate-800",
        }
      : {
          text: "Has perdido",
          icon: "game-icons:dead-head",
          styles: "text-slate-800",
        },
  ].filter(Boolean);

  if (countDown !== null && countDown > 0) {
    return <LoaderCard countDown={countDown} />;
  }

  return (
    <AnimatePresence mode="popLayout">
      {gameFinished ? (
        <motion.div
          key="game-finished"
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.5 }}
          className="flex flex-col h-full items-center p-10 bg-slate-300 m-auto w-100 rounded-xl border-2 border-slate-600"
        >
          <p className="text-2xl mt-2 text-slate-700"></p>
          {gameResult.map((r, idx) => (
            <div
              className={
                "flex flex-col items-center gap-2 mb-4 p-4 " + r.styles
              }
              key={idx}
            >
              <Icon
                icon={r.icon}
                width={100}
              />
              <p className="text-4xl font-bold">{r.text}</p>
            </div>
          ))}
          <p className="text-lg mb-2 font-medium text-slate-800">{`Players: ${confirmedPlayers.length}/${players.length}`}</p>
          <div className="mb-5">
            <div className="flex gap-2 mb-4 px-4 py-3 items-center bg-slate-400 rounded-xl border-2 border-slate-800">
              {players.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center"
                >
                  <Icon
                    icon="game-icons:character"
                    width={25}
                    className={`transition-all ${
                      confirmedPlayers.includes(p.id)
                        ? "text-indigo-800 drop-shadow-[0_0_8px_var(--color-indigo-700)]"
                        : "text-slate-950"
                    }`}
                  />
                </div>
              ))}
            </div>
          </div>
          <CustomButton
            text="Volver a jugar"
            icon="game-icons:rapidshare-arrow"
            onClick={handlePlayAgain}
          />
        </motion.div>
      ) : (
        <motion.div
          key="game"
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.5 }}
          className="flex flex-col items-center p-10 bg-slate-300 w-130 m-auto rounded-xl border-2 border-slate-600"
        >
          <h1 className="text-4xl text-slate-900 font-bold">
            Piedra, Papel o Tijera
          </h1>
          <p className="text-slate-600 text-lg">Juega en tiempo real!</p>
          {timeLeft !== null && timeLeft >= 0 && (
            <div className="w-full flex flex-col items-center">
              <p className="text-2xl mt-2">Tiempo restante: {timeLeft}s</p>
              <div className="w-full h-2 rounded-full mt-2 bg-slate-500 relative overflow-hidden">
                <motion.div
                  initial={{ scaleX: 1 }}
                  animate={{ scaleX: 0 }}
                  transition={{ duration: timeLeft, ease: "linear" }}
                  className="absolute top-0 left-0 h-2 bg-slate-900 rounded-full"
                  style={{ width: "100%", transformOrigin: "left" }}
                ></motion.div>
              </div>
            </div>
          )}
          <div className="flex gap-5 w-full items-center justify-center my-10">
            {Buttons.map((b) => (
              <Card
                key={b.title}
                title={b.title}
                img={b.img}
                isClicked={clicked === b.move}
                onClick={() => handlePlayerMove(b.move)}
              />
            ))}
          </div>
          <CustomButton
            text="Confirmar"
            onClick={hadleConfirmMove}
            clicked={clicked}
            confirmed={confirmed}
            icon="game-icons:confirmed"
          />
          <div className="mt-10 ">
            <h3 className="text-base text-slate-900 mb-2">Chat</h3>
            <div className="py-4 px-8 max-h-30 bg-slate-400 overflow-auto min-w-80 rounded-lg">
              {messages.map((m, i) => (
                <p
                  className="text-sm text-slate-800"
                  key={i}
                >
                  {m}
                </p>
              ))}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
