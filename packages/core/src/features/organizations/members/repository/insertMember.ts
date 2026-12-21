import { db, organizationMembersTable } from "@standin/database";
import { ORGANIZATION_MEMBER_ROLES } from "@standin/contracts";
import { isUniqueViolation } from "../../../../lib/isUniqueViolation";

/**
 * Adds an active membership as a member. Returns false when the person already
 * has one: the unique index on active memberships refuses the second row, so
 * two sign ins at the same time cannot add the person twice.
 */
export const insertOrganizationMember = async (
    userId: string,
    organizationId: string
): Promise<boolean> => {
    try {
        await db.insert(organizationMembersTable).values({
            userId,
            organizationId,
            role: ORGANIZATION_MEMBER_ROLES.MEMBER,
        });
        return true;
    } catch (error) {
        if (isUniqueViolation(error)) return false;
        throw error;
    }
};
