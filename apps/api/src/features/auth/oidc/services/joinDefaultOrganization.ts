import { OrganizationMemberService } from "@standin/core";
import { OIDC_DEFAULT_ORGANIZATION_ID_ENV_VAR } from "../consts/env";

/**
 * Puts the person in the organization of `OIDC_DEFAULT_ORGANIZATION_ID`, when
 * it is set. The provider is the source of truth for who belongs, so a person
 * who was removed comes back on the next sign in. A member keeps their role.
 * It never fails the sign in: a failure is logged.
 */
export const joinDefaultOrganization = async (userId: string) => {
    const organizationId =
        process.env[OIDC_DEFAULT_ORGANIZATION_ID_ENV_VAR]?.trim();
    if (!organizationId) return;

    try {
        await OrganizationMemberService.ensure(userId, organizationId);
    } catch (error) {
        console.error("[OIDC login] joining the organization failed:", error);
    }
};
