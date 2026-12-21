import { BaseError } from "../errors/base";
import {
    OAUTH_ERROR_CODES,
    PASSWORD_LOGIN_DISABLED_CODE,
} from "./consts/oauth-error-codes";

// The `state` of the callback is missing, expired or different from the one in
// the cookie.
export class OAuthStateInvalidError extends BaseError {
    constructor() {
        super(
            "The sign in request is invalid or expired.",
            OAUTH_ERROR_CODES.STATE_INVALID,
            400
        );
    }
}

// The person refused the authorization on the provider page.
export class OAuthAccessDeniedError extends BaseError {
    constructor() {
        super(
            "The authorization was denied on the provider.",
            OAUTH_ERROR_CODES.ACCESS_DENIED,
            400
        );
    }
}

// The instance has no credentials for this provider.
export class OAuthProviderDisabledError extends BaseError {
    constructor() {
        super(
            "Sign in with this provider is not enabled.",
            OAUTH_ERROR_CODES.PROVIDER_DISABLED,
            404
        );
    }
}

// The provider has no verified primary e-mail for the person.
export class OAuthEmailUnverifiedError extends BaseError {
    constructor() {
        super(
            "The provider has no verified primary e-mail for this account.",
            OAUTH_ERROR_CODES.EMAIL_UNVERIFIED,
            422
        );
    }
}

// The code exchange or a call to the provider failed.
export class OAuthExchangeFailedError extends BaseError {
    constructor() {
        super(
            "The provider could not complete the sign in.",
            OAUTH_ERROR_CODES.EXCHANGE_FAILED,
            502
        );
    }
}

// The OpenID Connect provider did not say the e-mail is verified, so the
// account can be neither linked nor created.
export class OidcEmailUnverifiedError extends BaseError {
    constructor() {
        super(
            "The provider did not confirm the e-mail of this account.",
            OAUTH_ERROR_CODES.OIDC_EMAIL_UNVERIFIED,
            422
        );
    }
}

// Sign up and sign in with an e-mail and a password are turned off on the
// instance.
export class PasswordLoginDisabledError extends BaseError {
    constructor() {
        super(
            "Sign in with an e-mail and a password is not enabled.",
            PASSWORD_LOGIN_DISABLED_CODE,
            404
        );
    }
}
