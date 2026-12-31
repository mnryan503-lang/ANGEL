# ANGEL

A warm, floral keepsake site for Angel featuring a purple, velvet black, and parchment cream palette, saved letters, a wax-sealed surprise note picker, and an old-school photo & video album.

## Files

- `index.html` — Read-only home page for Angel with the botanical wreath hero, saved notes, wax-sealed surprise note modal, and old-school photo & video album book.
- `write.html` — Passcode-locked **Keeper's Desk** (owner-only studio) for writing/editing notes, building photo & video collage album pages, connecting GitHub for zero-terminal publishing, and changing the passcode.
- `publish.js` — Direct GitHub Contents API publisher so only you can push `messages.js` and `album.js` straight from the browser with no terminal required.
- `style.css` — Warm cream, plum/lavender purple, and velvet black design system, Polaroid/photo-corner/washi-tape/film-strip collage styling, lightbox, and studio UI.
- `decor.js` — Gentle falling flowers and botanical blossoms (reduced-motion aware).
- `messages.js` — Published notes array (`PUBLISHED_MESSAGES`) shown to Angel.
- `notes.js` — Note persistence (`angelNotes`), surprise note modal, local editing/deletion, owner passcode gate, and `messages.js` export/publish.
- `album.js` — Published album pages array (`PUBLISHED_ALBUM_PAGES`) supporting both photos and videos.
- `album-ui.js` — Interactive album book renderer, photo/video lightbox viewer, drag-and-drop collage builder, and `album.js` export/publish.

## Updating Without the Terminal (Owner Only)

1. Open the subtle **Keeper's desk** lock link at the bottom of `index.html` (or go straight to `write.html`).
2. Unlock with the default passcode `angel` (you can change it in **Settings & Publish**).
3. In **Settings & Publish**, create a fine-grained GitHub Personal Access Token scoped **only** to `mnryan503-lang/ANGEL` with **Contents: Read and write**, paste it in, and save. It stays strictly in your browser (`localStorage`).
4. Now whenever you write/edit notes or add photo/video collage pages, just click **Publish live to Angel** — your changes commit straight to GitHub and go live with zero terminal commands.
   - Because GitHub enforces repository permissions, **only you** (holding the token) can ever publish updates to the live site.
   - Download buttons remain available as an optional backup.
