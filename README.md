<div align="center">

# Ajaia Docs

**Edit rich text together, follow each other's cursors, and restore an earlier draft without leaving the document.**

[Watch the demo](docs/collaboration.mp4) · [Download MP4](https://github.com/8thlyr/ajaia-docs/raw/refs/heads/main/docs/collaboration.mp4) · [Quickstart](#quickstart) · [Architecture](ARCHITECTURE.md)

<a href="docs/collaboration.mp4"><img src="docs/collaboration.gif" alt="Alice and Bob editing a meteor watch invitation in separate browsers, each with the other person's cursor in view" width="960"></a>

</div>

Ajaia Docs is an independent portfolio project. The recording shows two separate browser sessions connected to the same local document. Alice types on the left, Bob types on the right, and both see the changes as they happen.

## Quickstart

Use Node.js 22.12 or newer and npm. Wrangler runs the Worker, D1 database and Durable Objects locally. You don't need a Cloudflare account.

```sh
npm ci
cp .dev.vars.example .dev.vars
npm run db:local
npm run dev
```

Open [127.0.0.1:3410](http://127.0.0.1:3410), sign in as **Alice** and open **Welcome to Ajaia Docs**. In a private window, sign in as **Bob** and open the same document under **Shared with me**. Ordinary tabs share a session.

Type in either window. Then use **Switch user** in Bob's window to sign in as **Carol**. She can watch Alice edit and read the version history, but she can't change the document.

## How edits reach the other window

Tiptap applies each keystroke locally. Yjs merges concurrent edits, and a Cloudflare Durable Object per document relays updates over WebSockets. The other browser doesn't wait for autosave. **Saved** means the room has written the document to D1.

The Worker checks the signed session and document role before it opens a socket. The room rejects edits from viewers. When the owner changes someone's access, the room closes that person's connection so the Worker checks the new role on reconnect. Cursor names come from browsers, not from the permission check.

See [Architecture and access rules](ARCHITECTURE.md) for why the room saves both editor JSON and Yjs state, and how a restore reaches open editors.

## Scope

You can import `.txt`, `.md` and `.docx` files up to 2 MB and download a document as Markdown. Imports omit images and tables. The editor keeps up to 50 earlier versions per document.

Use disposable data. Anyone can sign in as any of the three demo users. There's no registration or persistent offline queue. Wait for **Saved** before closing the tab.

## Tests

```sh
npm run lint
npm run build                 # TypeScript checks and production build
npm test                      # Worker, live room and file conversion tests
npx playwright install chromium
npm run test:e2e              # keep npm run dev running in another terminal
```

The browser tests cover shared editing, live permission changes, restores, Word import and switching accounts across tabs. They create documents in the local database.
