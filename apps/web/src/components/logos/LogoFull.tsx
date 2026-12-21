import { cn } from "@/lib/utils";
import { LogoWordmark } from "./LogoWordmark";

// The wordmark with the "Build in private" tagline, as on the brand board.
export const LogoFull = ({ className }: { className?: string }) => (
    <span className={cn("flex items-center gap-3 text-foreground", className)}>
        <LogoWordmark className="h-7" />
        <span className="hidden border-l border-border pl-3 text-[0.625rem] leading-tight font-medium tracking-[0.32em] text-muted-foreground uppercase sm:block">
            Build in
            <br />
            private
        </span>
    </span>
);
