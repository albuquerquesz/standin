# Sign in with OpenID Connect guide

An instance can let people sign in with an account they already have at an
OpenID Connect provider: a community site, Keycloak, Authentik, Google and so
on. It is optional and off by default. The provider belongs to the instance,
so every organization sees the same button, "Entrar com <label>".

This page is for the people who run the instance. It says what to register at
the provider, which variables turn the login on, and what the login does and
does not do. It follows the same rules as the [GitHub login](github-login.md).

## What the login does

- Proves who the person is with the authorization code flow, PKCE (S256), a
  `state` and a `nonce`. The `id_token` is checked against the keys the
  provider publishes (its JWKS): signature, issuer, audience (this client),
  expiry and nonce. A token that fails any check is refused and nothing is
  created.
- Reads `sub`, `email`, `email_verified`, `name` and `picture` from the
  `id_token`, and keeps only `sub` (and the e-mail, as an informative login).
  No token of the provider is stored. The client secret stays in `.env`.
- Signs the person in with the same session as the other logins: the same
  token in the same `token` cookie.
- With `OIDC_DEFAULT_ORGANIZATION_ID`, puts every person who signs in in that
  organization as a member. See [One organization for everyone](#one-organization-for-everyone).

### Who ends up signed in

| Situation                                     | Result                                                                                                                                           |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| The provider account (`sub`) was used before  | Signs in as the same person. Nothing in the profile changes.                                                                                     |
| An active person has the verified e-mail      | The account is linked to them and they sign in. Their name, avatar and photo stay. The photo of the provider is imported only if they have none. |
| Nobody has the e-mail                         | A new person is created with the name and e-mail of the provider, no password, a random avatar and the `picture`. Sign up has to be open.        |
| `email_verified` is not `true`, or no `email` | Refused with `oidc_email_unverified`. Nothing is created or linked.                                                                              |
| The e-mail belongs to a deleted person        | A deleted person is never reactivated. A new person is created instead.                                                                          |

The login never links by an e-mail that the provider did not verify, because
that would let anyone take over an account by registering its e-mail there.

### What it does not do

- It does not sign the person out of the provider, and signing out of the
  provider does not sign them out here.
- The name, e-mail and photo are read once, at the first sign in. Later
  changes at the provider are not copied.
- Leaving the provider does not remove the person from the instance.
- An instance has one OpenID Connect provider.

## Register the client at the provider

Create a **confidential** client (it has a secret) with:

- Redirect URI: `<API_URL>/auth/oidc/callback`. In development that is
  `http://localhost:3001/auth/oidc/callback`. Behind the compose proxy it is
  `https://<your domain>/api/auth/oidc/callback`.
- Grant type: `authorization_code`, with PKCE S256.
- Client authentication: `client_secret_basic`.
- Scopes: `openid email profile`.
- The `id_token` has to carry `email`, `email_verified`, `name` and `picture`.
  Some providers put them only in the userinfo answer by default: turn on
  the option that adds them to the `id_token`.

The provider has to publish its discovery document at
`<issuer>/.well-known/openid-configuration`, and the `issuer` in it has to be
the same as `OIDC_ISSUER` (a trailing slash is ignored).

## Variables

| Variable                       | Meaning                                                                                       |
| ------------------------------ | --------------------------------------------------------------------------------------------- |
| `OIDC_ISSUER`                  | The issuer URL of the provider                                                                |
| `OIDC_CLIENT_ID`               | The client id                                                                                 |
| `OIDC_CLIENT_SECRET`           | The client secret                                                                             |
| `OIDC_CALLBACK_URL`            | The redirect URI registered at the provider                                                   |
| `OIDC_LABEL`                   | The name on the button. Empty shows "OpenID"                                                  |
| `OIDC_DEFAULT_ORGANIZATION_ID` | Optional. The organization every person joins, see below                                      |
| `PASSWORD_LOGIN_ENABLED`       | Optional. `false` turns off sign up and sign in with e-mail and password. Empty keeps them on |

The login is on only when the first four are filled. While it is off,
`/auth/oidc` and `/auth/oidc/callback` answer 404 and `GET /auth/providers`
says `"oidc": null`, so nothing changes for an instance that does not use it.
They are read at call time: change them in `.env` and restart the API.

## One organization for everyone

For an instance that serves one community, set `OIDC_DEFAULT_ORGANIZATION_ID`
to the id of its organization. On every sign in:

- A person who is not a member joins as a member.
- A member keeps their role. An owner stays the owner.
- A person who was removed comes back as a member: the provider is the source
  of truth for who belongs.
- A missing or deleted organization adds nobody. A failure here is logged and
  never stops the sign in.

## OpenID Connect as the only way in

Set `PASSWORD_LOGIN_ENABLED=false` and leave the GitHub variables empty. Then
`POST /auth/signup` and `POST /auth/signin` answer 404 and the login page shows
only the button of the provider.

Before you do it, make sure the admin can still sign in: sign in once with the
provider using the e-mail of the admin account (it gets linked), or keep the
password login on until you have.

## Errors the login page shows

The API never forwards the message of the provider. The callback goes back to
the web root with a fixed `?error=` code: `oauth_state_invalid` (the attempt
expired, was opened in another browser, or the nonce did not match),
`oauth_access_denied`, `oauth_exchange_failed` (the provider could not be
reached or its token was refused), `oidc_email_unverified`, `signup_closed` and
`oauth_sign_in_failed` for anything else.
