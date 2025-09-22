import { Icon } from "@iconify-icon/react";
import characterIcon from "@iconify-icons/game-icons/character";

interface Player {
  id: string;
}

export default function PlayersInRoom({
  players,
  confirmedPlayers,
  playerId,
}: {
  players: Player[];
  confirmedPlayers: string[];
  playerId: string | undefined;
}) {
  return (
    <div className="flex flex-col">
      <h3 className="text-lg text-slate-800 mb-2 font-medium">
        Players ({confirmedPlayers.length}/2)
      </h3>
      <div className="flex flex-col mb-8 items-center border-2 border-slate-800 justify-center px-4 py-3 bg-slate-400 rounded-xl">
        <div className="flex gap-2 text-slate-950">
          {players.length < 2 ? (
            <div className="flex items-center gap-2">
              <Icon
                icon={characterIcon}
                width={25}
              />
              <Icon
                icon={characterIcon}
                width={25}
              />
            </div>
          ) : (
            players
              .sort((a, b) =>
                a.id === playerId ? -1 : b.id === playerId ? 1 : 0
              )
              .map((p) => (
                <div
                  key={p.id}
                  className="flex items-center"
                >
                  <Icon
                    icon={characterIcon}
                    width={25}
                    className={`transition-all ${
                      confirmedPlayers.includes(p.id)
                        ? "text-indigo-800 drop-shadow-[0_0_8px_var(--color-indigo-700)]"
                        : "text-slate-950"
                    }`}
                  />
                </div>
              ))
          )}
        </div>
      </div>
    </div>
  );
}
