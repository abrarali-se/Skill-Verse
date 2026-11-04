interface DividerProps {
  text?: string;
}

export function Divider({ text = "or continue with" }: DividerProps) {
  return <div className="au-divider">{text}</div>;
}
