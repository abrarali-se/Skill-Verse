interface AuthHeadingProps {
    eyebrow: string;
    title: string;
    description: string;
}

export function AuthHeading({ eyebrow, title, description }: AuthHeadingProps) {
    return (
        <div className="au-heading">
            <span>{eyebrow}</span>
            <h1>{title}</h1>
            <p>{description}</p>
        </div>
    );
}
