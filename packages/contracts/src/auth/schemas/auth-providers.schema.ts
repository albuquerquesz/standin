import { z } from "zod/v4";

// Which login providers the instance has turned on.
export const AuthProvidersSchema = z.object({
    github: z.boolean(),
    // E-mail and password sign up and sign in.
    password: z.boolean(),
    // The OpenID Connect provider, with the name the button shows.
    oidc: z.object({ label: z.string() }).nullable(),
});
