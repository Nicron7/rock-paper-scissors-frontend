import { Icon } from "@iconify-icon/react";

interface CustomButtonProps {
  text: string;
  icon?: string;
  onClick?: () => void;
  clicked?: string | null;
  confirmed?: boolean;
}

export default function CustomButton({
  text,
  icon,
  onClick,
  clicked,
  confirmed,
}: CustomButtonProps) {
  return (
    <button
      className={`py-4 px-8 cursor-pointer bg-slate-400 text-slate-900 rounded-xl font-bold flex items-center gap-2 border-2 border-slate-900 
        duration-300 ${
          clicked === null || confirmed
            ? "pointer-events-none opacity-50 shadow-[0px_0px_0px_0px_black]"
            : "shadow-[0px_4px_0px_0px_var(--color-slate-900)] transform -translate-y-1 hover:bg-slate-300"
        }`}
      disabled={clicked === null || confirmed}
      onClick={onClick}
    >
      {icon && (
        <Icon
          icon={icon}
          width={25}
        />
      )}
      {text}
    </button>
  );
}
