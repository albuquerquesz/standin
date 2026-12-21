import { readLimitedBody } from "../../oauth/readLimitedBody";
import {
    OIDC_AVATAR_MAX_REDIRECTS,
    OIDC_AVATAR_TIMEOUT_MS,
} from "../consts/avatar";
import { parsePictureUrl } from "../utils/parsePictureUrl";

// Downloads the photo. A redirect is followed only to an allowed url.
const download = async (start: URL): Promise<Buffer | null> => {
    const signal = AbortSignal.timeout(OIDC_AVATAR_TIMEOUT_MS);
    let current = start;

    for (let hop = 0; hop <= OIDC_AVATAR_MAX_REDIRECTS; hop++) {
        const response = await fetch(current, { redirect: "manual", signal });

        const location = response.headers.get("location");
        if (response.status >= 300 && response.status < 400 && location) {
            const next = parsePictureUrl(location, current.toString());
            if (!next) return null;
            current = next;
            continue;
        }

        if (!response.ok) return null;
        return readLimitedBody(response);
    }

    return null;
};

/**
 * Downloads the `picture` of the id token and returns its bytes, or null. It
 * accepts only https (also after a redirect), has a short timeout and a size
 * limit. It never throws: any failure is logged and gives null, so a photo can
 * never break a sign in. The bytes are not decoded here.
 */
export const downloadAvatar = async (
    pictureUrl: string | null
): Promise<Buffer | null> => {
    try {
        const parsed = pictureUrl ? parsePictureUrl(pictureUrl) : null;
        if (!parsed) return null;

        return await download(parsed);
    } catch (error) {
        console.error("[OIDC login] avatar download failed:", error);
        return null;
    }
};
