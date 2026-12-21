import { OAuthExchangeFailedError } from "@standin/contracts";
import { OIDC_REQUEST_TIMEOUT_MS } from "../consts/http";

const send = async (url: string, init: RequestInit): Promise<Response> => {
    try {
        return await fetch(url, {
            ...init,
            redirect: "error",
            signal: AbortSignal.timeout(OIDC_REQUEST_TIMEOUT_MS),
        });
    } catch (cause) {
        console.error("[OIDC login] request failed:", url, cause);
        throw new OAuthExchangeFailedError();
    }
};

/**
 * One call to the provider as JSON. A network error, a timeout, a status
 * outside the 2xx range, a redirect or a body that is not JSON is an
 * `OAuthExchangeFailedError`. The detail goes to the log only, never to the
 * person, and the credentials are never part of it.
 */
export const requestOidc = async (
    url: string,
    init: RequestInit = {}
): Promise<unknown> => {
    const response = await send(url, init);
    if (!response.ok) {
        console.error("[OIDC login] provider answered", response.status, url);
        throw new OAuthExchangeFailedError();
    }

    try {
        return await response.json();
    } catch (cause) {
        console.error("[OIDC login] the answer is not JSON:", url, cause);
        throw new OAuthExchangeFailedError();
    }
};
