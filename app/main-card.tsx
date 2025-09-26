"use client";

import { motion } from "motion/react";
import CustomButton from "./components/buttons/CustomButton";
import { Icon } from "@iconify-icon/react";

export default function MainCard() {
  return (
    <div className="p-10 border-2 bg-slate-300 border-slate-900 rounded-xl w-180 flex flex-col items-center">
      <h1 className="text-4xl font-bold text-slate-900">
        Piedra, papel o tijera
      </h1>
      <p className="text-lg text-center text-slate-700">
        Juega esta versión reinventada del juego!
      </p>
      <div className="mt-10 flex items-center gap-5 w-full justify-center">
        <CustomButton
          text="Crea una sala"
          icon="mdi:home-plus-outline"
        />
        <div className="border-2 rounded-xl flex border-slate-600 group transition-all focus-within:border-indigo-500 relative">
          <input
            type="text"
            placeholder="ID de la sala"
            className=" placeholder:text-slate-500 py-4 px-6 pr-14 focus:outline-none text-slate-900"
          />
          <div className="cursor-pointer">
            <Icon
              icon="iconamoon:enter"
              width={25}
              className="absolute right-0 top-1/2 transform transition-all -translate-y-1/2 p-4 text-slate-500 group-focus-within:text-indigo-500"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
