"use client";

import { Icon } from "@iconify-icon/react";
import CustomButton from "../components/buttons/CustomButton";
import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { useRouter } from "next/navigation";
import { getSocket } from "../socket";

export default function WaitingRoom() {
  const [clicked, setClicked] = useState<null | string>("");
  const [players, setPlayers] = useState<{ id: string }[]>([]);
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

    socket.on("playersConfirmed", (data) => {
      const normalized = data.confirmed.map((id: string) => ({ id }));
      setPlayers(normalized);
      console.log("Jugadores confirmados:", normalized);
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
      <h3 className="text-lg text-slate-800 mb-2 font-medium mt-8">
        Players ({players.length}/2)
      </h3>
      <div className="flex flex-col mb-8 items-center border-2 border-slate-800 justify-center px-4 py-3 bg-slate-400 rounded-xl">
        <div className="flex gap-2 text-slate-950">
          {[0, 1].map((slotIndex) => {
            const player = players[slotIndex];
            if (!player) {
              return (
                <Icon
                  key={slotIndex}
                  icon="game-icons:character"
                  width={25}
                />
              );
            }

            const isCurrentPlayer = player.id === playerId;
            return (
              <Icon
                key={slotIndex}
                icon="game-icons:character"
                width={25}
                className={`${
                  isCurrentPlayer ? "text-slate-900" : "text-indigo-700"
                }`}
              />
            );
          })}
        </div>
      </div>
      <CustomButton
        text="Unirse a la sala"
        clicked={clicked}
        onClick={handleJoinRoom}
        icon="game-icons:punch"
      />
    </div>
  );

  // return (
  //   <div className="p-10 border-2 bg-slate-300 border-slate-600 rounded-xl w-100 flex flex-col items-center">
  //     <p className="text-xl text-center text-slate-700">Preparense</p>
  //     <h2 className="text-4xl text-center font-bold text-slate-900">
  //       La partida comenzará en
  //     </h2>
  //     <p className="text-8xl font-bold text-slate-900">{timeLeft}</p>
  //     <div className="animate-spin rounded-full h-15 w-15 border-b-3 border-slate-900 mt-5"></div>
  //   </div>
  // );
}
