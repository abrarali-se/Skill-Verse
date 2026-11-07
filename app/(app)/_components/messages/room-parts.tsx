"use client";

import { Bot } from "lucide-react";

import { Avatar } from "@/components/app-ui/primitives";
import { cn } from "@/lib/utils";
import type { SwapRoom } from "./sample-data";

export function AiAvatar({ size = "sm" }: { size?: "sm" | "md" }) {
  return (
    <span className={cn("grid shrink-0 place-items-center rounded-lg bg-(--primary-solid) text-(--on-primary)", size === "md" ? "size-9" : "size-8")}>
      <Bot size={size === "md" ? 18 : 16} />
    </span>
  );
}

export function RoomAvatar({ room, size = "sm" }: { room: SwapRoom; size?: "sm" | "md" }) {
  return <Avatar initials={room.partner.initials} size={size} url={null} />;
}

export function ProgressRing({ percent, size = 36, label }: { percent: number; size?: number; label?: string }) {
  const stroke = size > 50 ? 5 : 3;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  return (
    <span className="relative grid shrink-0 place-items-center" style={{ height: size, width: size }}>
      <svg aria-hidden="true" className="size-full -rotate-90" viewBox={`0 0 ${size} ${size}`}>
        <circle className="stroke-(--surface-3)" cx={size / 2} cy={size / 2} fill="none" r={radius} strokeWidth={stroke} />
        <circle
          className="stroke-(--primary-solid) transition-[stroke-dashoffset] duration-500 ease-smooth"
          cx={size / 2}
          cy={size / 2}
          fill="none"
          r={radius}
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - percent / 100)}
          strokeLinecap="round"
          strokeWidth={stroke}
        />
      </svg>
      <span className={cn("absolute font-bold tabular-nums", size > 50 ? "font-heading text-lg" : "text-[10px]")}>{label ?? `${percent}%`}</span>
    </span>
  );
}
