import { Icon } from "@/components/shared/icons";

interface BackButtonProps {
    onClick: () => void;
}

export function BackButton({ onClick }: BackButtonProps) {
    return (
        <button
            type="button"
            onClick={onClick}
            className="mb-6 flex items-center gap-[5px] border-0 bg-transparent text-[12px] font-bold text-[#738179] dark:text-[#8a9e93]"
        >
            <Icon name="chevron" size={18} />
            Back
        </button>
    );
}