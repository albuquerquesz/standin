import { z } from "zod/v4";

// The claims read from a verified id token. The signature, the issuer, the
// audience and the expiry are checked before this.
export const IdTokenClaimsSchema = z.object({
    sub: z.string().min(1),
    nonce: z.string().min(1),
    email: z.string().optional(),
    email_verified: z.boolean().optional(),
    name: z.string().optional(),
    picture: z.string().optional(),
});
