import type { ResolvedSignInUser } from "./types";

/**
 * Whether the photo of the provider is imported. A new person always gets it.
 * A person who just linked gets it only when they have none. A person who was
 * already linked keeps theirs.
 */
export const needsProfilePicture = ({
    user,
    outcome,
}: ResolvedSignInUser): boolean =>
    outcome === "created" ||
    (outcome === "linked" && user.profilePictureUrl === null);
