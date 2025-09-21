import { Icon, IconifyIcon } from "@iconify-icon/react";
import { Galindo } from "next/font/google";
import type { CardProps } from "@/types/CardProps";

const galindo = Galindo({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-galindo",
});

export default function Card({ title, img, onClick, isClicked }: CardProps) {
  return (
    <button
      onClick={onClick}
      className={`flex flex-col items-center group p-4 gap-2 cursor-pointer border-2 transition-all rounded-xl shadow-[0_4px_0_var(--color-slate-900)]  ${
        isClicked
          ? "bg-slate-400 border-slate-600 shadow-none transform translate-y-1 pointer-events-none"
          : "hover:bg-slate-200 border-slate-900"
      }`}
    >
      <Icon
        icon={img}
        width={100}
        className={`${
          isClicked
            ? "scale-110 rotate-12 text-slate-600"
            : "group-hover:scale-110 group-hover:rotate-12 text-slate-900  duration-300"
        } transition-all`}
      />
      <h2
        className={`text-2xl ${galindo.className} ${
          isClicked ? "text-slate-600" : "text-slate-900"
        }`}
      >
        {title}
      </h2>
    </button>
  );
}
