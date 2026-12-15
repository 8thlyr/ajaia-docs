# How a document stays in sync

```mermaid
flowchart LR
  B[React and Tiptap] -->|HTTP and WebSocket handshake| W[Hono Worker]
  W -->|Session and role checks| D[(D1)]
  W -->|Authorized socket| R[Durable Object per document]
  R -->|Document and Yjs state| D
```

The [React client](src/pages/EditorPage.tsx) loads document metadata over HTTP, then [opens a socket](src/hooks/useCollab.ts) and waits for the first Yjs sync before mounting the editor. After creation, only the [document room](worker/room.ts) writes the title and body. There's no separate HTTP save that could overwrite a live edit.

## A keystroke and a save are different events

Tiptap edits a shared Yjs document in the browser. The room relays updates to the other clients. Yjs merges concurrent edits so clients that receive the same updates converge even if they receive them in different orders. Cursor positions travel separately and don't become part of the saved document.

The room schedules a save one second after typing stops, or every five seconds during continuous edits. It also flushes pending edits when the last person leaves. Before writing, it [validates the editor JSON](worker/content.ts), including node types, formatting, link schemes and nesting depth. A failed validation produces a save error. Other clients can see an edit before it passes this check.

On a change, the room writes two representations in one D1 batch:

- `documents` holds the title, Tiptap JSON, version number and last editor. History and export can use the JSON without replaying edits.
- `document_states` holds the encoded Yjs state and matching version number. A room that restarts can recognize edits a reconnecting tab already has. Rebuilding from JSON alone would give the same text new identities, so merging the old tab's copy could duplicate paragraphs.

The room acknowledges the save over the socket. An open tab can sync again after a disconnect, but unsaved edits don't survive closing that tab offline.

## Access rules

The [Worker](worker/session.ts) verifies a signed, HTTP-only session cookie. [Document routes](worker/routes/documents.ts) and the [WebSocket handshake](worker/routes/collab.ts) use the same [access rules](worker/access.ts). The handshake also checks the Origin host and overwrites the membership header with the account ID and role it looked up. The room uses that role, never a role supplied by the browser.

| Action | Owner | Editor | Viewer | No access | Signed out |
|---|---|---|---|---|---|
| Read a document, its shares or its history | 200 | 200 | 200 | 404 | 401 |
| Open a WebSocket | 101 | 101 | 101 | 404 | 401 |
| Send a document edit | Applied | Applied | Dropped | No socket | No socket |
| Restore a version | 200 | 200 | 403 | 404 | 401 |
| Grant or change access | 200 | 403 | 403 | 404 | 401 |
| Remove a share or delete the document | 204 | 403 | 403 | 404 | 401 |

The owner lives on the document row, outside the shares table. When a share changes, the room disconnects that user's sockets. The client fetches the new role before reopening the editor. Someone who loses access gets the same 404 as someone requesting a missing document.

The browser supplies cursor names and colors. A cursor label isn't proof of identity. The room attributes saves to the last editor's socket, so the saved name isn't a complete record of everyone who contributed.

## History and restore

[History](worker/history.ts) keeps up to 50 nonempty snapshots per document. The room keeps the previous state when a new contributor joins the edit, when the previous state is more than ten minutes past the last checkpoint, or before a restore. Tracking contributors avoids a new snapshot every time two people take turns typing.

A restore runs in the same queue as saves. The room flushes pending edits, replaces the shared title and body, then saves with a checkpoint. Connected readers and editors see the restored content without reloading.

## File conversion

[Import](src/lib/import.ts) runs in the browser. Plain text splits into paragraphs, Tiptap parses Markdown, and Mammoth converts Word files to HTML for Tiptap to parse. The browser sends editor JSON to the Worker, not the original file. The file picker allows 2 MB, but the create request, including the converted JSON, must fit within 1 MB.

The [Worker tests](test/worker/access.spec.ts) exercise permissions with local D1 and WebSockets. The [browser tests](test/e2e) cover the same flow through the UI, including a downgrade while the editor is open.
