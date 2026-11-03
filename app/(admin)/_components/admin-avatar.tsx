import Image from "next/image";

export function AdminAvatar({ url, initials, className = "" }: { url: string | null; initials: string; className?: string }) {
    return (
        <span className={`ad-avatar ${className}`}>
            {url ? <Image src={url} alt="" fill sizes="64px" unoptimized /> : initials}
        </span>
    );
}
