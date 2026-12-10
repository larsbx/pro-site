# Contextual blog

The lowercase `blog` buttons attach writing to the stable section or research-record ID, independently of pedagogical help and formal evidence. The same ID shares writing across workspace and project pages, glossary entries and guided lab benches.

## Hosted owner workflow

Open a section's blog. The authenticated owner sees **Publish** alongside local draft saving, and **Edit published entry** for existing writing. A successful publish makes the writing visible to all authorized site readers; editing requires the current revision, so concurrent changes cannot silently overwrite each other. Posts, comments and notes retain their stable section identity. Comments may reply to a published post in the same section. All writing is displayed as plain text.

The hosted server receives identity from the Sites authentication gateway and compares the authenticated email against the single configured owner email (the `BLOG_OWNER_EMAIL` runtime secret). The gateway-provided user ID is also required. The email binding is configured from the existing Site owner access-policy record, not from the client. A missing configuration denies writes. The server checks same-origin JSON, validates section IDs and reply relationships, and atomically checks revisions for every publish. Reader access continues to follow the existing Site audience. The separate passkey authoring and terminal service is not included.

Hosted entries persist in the `BLOG_DB` D1 binding, not in browser storage or Git. The source-reviewed `data/journal.json` remains the offline seed; hosted edits override it by stable entry ID. The hosted JSON download contains current published entries. No fake posts are added.

## Offline and deployment

Local drafts remain device-local, unencrypted and exportable. A successful publication of a draft removes its local duplicate; failed writes leave the draft intact. Do not use local storage for confidential writing. Offline and static builds still display source entries and local drafting; they cannot publish.

Run `npm run build` for ordinary offline/static Astro output. For Sites deployment run `node scripts/build_blog_worker.mjs` after verifying that static output. It preserves the Astro output under `dist/client` and creates the Worker under `dist/server`. The hosting manifest must omit `static`, bind `d1: "BLOG_DB"`, and include the existing Site ID. Apply `drizzle/0000_blog_entries.sql` via the standard hosted migrations. Configure `BLOG_OWNER_EMAIL` privately in runtime environment settings; never commit its value. Keep downstream static hosting independent of this hosted write feature.

Verification: `npm test` includes the real SQLite-backed publish/edit/storage checks with controlled gateway identities, reader denial, reply validation and concurrent edits. The existing browser acceptance covers local drafts and stable IDs. Hosted sign-in and actual owner publication should be verified separately.
