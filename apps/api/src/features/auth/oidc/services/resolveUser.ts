import { OAUTH_PROVIDERS, OidcEmailUnverifiedError } from "@standin/contracts";
import type { User } from "@standin/contracts";
import { GlobalSettingsService, UserService } from "@standin/core";
import type { OidcClaims } from "@standin/infra";
import { buildOidcUserName } from "../utils/buildOidcUserName";

// How the person was found, which decides whether the photo is imported.
export type ResolvedOidcUser = {
    user: User;
    outcome: "existing" | "linked" | "created";
};

/**
 * Finds the person who is signing in, in this order:
 * 1. The provider account (`sub`) is already linked: that person signs in.
 * 2. The provider says the e-mail is verified and it belongs to an active
 *    person: the account is linked to them.
 * 3. Otherwise a new person is created with the name and e-mail of the
 *    provider, unless sign up is closed on the instance.
 * Without a verified e-mail, 2 and 3 are refused. A deleted person is never
 * reactivated (the core does not return them).
 */
export const resolveUser = async (
    claims: OidcClaims
): Promise<ResolvedOidcUser> => {
    const identity = {
        provider: OAUTH_PROVIDERS.OIDC,
        providerUserId: claims.sub,
        // The e-mail is what a person recognizes; it is informative only.
        providerLogin: claims.email ?? claims.sub,
    };

    const existing = await UserService.findByIdentity(identity);
    if (existing) return { user: existing, outcome: "existing" };

    const email = claims.emailVerified ? claims.email : null;
    if (!email) throw new OidcEmailUnverifiedError();

    const linked = await UserService.linkIdentity({ identity, email });
    if (linked) return { user: linked, outcome: "linked" };

    // Linking an account that exists is not a sign up; creating one is.
    await GlobalSettingsService.assertSignupOpen();

    const { user, created } = await UserService.createFromIdentity({
        identity,
        email,
        name: buildOidcUserName(claims.name, email),
    });

    return { user, outcome: created ? "created" : "existing" };
};
