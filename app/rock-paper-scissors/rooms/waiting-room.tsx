"use client";

import CustomButton from "../../components/buttons/CustomButtonTwo";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { getSocket } from "../../socket";
import { motion } from "motion/react";
import PlayersInRoom from "../../components/PlayersInRoom";

export default function WaitingRoom() {
  const [clicked, setClicked] = useState<null | string>("");
  const [players, setPlayers] = useState<{ id: string }[]>([]);
  const [confirmedPlayers, setConfirmedPlayers] = useState<string[]>([]);
  const [playerId, setPlayerId] = useState<string | undefined>(undefined);
  const [hasJoinedRoom, setHasJoinedRoom] = useState<boolean>(false);
  const socketRef = useRef(getSocket());

  const router = useRouter();

  const joinRoom = () => {
    const socket = socketRef.current;
    if (socket.connected && !hasJoinedRoom) {
      console.log("Intentando unirse a la sala...");
      socket.emit("joinRoom", "room1");
      setHasJoinedRoom(true);
    }
  };

  useEffect(() => {
    const socket = socketRef.current;
    socket.on("disconnect", () => {
      setPlayerId(undefined);
      setPlayers([]);
    });

    const onConnect = () => {
      setPlayerId(socket.id);
      console.log(socket.id);
      setHasJoinedRoom(false);
      setTimeout(() => {
        joinRoom();
      }, 50);
    };

    socket.on("connect", onConnect);

    socket.on("playersUpdate", (data) => {
      const normalized = data.players.map((id: string) => ({ id }));
      setPlayers(normalized);
      console.log("Jugadores:", normalized);
    });

    socket.on("playersConfirmed", (data) => {
      setConfirmedPlayers(data.confirmed);
    });

    socket.on("gameStart", () => {
      router.push("/game/match");
    });

    return () => {
      socket.off("connect");
      socket.off("disconnect");
      socket.off("playAgainStatus");
      socket.off("playersUpdate");
      socket.off("gameStart");
    };
  }, []);

  const handleJoinRoom = () => {
    setClicked(null);
    socketRef.current.emit("confirmPlayer", "room1");
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.5 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.5 }}
      className="p-10 border-2 bg-slate-300 border-slate-600 rounded-xl w-100 flex flex-col items-center"
    >
      <h1 className="text-4xl text-center font-bold text-slate-900 mb-8">
        Waiting Room
      </h1>
      <div className="mb-6">
        <PlayersInRoom
          players={players}
          confirmedPlayers={confirmedPlayers}
          playerId={playerId}
          label
        />
      </div>
      <CustomButton
        text="Unirse a la sala"
        clicked={clicked}
        onClick={handleJoinRoom}
        icon="game-icons:punch"
      />
    </motion.div>
  );
}
