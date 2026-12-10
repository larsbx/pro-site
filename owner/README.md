# Owner authoring service (separate from the public Astro site)

This is a private authoring studio for the open workspace. It serves a reviewed
Astro build behind an owner session, rather than making the public static site
mutable. The public deployment remains independent and read-only.

## Features

- One owner account and one registered passkey; no visitor accounts, automatic
  enrollment, password login, or public write API. First enrollment is
  authorized by a separately generated bootstrap secret. Registration is then
  disabled. The actual WebAuthn ceremony is verified by pinned SimpleWebAuthn.
- Exact origin/RP ID, required user verification, single-use expiring
  challenges, rotated opaque sessions, 30-minute expiry, Secure/HttpOnly/
  SameSite=Strict cookies on HTTPS, and same-origin JSON writes. Localhost HTTP
  is a development exception only. Sessions are not valid after process restart.
- Select rendered elements inside the private site copy. Plain leaf text can be
  replaced as a visibly marked private overlay; other visible elements can
  receive annotations. This is deliberately **not** arbitrary HTML, script,
  CSS, mathematical proof or program editing. Nested cross-origin documents,
  canvas internals and generated theorem semantics are not editable here.
  Source and public build remain untouched.
- Each saved revision records the page path, exact HTML digest, DOM element
  path, baseline text, mode, timestamp and revision number. Updates against a
  changed build or concurrent revision are refused; old overlays remain in
  history and are not applied to changed HTML. The owner state file is stored
  outside the site tree. There is no automatic publication.
- The optional terminal handoff opens the configured separate authenticated
  HTTPS workspace in a new tab. The URL is returned only to authenticated
  owners. No shell, PTY, execution proxy, SSH credential or terminal access
  token is implemented or stored here. It is not a terminal emulator.

## Run locally

Build the normal Astro site first from the repository root using
`npm ci && npm run build`. Then install the owner service dependencies in
`owner/` using `npm ci`.

Configure the service using these environment variables through a private
configuration mechanism (never commit secrets):

| Variable | Purpose |
| --- | --- |
| OWNER_ORIGIN | Exact owner origin, e.g. https://owner.example or http://localhost:8080 for local development |
| OWNER_SITE_DIR | Absolute path to reviewed static dist directory |
| OWNER_DATA_DIR | Absolute path to a dedicated private data directory outside the site directory |
| OWNER_ENROLLMENT_SECRET | High-entropy secret generated offline; needed only for initial enrollment; remove after registration |
| OWNER_TERMINAL_URL | Optional separately managed HTTPS terminal workspace URL, without query, credentials or token |
| PORT | Local bind port (default 8080) |

Run `npm start` in this directory. Open the configured origin at `/owner/`.
For HTTPS use a separately managed TLS reverse proxy forwarding only to the
loopback listener. Do not expose the raw HTTP listener. Use a dedicated
owner origin, not the public website domain. Use this service only with
trusted, locally reviewed site builds, because the editor loads the site
in a same-origin frame; arbitrary third-party web pages are not supported.

The service is single-process and assumes one writer to its private state
file. Restrict filesystem access to its service account; back up the state
directory privately. Do not run multiple replicas with the same state file.
Owner passkey loss requires an offline recovery procedure; no online reset
endpoint exists. Production hosting, TLS, private backups, actual owner
enrollment and independent security review are separate acceptance gates.

## Separately managed Ghostty workspace

The handoff contract does not provision a workspace. Provide the URL of an
existing owner-authenticated isolated development environment whose terminal
uses the Ghostty/libghostty implementation. That provider must enforce its
own independent authentication and isolation; the owner studio session
does not authenticate the user to the provider. Never put access tokens in
the URL. The user must independently provision and verify that environment
before a live Ghostty cursor is available there.

Upstream: https://github.com/ghostty-org/ghostty
WebAuthn implementation: https://simplewebauthn.dev/docs/packages/server/

## Verification

```sh
npm ci
npm test
# Optional: Python Playwright + installed Chromium; virtual authenticator
python3 test/browser_check.py
```

The HTTP tests use a controlled WebAuthn verifier to test application boundaries.
The browser test uses a virtual authenticator and the actual server cryptographic
verification. Neither implies hardware enrollment, public deployment, or
acceptance of a live separately hosted terminal.
