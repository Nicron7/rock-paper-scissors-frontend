import { IconifyIcon } from "@iconify-icon/react";

export interface CardProps {
  title: string;
  img: IconifyIcon;
  onClick?: () => void;
  isClicked?: boolean;
  disableCards?: boolean;
}
