interface DividerProps {
  text?: string;
  className?: string;
}

export function Divider({ text = "or continue with", className }: DividerProps) {
  return (
    <div className={`relative text-center text-sm ${className}`}>
      <span className="bg-background text-muted-foreground px-2">
        {text }
      </span>
      <div className="absolute inset-0 top-1/2 -z-10 border-t" />
    </div>
  );
}
