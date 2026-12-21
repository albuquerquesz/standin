import { OAuthExchangeFailedError } from "@standin/contracts";
import { OIDC_DISCOVERY_PATH } from "../consts/http";
import { DiscoverySchema } from "../schemas";
import type { Discovery } from "../schemas";
import { normalizeIssuer } from "../utils/normalizeIssuer";
import { requestOidc } from "../utils/requestOidc";
import { requireConfig } from "../utils/requireConfig";

// Read once per issuer and kept for the life of the process. A failed read is
// not kept, so the next login tries again.
const cache = new Map<string, Promise<Discovery>>();

const load = async (issuer: string): Promise<Discovery> => {
    const body = await requestOidc(`${issuer}${OIDC_DISCOVERY_PATH}`);

    const parsed = DiscoverySchema.safeParse(body);
    if (!parsed.success) throw new OAuthExchangeFailedError();
    // The document must be about the issuer that was asked for.
    if (normalizeIssuer(parsed.data.issuer) !== issuer) {
        console.error("[OIDC login] the discovery names another issuer");
        throw new OAuthExchangeFailedError();
    }

    return parsed.data;
};

/** The endpoints of the configured provider. */
export const discover = async (): Promise<Discovery> => {
    const { issuer } = requireConfig();

    const cached = cache.get(issuer);
    if (cached) return cached;

    const loading = load(issuer);
    cache.set(issuer, loading);
    loading.catch(() => cache.delete(issuer));

    return loading;
};

/** Forgets every discovery document. For tests. */
export const clearDiscoveryCache = () => cache.clear();
