# ANGEL

A bright little love-notes site filled with rainbows, falling flowers, and peeking cats.

## Files

- `index.html` — Home page for Angel with the rainbow hero, tappable cat, surprise note picker, and saved love notes grid.
- `write.html` — Writer page for composing new notes, reviewing saved notes, managing local drafts, and downloading `messages.js`.
- `style.css` — Base layout, typography, cards, buttons, responsive styles, and dialog styling.
- `brighten.css` — Pastel morning-sky-to-blush theme, pure CSS rainbow, floating flowers, corner cats, and note card colors.
- `decor.js` — Falling flowers/petals, bottom corner cats, and tappable wiggling hero cat greetings.
- `notes.js` — Saves notes in `localStorage` (`angelNotes`), merges them with `PUBLISHED_MESSAGES`, renders notes safely, supports local draft deletion, and exports `messages.js`.
- `messages.js` — Published notes array (`PUBLISHED_MESSAGES`) shown to everyone who opens the site.

## How to Use

1. Open `index.html` in a browser to view the site.
2. Click **Write a note** (`write.html`) to compose and save notes. Notes are stored in your browser's `localStorage` and never overwrite each other.
3. Click **Download messages.js** on `write.html` and replace the repository's `messages.js` with the downloaded file to publish your notes for Angel.
