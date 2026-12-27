import { cn } from "@/lib/utils";

export const DottedSeparator = ({ className }: { className?: string }) => (
    <div className={cn("w-full flex items-center", className)}>
        <div
            className="grow"
            style={{
                width: "100%",
                height: "2px",
                // A CSS variable (light/dark in globals.css) renders the same on server and client
                backgroundImage: "radial-gradient(circle, var(--dotted-separator) 25%, transparent 25%)",
                backgroundSize: "8px 2px",
                backgroundRepeat: "repeat-x",
                backgroundPosition: "center",
            }}
        />
    </div>
);
