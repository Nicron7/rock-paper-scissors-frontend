"use client";

import { motion } from "motion/react";
import CustomButton from "../components/buttons/CustomButtonTwo";
import type { IconifyIcon } from "@iconify/react";
import FistIcon from "@iconify-icons/game-icons/fist";
import HandIcon from "@iconify-icons/game-icons/hand";
import ScissorsIcon from "@iconify-icons/game-icons/scissors";
import Card from "../components/cards/Card";
import { Icon } from "@iconify-icon/react";

type ButtonProps = {
  title: string;
  img: IconifyIcon;
  move: string;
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

export default function Test() {
  return (
    <div className="flex flex-col h-full items-center  bg-slate-300 w-130 m-auto rounded-xl border-2 border-slate-800">
      <div className="w-full flex flex-col items-center h-80 ">
        <div className="rounded-t-xl relative bg-slate-700 h-60"></div>
        <div className="bg-slate-950 h-20"></div>
      </div>
      <div className="flex flex-col items-center p-8">
        <div className="w-full flex flex-col items-center">
          <p className="text-2xl mt-2">Tiempo restante: 10s</p>
          <div className="w-full h-2 rounded-full mt-2 bg-slate-500 relative overflow-hidden">
            <div className="absolute top-0 left-0 h-2 bg-slate-900 rounded-full"></div>
          </div>
        </div>
        <div className="flex gap-5 w-full items-center justify-center my-10">
          {Buttons.map((b) => (
            <Card
              key={b.title}
              title={b.title}
              img={b.img}
            />
          ))}
        </div>
        <CustomButton
          text="Confirmar"
          icon="game-icons:confirmed"
        />
      </div>
      <motion.div>
        <Icon
          icon="game-icons:scissors"
          width={200}
          rotate={10}
        />
      </motion.div>
    </div>
  );
}
