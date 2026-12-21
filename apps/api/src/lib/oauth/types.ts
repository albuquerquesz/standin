import type { User } from "@standin/contracts";

// How a login with a provider found the person.
export type SignInOutcome = "existing" | "linked" | "created";

export type ResolvedSignInUser = {
    user: User;
    outcome: SignInOutcome;
};
