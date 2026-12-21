import { OAuthExchangeFailedError } from "@standin/contracts";
import { TokenResponseSchema } from "../schemas";
import { buildClientAuthorization } from "../utils/clientAuthorization";
import { requestOidc } from "../utils/requestOidc";
import { requireConfig } from "../utils/requireConfig";
import { discover } from "./discover";

type ExchangeCodeInput = {
    code: string;
    verifier: string;
};

/** Trades the code of the callback for the id token, not yet verified. */
export const exchangeCode = async ({
    code,
    verifier,
}: ExchangeCodeInput): Promise<string> => {
    const config = requireConfig();
    const discovery = await discover();

    const body = await requestOidc(discovery.token_endpoint, {
        method: "POST",
        headers: {
            Accept: "application/json",
            "Content-Type": "application/x-www-form-urlencoded",
            Authorization: buildClientAuthorization(
                config.clientId,
                config.clientSecret
            ),
        },
        body: new URLSearchParams({
            grant_type: "authorization_code",
            code,
            redirect_uri: config.callbackUrl,
            code_verifier: verifier,
        }),
    });

    const parsed = TokenResponseSchema.safeParse(body);
    if (!parsed.success) throw new OAuthExchangeFailedError();

    return parsed.data.id_token;
};
