"use client";

import { Mic, MicOff, MonitorUp, Pencil, PhoneOff, Trash2, Video, VideoOff, type LucideIcon } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useRef, useState, type PointerEvent } from "react";

import { Avatar } from "@/components/app-ui/primitives";
import { cn } from "@/lib/utils";
import type { SwapRoom } from "./sample-data";

function Whiteboard() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const box = canvas.getBoundingClientRect();
    canvas.width = box.width;
    canvas.height = box.height;
  }, []);

  function point(event: PointerEvent<HTMLCanvasElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    return [event.clientX - box.left, event.clientY - box.top] as const;
  }

  function start(event: PointerEvent<HTMLCanvasElement>) {
    const context = event.currentTarget.getContext("2d");
    if (!context) return;

    drawing.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    context.strokeStyle = "#0f172a";
    context.lineWidth = 2.5;
    context.lineCap = "round";
    context.beginPath();
    context.moveTo(...point(event));
  }

  function move(event: PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current) return;

    const context = event.currentTarget.getContext("2d");
    context?.lineTo(...point(event));
    context?.stroke();
  }

  function clear() {
    const canvas = canvasRef.current;
    canvas?.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
  }

  return (
    <div className="relative h-full min-h-0 flex-1 animate-in overflow-hidden rounded-xl bg-white duration-200 fade-in">
      <canvas aria-label="Whiteboard. Draw with your pointer." className="size-full cursor-crosshair touch-none" onPointerDown={start} onPointerMove={move} onPointerUp={() => (drawing.current = false)} ref={canvasRef} />
      <button className="absolute top-2 right-2 inline-flex items-center gap-1.5 rounded-md bg-slate-900/80 px-2 py-1 text-xs font-semibold text-white transition-colors duration-150 hover:bg-slate-900" onClick={clear} type="button">
        <Trash2 size={13} /> Clear
      </button>
    </div>
  );
}

function ControlButton({ icon: Icon, label, active, danger, onClick }: { icon: LucideIcon; label: string; active?: boolean; danger?: boolean; onClick: () => void }) {
  return (
    <button
      aria-label={label}
      aria-pressed={active}
      className={cn(
        "grid size-11 place-items-center rounded-xl transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--primary-solid)",
        danger ? "bg-(--danger) text-white hover:opacity-90" : active ? "bg-(--primary-solid) text-(--on-primary)" : "bg-white/10 text-white hover:bg-white/20",
      )}
      onClick={onClick}
      title={label}
      type="button"
    >
      <Icon size={19} />
    </button>
  );
}

interface CallRoomProps {
  room: SwapRoom;
  topic: string;
  onEnd: (minutes: number) => void;
}

/** A preview of the call room. It uses no camera or microphone until the call service is connected. */
export function CallRoom({ room, topic, onEnd }: CallRoomProps) {
  const [seconds, setSeconds] = useState(0);
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [board, setBoard] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const clock = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

  return (
    <motion.section
      animate={{ opacity: 1 }}
      aria-label={`Call with ${room.partner.name}`}
      className="absolute inset-0 z-20 flex flex-col gap-3 bg-(--deep-2) p-3 text-white sm:p-4"
      exit={{ opacity: 0 }}
      initial={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
    >
      <header className="flex items-center justify-between gap-3">
        <span className="grid min-w-0">
          <strong className="truncate text-sm font-bold">{topic}</strong>
          <small className="text-xs text-white/60">Sample call · {room.partner.name}</small>
        </span>
        <span className="rounded-md bg-white/10 px-2 py-1 font-mono text-xs tabular-nums">{clock}</span>
      </header>

      <div className={cn("grid min-h-0 flex-1 gap-3", board ? "grid-cols-1 lg:grid-cols-[minmax(0,1fr)_10rem] lg:grid-rows-1" : "grid-cols-1 sm:grid-cols-2")}>
        {board && <Whiteboard />}
        <div className={cn("grid min-h-0 gap-3", board ? "hidden grid-rows-2 lg:grid" : "contents")}>
          <div className="grid min-h-0 place-items-center rounded-xl bg-white/5">
            <span className="grid justify-items-center gap-2">
              <Avatar initials={room.partner.initials} size="lg" url={null} />
              <small className="text-xs text-white/70">{room.partner.name.split(" ")[0]}</small>
            </span>
          </div>
          <div className="grid min-h-0 place-items-center rounded-xl bg-white/5">
            <span className="grid justify-items-center gap-2">
              {sharing ? <MonitorUp size={28} /> : cameraOff ? <VideoOff size={28} /> : <Avatar initials="You" size="lg" url={null} />}
              <small className="text-xs text-white/70">{sharing ? "Sharing your screen" : muted ? "You (muted)" : "You"}</small>
            </span>
          </div>
        </div>
      </div>

      <footer className="flex flex-wrap items-center justify-center gap-2">
        <ControlButton active={muted} icon={muted ? MicOff : Mic} label={muted ? "Unmute" : "Mute"} onClick={() => setMuted((value) => !value)} />
        <ControlButton active={cameraOff} icon={cameraOff ? VideoOff : Video} label={cameraOff ? "Turn camera on" : "Turn camera off"} onClick={() => setCameraOff((value) => !value)} />
        <ControlButton active={sharing} icon={MonitorUp} label={sharing ? "Stop sharing" : "Share screen"} onClick={() => setSharing((value) => !value)} />
        <ControlButton active={board} icon={Pencil} label={board ? "Close whiteboard" : "Open whiteboard"} onClick={() => setBoard((value) => !value)} />
        <ControlButton danger icon={PhoneOff} label="End call" onClick={() => onEnd(Math.max(1, Math.round(seconds / 60)))} />
      </footer>
    </motion.section>
  );
}
