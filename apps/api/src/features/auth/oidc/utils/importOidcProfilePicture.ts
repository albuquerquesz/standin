import { OidcProvider } from "@standin/infra";
import { UserService } from "@standin/core";
import { UserCache } from "@/features/auth/services/userCache";
import { buildProfilePictureAction } from "@/features/users/utils/buildProfilePictureAction";

/**
 * Imports the `picture` of the id token as the profile picture of a person.
 * The provider downloads the bytes (https only, size limit, timeout). They go
 * through the same `buildProfilePictureAction` as an upload.
 *
 * It never throws. Any failure is logged and the person signs in without a
 * photo. Returns whether a photo was saved.
 */
export const importOidcProfilePicture = async (
    userId: string,
    pictureUrl: string | null
): Promise<boolean> => {
    try {
        const bytes = await OidcProvider.downloadAvatar(pictureUrl);
        if (!bytes) return false;

        const action = await buildProfilePictureAction(bytes);
        await UserService.updateProfilePicture(userId, action);
        UserCache.invalidate(userId);

        return true;
    } catch (error) {
        console.error("[OIDC login] profile picture import failed:", error);
        return false;
    }
};
