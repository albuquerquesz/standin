import { z } from "zod/v4";

// Only the id token matters: the access token is never used or stored.
export const TokenResponseSchema = z.object({
    id_token: z.string().min(1),
});
