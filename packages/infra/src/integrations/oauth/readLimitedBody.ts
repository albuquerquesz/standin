import { PROFILE_PICTURE } from "@standin/contracts";

/**
 * Reads the body of a profile photo up to the size limit. Returns null when it
 * is bigger, whatever the declared length says.
 */
export const readLimitedBody = async (
    response: Response
): Promise<Buffer | null> => {
    const declared = Number(response.headers.get("content-length"));
    if (declared > PROFILE_PICTURE.maxBytes) return null;
    if (!response.body) return null;

    const chunks: Uint8Array[] = [];
    let received = 0;
    const reader = response.body.getReader();

    for (;;) {
        const { done, value } = await reader.read();
        if (done) break;

        received += value.length;
        if (received > PROFILE_PICTURE.maxBytes) {
            await reader.cancel();
            return null;
        }
        chunks.push(value);
    }

    return Buffer.concat(chunks);
};
