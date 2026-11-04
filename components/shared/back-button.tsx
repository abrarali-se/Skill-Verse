import { ArrowLeft } from "lucide-react";

interface BackButtonProps {
    onClick: () => void;
    label?: string;
}

export function BackButton({ onClick, label = "Back to sign in" }: BackButtonProps) {
    return (
        <button type="button" onClick={onClick} className="au-back">
            <ArrowLeft size={15} />
            {label}
        </button>
    );
}
