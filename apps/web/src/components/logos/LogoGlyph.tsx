import { cn } from "@/lib/utils";
import { forwardRef } from "react";
import {
    BRAND_CREAM,
    BRAND_INDIGO,
    BRAND_INDIGO_DARK,
    GLYPH_TRANSFORM,
    LETTER_B,
    LETTER_B_QUARTER,
} from "./bip-paths";

// The BIP app icon: the "b" on an indigo dark tile.
export const LogoGlyph = forwardRef<
    SVGSVGElement,
    React.SVGProps<SVGSVGElement>
>(({ className, ...props }, ref) => (
    <svg
        ref={ref}
        role="img"
        viewBox="0 0 100 100"
        xmlns="http://www.w3.org/2000/svg"
        className={cn("size-10", className)}
        {...props}
    >
        <title>BIP</title>
        <rect width="100" height="100" rx="22" fill={BRAND_INDIGO_DARK} />
        <g transform={GLYPH_TRANSFORM}>
            <path d={LETTER_B} fill={BRAND_CREAM} fillRule="evenodd" />
            <path d={LETTER_B_QUARTER} fill={BRAND_INDIGO} />
        </g>
    </svg>
));

LogoGlyph.displayName = "LogoGlyph";
