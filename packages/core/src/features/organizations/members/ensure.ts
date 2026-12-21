import { findOrganizationById } from "../findById";
import { publishOrganizationMembersChanged } from "./membersChangedEvents";
import { OrganizationMemberRepository } from "./repository";

/**
 * Makes sure the person is an active member of the organization, for a login
 * that puts everyone in one organization. A person who is already a member
 * keeps their role, an owner included. A person who was removed comes back as
 * a member. Returns whether a membership was added. A missing or deleted
 * organization adds nothing.
 */
export const ensureOrganizationMember = async (
    userId: string,
    organizationId: string
): Promise<boolean> => {
    const organization = await findOrganizationById(organizationId);
    if (!organization) return false;

    const added = await OrganizationMemberRepository.insertMember(
        userId,
        organizationId
    );
    if (added) await publishOrganizationMembersChanged({ organizationId });

    return added;
};
