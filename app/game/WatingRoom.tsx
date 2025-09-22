"use client";

import { Icon } from "@iconify-icon/react";
import CustomButton from "../components/buttons/CustomButton";
import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { useRouter } from "next/navigation";
import { getSocket } from "../socket";
import PlayersInRoom from "../components/PlayersInRoom";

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
    <div className="p-10 border-2 bg-slate-300 border-slate-600 rounded-xl w-100 flex flex-col items-center">
      <h1 className="text-4xl text-center font-bold text-slate-900">
        Waiting Room
      </h1>
      <PlayersInRoom
        players={players}
        confirmedPlayers={confirmedPlayers}
        playerId={playerId}
      />
      <CustomButton
        text="Unirse a la sala"
        clicked={clicked}
        onClick={handleJoinRoom}
        icon="game-icons:punch"
      />
    </div>
  );
}
