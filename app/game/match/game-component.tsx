"use client";

import { useState, useEffect, useRef } from "react";
import Card from "../../components/Card";
import { Icon, IconifyIcon } from "@iconify-icon/react";
import FistIcon from "@iconify-icons/game-icons/fist";
import HandIcon from "@iconify-icons/game-icons/hand";
import ScissorsIcon from "@iconify-icons/game-icons/scissors";
import { motion, AnimatePresence, Easing } from "motion/react";
import CustomButton from "../../components/buttons/CustomButton";
import { getSocket } from "@/app/socket";
import LoaderCard from "@/app/components/LoaderCard";
import PlayersInRoom from "@/app/components/PlayersInRoom";
import NumbersAnimation from "@/app/components/NumbersAnimation";

interface GameResult {
  text: string;
  icon: string;
  styles: string;
  points: {
    number: number;
    symbol: string;
  };
}

interface ButtonProps {
  title: string;
  img: IconifyIcon;
  move: string;
}

interface PlayedMovements {
  id: string;
  move: string;
}
interface PlayerHealth {
  [playerId: string]: number;
}

export default function GameComponent() {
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

    const gameInit = (data: { countdown: number }) => {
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
          socket.emit("readyForRound", { roomId: "room1" });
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
      setGameOver(true);
      setGameWinner(data.winner);
    });

    socket.on("gameStart", gameInit);

    socket.on("rematch", gameInit);

    socket.on("roundStart", (data) => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setPlayedMovements([]);
      setWinner(undefined);
      setConfirmedPlayers([]);

      const { timeLimit, startAt } = data;

      const endAt = startAt + timeLimit * 1000;

      timerRef.current = setInterval(() => {
        const now = Date.now();
        const remaining = Math.max(Math.floor((endAt - now) / 1000), 0);
        setTimeLeft(remaining);

        if (remaining <= 0) {
          clearInterval(timerRef.current!);
          timerRef.current = null;
        }
      }, 1000);
    });

    socket.on("roundEnd", (data) => {
      setTimeLeft(null);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setPreviousHealth({ ...playerHealth });
      setPlayedMovements(data.players);
      setWinner(data.winner);
      setHealthDamage(data.healthDamage || 0);
      setShowBattleAnimation(true);
      setBattleStage("moves");
      setTimeout(() => setBattleStage("impact"), 2500);
      setTimeout(() => setBattleStage("damage"), 4500);
      setTimeout(() => {
        setBattleStage("complete");
        setShowBattleAnimation(false);
        if (!gameOver) {
          setTimeout(() => {
            setConfirmed(false);
            setDisableCards(false);
            setSelectedMove(null);
            setClicked(null);
            socket.emit("readyForRound", { roomId: "room1" });
          }, 100);
        } else {
          return;
        }
      }, 6800);
    });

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

  const hadleConfirmMove = () => {
    if (selectedMove === null) return;
    setConfirmed(true);
    setDisableCards(true);
    socketRef.current.emit("playerMove", {
      roomId: "room1",
      move: selectedMove,
    });
  };

  const handlePlayAgain = () => {
    setDisableCards(false);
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

  const renderBattleAnimation = () => {
    if (!showBattleAnimation || playedMovements.length !== 2) return null;

    const playerMove = playedMovements.find((p) => p.id === playerId);
    const opponentMove = playedMovements.find((p) => p.id !== playerId);

    if (!playerMove || !opponentMove) return null;
    const getPlayerAnimation = () => {
      switch (battleStage) {
        case "moves":
          return {
            y: [40, 0, 0, 0],
            opacity: [0, 1, 1, 1],
            x: [2, 0, 2, 0],
            rotate: 0,
          };
        case "impact":
          return {
            x: [0, -8, -12, -15, -16, 180, -5, 0, -1, 0, -1, 0],
            y: [0, -40, -50, -55, -55, -50, 0],
            rotate:
              playerMove.move === "piedra"
                ? [0, 45, 48, 50, 0]
                : playerMove.move === "tijera"
                ? [0, -35, -40, -42, 0]
                : [0, 35, 40, 42, 0],
            scale: 1,
            opacity: 1,
          };
        case "damage":
          return {
            x: -30,
            rotate: 20,
            opacity: 0,
            scale: 0.9,
          };
        default:
          return { scale: 1, opacity: 1, x: 0, y: 0, rotate: 0 };
      }
    };

    const getOpponentAnimation = () => {
      switch (battleStage) {
        case "moves":
          return {
            y: [40, 0, 0, 0],
            opacity: [0, 1, 1, 1],
            x: [-2, 0, -2, 0],
            rotate: 0,
          };
        case "impact":
          return {
            x: [0, 8, 12, 15, 16, -180, 5, 0, 1, 0, 1, 0],
            y: [0, -40, -50, -55, -55, -50, 0],
            rotate:
              opponentMove.move === "piedra"
                ? [0, -45, -48, -50, 0]
                : opponentMove.move === "tijera"
                ? [0, 40, 45, 48, 0]
                : [0, -35, -40, -42, 0],
            scale: 1,
            opacity: 1,
          };
        case "damage":
          return {
            x: 30,
            rotate: -20,
            opacity: 0,
            scale: 0.9,
          };
        default:
          return { scale: 1, opacity: 1, x: 0, y: 0, rotate: 0 };
      }
    };

    const getTransition = () => {
      switch (battleStage) {
        case "moves":
          return { duration: 2.5, ease: "backInOut" as Easing };
        case "impact":
          return { duration: 2, ease: "backInOut" as Easing };
        case "damage":
          return { duration: 0.3, ease: "backInOut" as Easing, delay: 2 };
        default:
          return { duration: 0.5 };
      }
    };

    const getMoveIcon = (move: string) => {
      switch (move) {
        case "piedra":
          return FistIcon;
        case "papel":
          return HandIcon;
        case "tijera":
          return ScissorsIcon;
        default:
          return FistIcon;
      }
    };

    const getTextAnimation = () => {
      switch (battleStage) {
        case "moves":
          return { opacity: [0, 1], y: [20, 0] };
        case "impact":
          return { opacity: 1, y: 0 };
        case "damage":
          return { opacity: [1, 0], y: [0, 20] };
        default:
          return { opacity: 1 };
      }
    };

    const getTextTransition = () => {
      switch (battleStage) {
        case "moves":
          return { duration: 0.5, delay: 1, ease: "backInOut" as Easing };
        case "impact":
          return { duration: 0.5, ease: "backInOut" as Easing };
        case "damage":
          return { duration: 0.5, delay: 2, ease: "backInOut" as Easing };
        default:
          return { duration: 0.5 };
      }
    };

    return (
      <div className="w-full">
        <motion.div
          layoutId="battle-container"
          className="flex justify-center w-full items-center gap-25 absolute top-40 left-1/2 transform -translate-x-1/2"
        >
          <div className="text-center w-full">
            <motion.div
              layoutId="player-icon"
              initial={{ scale: 1, opacity: 1, x: 0, rotate: 0 }}
              animate={getPlayerAnimation()}
              transition={getTransition()}
            >
              <Icon
                icon={getMoveIcon(playerMove.move)}
                width={80}
                className={`text-indigo-400 ${
                  playerMove.id !== winner && battleStage === "damage"
                    ? "animate-[blink-1_.5s_ease-in-out_.4s]"
                    : ""
                }`}
              />
            </motion.div>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={getTextAnimation()}
              transition={getTextTransition()}
              className="text-lg font-semibold text-slate-300 mt-2"
            >
              Tú: {playerMove.move}
            </motion.p>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={getTextAnimation()}
            transition={getTextTransition()}
          >
            <Icon
              icon="game-icons:crossed-swords"
              width={70}
              className="text-slate-200"
            />
          </motion.div>

          <div className="text-center w-full">
            <motion.div
              initial={{ scale: 1, opacity: 1, x: 0, rotate: 0 }}
              layoutId="opponent-icon"
              animate={getOpponentAnimation()}
              transition={getTransition()}
            >
              <Icon
                icon={getMoveIcon(opponentMove.move)}
                width={80}
                className={`text-rose-400 transform scale-x-[-1] ${
                  opponentMove.id !== winner && battleStage === "damage"
                    ? "animate-[blink-1_.5s_ease-in-out_.4s]"
                    : ""
                }`}
              />
            </motion.div>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={getTextAnimation()}
              transition={getTextTransition()}
              className="text-lg font-semibold text-slate-300 mt-2"
            >
              Rival: {opponentMove.move}
            </motion.p>
          </div>
        </motion.div>
      </div>
    );
  };

  const getHealthColor = (health: number) => {
    if (health > 60) return "bg-emerald-500";
    if (health > 30) return "bg-yellow-600";
    if (health > 10) return "bg-orange-500";
    return "bg-rose-500";
  };

  const gameResult: GameResult[] = [
    gameWinner === playerId
      ? {
          text: "¡Has ganado!",
          icon: "game-icons:laurel-crown",
          styles: "text-emerald-700",
          points: {
            number: 20,
            symbol: "+",
          },
        }
      : gameWinner === null
      ? {
          text: "Empate",
          icon: "game-icons:crossed-swords",
          styles: "text-slate-500",
          points: {
            number: 5,
            symbol: "+",
          },
        }
      : {
          text: "Has perdido",
          icon: "game-icons:dead-head",
          styles: "text-rose-800",
          points: {
            number: 20,
            symbol: "-",
          },
        },
  ].filter(Boolean);

  if (!gameInitialized) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="flex flex-col h-full items-center justify-center p-10 bg-slate-300 m-auto w-100 rounded-xl border-2 border-slate-600"
      >
        <h3 className="text-2xl text-slate-900 mb-4">Preparando partida...</h3>
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-slate-900"></div>
      </motion.div>
    );
  }

  if (countDown !== null && countDown > 0) {
    return <LoaderCard countDown={countDown} />;
  }

  return (
    <AnimatePresence mode="popLayout">
      {gameOver ? (
        <motion.div
          key="game-over"
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.5 }}
          className="flex flex-col h-full items-center p-10 bg-slate-300 m-auto w-100 rounded-xl border-2 border-slate-600"
        >
          <p className="text-2xl mt-2 text-slate-700"></p>
          {gameResult.map((r, idx) => (
            <div
              className={
                "flex flex-col items-center gap-2 mb-5 px-4 text-slate-800"
              }
              key={idx}
            >
              <Icon
                icon={r.icon}
                width={100}
              />
              <p className="text-4xl font-bold">{r.text}</p>
              <motion.p
                initial={{ y: 50, opacity: 0 }}
                animate={{ y: 0, opacity: 1, transition: { delay: 0.5 } }}
                className={`text-2xl font-bold ${r.styles}`}
              >
                {r.points.symbol}
                <NumbersAnimation
                  value={r.points.number}
                  delay={1}
                />{" "}
                puntos
              </motion.p>
            </div>
          ))}
          {/* <div className="flex items-center justify-between gap-2 w-full mb-10">
            {" "}
            {playedMovements
              .sort((a, b) =>
                a.id === playerId ? -1 : b.id === playerId ? 1 : 0
              )
              .map((p, i) => (
                <div
                  key={i}
                  className={`flex flex-col gap-2 items-center`}
                >
                  <motion.div
                    initial={{ translateX: 0, translateY: 0 }}
                    animate={{
                      translateX:
                        p.id === playerId
                          ? [0, -8, 66, -5, 0]
                          : [0, 8, -66, 5, 0],
                      rotate: p.id === playerId ? [0, 42, 0] : [0, -42, 0],
                      translateY: p.id === winner ? [0, -12, 0] : [0],
                    }}
                    transition={{
                      translateX: { delay: 1, ease: "backInOut", duration: 1 },
                      rotate: { delay: 1, ease: "backInOut", duration: 1 },
                      translateY: {
                        delay: 2,
                        ease: "backIn",
                        duration: 0.5,
                        repeat: 2,
                      },
                    }}
                  >
                    <motion.div>
                      <Icon
                        icon={
                          p.move === "piedra"
                            ? FistIcon
                            : p.move === "papel"
                            ? HandIcon
                            : ScissorsIcon
                        }
                        className={`text-slate-800  ${
                          p.id === winner
                            ? "animate-[changeColorWinner_.7s_ease-in-out_1.2s_forwards]"
                            : winner === null
                            ? ""
                            : "animate-[changeColorLoser_.7s_ease-in-out_1.2s_forwards]"
                        } ${p.id === playerId ? "" : "transorm scale-x-[-1]"}`}
                        width={70}
                      />
                    </motion.div>
                  </motion.div>
                  <p className="text-slate-800 text-lg">
                    {p.id === playerId ? "Has jugado " : "Tu rival jugó "}{" "}
                    <span className="font-bold">{p.move}</span>
                  </p>
                </div>
              ))}
          </div> */}
          <PlayersInRoom
            players={players}
            confirmedPlayers={confirmedPlayers}
            playerId={playerId}
          />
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
          className="flex flex-col items-center bg-slate-300 w-150 m-auto rounded-xl border-2 border-slate-900"
        >
          <div className="rounded-t-xl h-70 w-full flex flex-col">
            <div className="relative w-full">
              <div className="bg-slate-800 h-60 w-full rounded-t-xl"></div>
              <div className="bg-slate-900 h-20 w-full"></div>
              <div className="absolute top-5 flex justify-between w-full px-5">
                <div className="space-y-6 flex w-full justify-between">
                  {Object.keys(playerHealth)
                    .sort((a, b) =>
                      a === playerId ? -1 : b === playerId ? 1 : 0
                    )
                    .map((id) => {
                      const oldHealth = previousHealth[id] || 100;
                      const newHealth = playerHealth[id];
                      const isPlayer = id === playerId;

                      return (
                        <div
                          key={id}
                          className=""
                        >
                          <div
                            key={id}
                            className="space-y-2 w-60"
                          >
                            <div className="flex justify-between items-center px-1">
                              <span
                                className={` ${
                                  isPlayer ? "text-indigo-500" : "text-rose-500"
                                }`}
                              >
                                {isPlayer ? "Tu Vida" : "Vida del Rival"}
                              </span>
                              <div className="flex items-center space-x-2">
                                <span className="text-sm line-through text-slate-500">
                                  {oldHealth} HP
                                </span>
                                <span className="text-sm font-bold text-rose-400">
                                  <NumbersAnimation value={newHealth} /> HP
                                </span>
                              </div>
                            </div>
                            <div
                              className={`relative w-full h-6 mb-2 bg-slate-900 rounded-full overflow-hidden border-2 border-indigo-200 ${
                                newHealth > 20 && newHealth <= 40
                                  ? "animate-[vibrate-2_linear_0.4s_infinite]"
                                  : newHealth <= 20
                                  ? "animate-[vibrate-1_linear_0.3s_infinite]"
                                  : ""
                              }`}
                            >
                              <motion.div
                                initial={{ width: `${oldHealth}%` }}
                                animate={{ width: `${newHealth}%` }}
                                transition={{
                                  duration: 1.5,
                                  ease: "easeOut",
                                  delay: 0.7,
                                }}
                                className={`absolute h-8 ${getHealthColor(
                                  newHealth
                                )} opacity-50`}
                              />
                              <motion.div
                                initial={{ width: `${oldHealth}%` }}
                                animate={{ width: `${newHealth}%` }}
                                transition={{ duration: 1.5, ease: "easeOut" }}
                                className={`h-8 ${getHealthColor(
                                  newHealth
                                )} relative z-10`}
                              />
                            </div>
                          </div>

                          <AnimatePresence mode="popLayout">
                            {battleStage === "damage" && (
                              <motion.div
                                initial={{ opacity: 0, y: -10, scale: 0.5 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: -10, scale: 0.5 }}
                                transition={{ delay: 0.5, duration: 0.2 }}
                                className="text-center "
                              >
                                {winner !== id && (
                                  <span
                                    className={`inline-block px-3 py-1 rounded-full text-sm font-bold bg-rose-300 text-rose-800`}
                                  >
                                    -{healthDamage} HP
                                  </span>
                                )}
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      );
                    })}
                </div>
                <div className="flex items-center">
                  {showBattleAnimation && renderBattleAnimation()}
                </div>
              </div>
            </div>
          </div>
          <div className="p-8">
            <AnimatePresence mode="wait">
              {timeLeft !== null && timeLeft >= 0 && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="w-full flex flex-col items-center mt-5"
                >
                  <p className="text-2xl mt-2 text-slate-800">
                    Tiempo restante: {timeLeft}s
                  </p>
                  <div className="w-full h-2 rounded-full mt-2 bg-slate-500 relative overflow-hidden">
                    <motion.div
                      initial={{ scaleX: 1 }}
                      animate={{ scaleX: 0 }}
                      transition={{ duration: 10, ease: "linear" }}
                      className="absolute top-0 left-0 h-2 bg-slate-900 rounded-full"
                      style={{ width: "100%", transformOrigin: "left" }}
                    ></motion.div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
            <div className="flex gap-5 w-full items-center justify-center my-10">
              {Buttons.map((b) => (
                <Card
                  key={b.title}
                  title={b.title}
                  img={b.img}
                  isClicked={clicked === b.move}
                  onClick={() => handlePlayerMove(b.move)}
                  disableCards={disableCards}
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
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
