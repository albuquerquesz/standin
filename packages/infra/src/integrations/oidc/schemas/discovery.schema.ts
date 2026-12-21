import { z } from "zod/v4";

// The part of the discovery document the login uses.
export const DiscoverySchema = z.object({
    issuer: z.string().min(1),
    authorization_endpoint: z.url(),
    token_endpoint: z.url(),
    jwks_uri: z.url(),
});

export type Discovery = z.infer<typeof DiscoverySchema>;
