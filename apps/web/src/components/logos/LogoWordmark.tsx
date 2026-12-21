import { cn } from "@/lib/utils";
import { forwardRef } from "react";
import {
    BRAND_INDIGO,
    FOLD,
    LETTER_B,
    LETTER_I,
    LETTER_P,
    WORDMARK_VIEWBOX,
} from "./bip-paths";

// The "bip" wordmark. The letters take the current text color, so they follow
// the text color of the place they are used in; the fold stays indigo.
export const LogoWordmark = forwardRef<
    SVGSVGElement,
    React.SVGProps<SVGSVGElement>
>(({ className, ...props }, ref) => (
    <svg
        ref={ref}
        role="img"
        viewBox={WORDMARK_VIEWBOX}
        xmlns="http://www.w3.org/2000/svg"
        className={cn("h-7 w-auto", className)}
        {...props}
    >
        <title>BIP</title>
        <path d={FOLD} fill={BRAND_INDIGO} />
        <g fill="currentColor" fillRule="evenodd">
            <path d={LETTER_B} />
            <path d={LETTER_I} />
            <path d={LETTER_P} />
        </g>
    </svg>
));

LogoWordmark.displayName = "LogoWordmark";
