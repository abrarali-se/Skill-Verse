"use client";

import { Download, Eraser, Highlighter, Pencil, Trash2, Undo2, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";

import { cn } from "@/lib/utils";

type Tool = "pen" | "marker" | "eraser";
interface Stroke {
  tool: Tool;
  color: string;
  size: number;
  points: { x: number; y: number }[];
}

// Pen colours come from the design tokens, read from the page at runtime.
const COLOR_TOKENS = ["--call-text", "--primary-solid", "--info", "--accent-2", "--danger", "--warning"];
const SIZES = [2, 4, 8];

/**
 * A shared whiteboard. Drawing works now; sharing the strokes with the other person
 * comes with the call backend.
 */
export function CallWhiteboard({ onClose }: { onClose: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const strokes = useRef<Stroke[]>([]);
  const drawing = useRef<Stroke | null>(null);
  // The board only opens in the browser, after a click, so the page's styles are there to read.
  const [palette] = useState<string[]>(() => {
    if (typeof document === "undefined") return [];
    const styles = getComputedStyle(document.documentElement);
    // Two tokens can resolve to the same colour, so each colour shows once.
    return [...new Set(COLOR_TOKENS.map((token) => styles.getPropertyValue(token).trim()).filter(Boolean))];
  });
  const [tool, setTool] = useState<Tool>("pen");
  const [color, setColor] = useState(() => palette[0] ?? "");
  const [size, setSize] = useState(SIZES[1]);
  const [count, setCount] = useState(0);

  const paint = useCallback((context: CanvasRenderingContext2D, stroke: Stroke) => {
    if (stroke.points.length === 0) return;
    context.save();
    context.globalCompositeOperation = stroke.tool === "eraser" ? "destination-out" : "source-over";
    context.globalAlpha = stroke.tool === "marker" ? 0.35 : 1;
    context.strokeStyle = stroke.color;
    context.lineWidth = stroke.tool === "marker" ? stroke.size * 4 : stroke.tool === "eraser" ? stroke.size * 5 : stroke.size;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.beginPath();
    stroke.points.forEach((point, index) => (index ? context.lineTo(point.x, point.y) : context.moveTo(point.x, point.y)));
    if (stroke.points.length === 1) context.lineTo(stroke.points[0].x + 0.1, stroke.points[0].y);
    context.stroke();
    context.restore();
  }, []);

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    context.clearRect(0, 0, canvas.width, canvas.height);
    strokes.current.forEach((stroke) => paint(context, stroke));
  }, [paint]);

  // Sharp lines on high-density screens, and a redraw when the board changes size.
  useEffect(() => {
    const canvas = canvasRef.current;
    const box = boxRef.current;
    if (!canvas || !box) return;
    const resize = () => {
      const ratio = window.devicePixelRatio || 1;
      canvas.width = box.clientWidth * ratio;
      canvas.height = box.clientHeight * ratio;
      canvas.getContext("2d")?.setTransform(ratio, 0, 0, ratio, 0, 0);
      redraw();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(box);
    return () => observer.disconnect();
  }, [redraw]);

  const point = (event: PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };

  function down(event: PointerEvent<HTMLCanvasElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    drawing.current = { tool, color, size, points: [point(event)] };
  }

  function move(event: PointerEvent<HTMLCanvasElement>) {
    const stroke = drawing.current;
    const context = canvasRef.current?.getContext("2d");
    if (!stroke || !context) return;
    stroke.points.push(point(event));
    redraw();
    paint(context, stroke);
  }

  function up() {
    if (!drawing.current) return;
    strokes.current.push(drawing.current);
    drawing.current = null;
    setCount(strokes.current.length);
  }

  function undo() {
    strokes.current.pop();
    setCount(strokes.current.length);
    redraw();
  }

  function clear() {
    strokes.current = [];
    setCount(0);
    redraw();
  }

  function download() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // Saved on the call's background colour, so dark lines stay visible.
    const copy = document.createElement("canvas");
    copy.width = canvas.width;
    copy.height = canvas.height;
    const context = copy.getContext("2d");
    if (!context) return;
    context.fillStyle = getComputedStyle(canvas).getPropertyValue("--call-surface").trim() || "black";
    context.fillRect(0, 0, copy.width, copy.height);
    context.drawImage(canvas, 0, 0);
    Object.assign(document.createElement("a"), { href: copy.toDataURL("image/png"), download: "skill-verse-whiteboard.png" }).click();
  }

  const toolButton = (id: Tool, Icon: typeof Pencil, label: string) => (
    <button aria-label={label} aria-pressed={tool === id} className={cn("grid size-9 place-items-center rounded-lg transition-colors duration-150", tool === id ? "bg-(--primary-solid) text-(--on-primary)" : "hover:bg-(--call-surface-2)")} onClick={() => setTool(id)} title={label} type="button">
      <Icon size={17} />
    </button>
  );

  return (
    <div className="relative size-full overflow-hidden rounded-2xl bg-(--call-surface) bg-[radial-gradient(var(--call-line)_1px,transparent_1px)] bg-size-[24px_24px]" ref={boxRef}>
      <canvas aria-label="Whiteboard. Draw with your mouse, pen or finger." className={cn("absolute inset-0 size-full touch-none", tool === "eraser" ? "cursor-cell" : "cursor-crosshair")} onPointerCancel={up} onPointerDown={down} onPointerMove={move} onPointerUp={up} ref={canvasRef} />

      <div className="absolute top-3 left-1/2 flex max-w-[calc(100%-1.5rem)] -translate-x-1/2 flex-wrap items-center gap-1 rounded-xl border border-(--call-line) bg-(--call-bg) p-1.5 shadow-(--shadow-lg)">
        {toolButton("pen", Pencil, "Pen")}
        {toolButton("marker", Highlighter, "Highlighter")}
        {toolButton("eraser", Eraser, "Eraser")}
        <span className="mx-1 h-6 w-px bg-(--call-line)" />
        {palette.map((value) => (
          <button aria-label="Pen colour" aria-pressed={color === value} className={cn("size-6 rounded-full ring-2 ring-offset-2 ring-offset-(--call-bg) transition", color === value ? "ring-(--call-text)" : "ring-transparent")} key={value} onClick={() => { setColor(value); if (tool === "eraser") setTool("pen"); }} style={{ background: value }} type="button" />
        ))}
        <span className="mx-1 h-6 w-px bg-(--call-line)" />
        {SIZES.map((value) => (
          <button aria-label={`Line size ${value}`} aria-pressed={size === value} className={cn("grid size-8 place-items-center rounded-lg", size === value ? "bg-(--call-surface-2)" : "hover:bg-(--call-surface-2)")} key={value} onClick={() => setSize(value)} type="button">
            <span className="rounded-full bg-(--call-text)" style={{ width: value + 2, height: value + 2 }} />
          </button>
        ))}
        <span className="mx-1 h-6 w-px bg-(--call-line)" />
        <button aria-label="Undo" className="grid size-9 place-items-center rounded-lg hover:bg-(--call-surface-2) disabled:opacity-40" disabled={!count} onClick={undo} title="Undo" type="button"><Undo2 size={17} /></button>
        <button aria-label="Clear the board" className="grid size-9 place-items-center rounded-lg hover:bg-(--call-surface-2) disabled:opacity-40" disabled={!count} onClick={clear} title="Clear" type="button"><Trash2 size={17} /></button>
        <button aria-label="Save as image" className="grid size-9 place-items-center rounded-lg hover:bg-(--call-surface-2) disabled:opacity-40" disabled={!count} onClick={download} title="Save as image" type="button"><Download size={17} /></button>
        <button aria-label="Close the whiteboard" className="grid size-9 place-items-center rounded-lg hover:bg-(--call-surface-2)" onClick={onClose} title="Close (W)" type="button"><X size={17} /></button>
      </div>
      {count === 0 && <p className="pointer-events-none absolute inset-x-0 bottom-6 text-center text-sm text-(--call-muted)">Draw anywhere. What you draw is for this call.</p>}
    </div>
  );
}
