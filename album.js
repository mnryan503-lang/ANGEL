/* ============================================================
   album.js  -  published photo & video album pages for Angel.
   The Keeper's Desk (write.html) can export a fresh copy of
   this file via "Download album.js". Replace this file with it.

   Each page supports:
     - layout: "scatter" | "grid" | "trio" | "duo" | "filmstrip"
     - frame:  "polaroid" | "corners" | "tape"
     - items:  array of { id, type: "photo" | "video", src, caption }
   ============================================================ */
const PUBLISHED_ALBUM_PAGES = [
  {
    "id": 1798704000000,
    "title": "Chapter One — Waiting for Our Memories",
    "date": "2026-12-31",
    "note": "Saved like a pressed flower between cream pages — ready to be filled with favorite photos, short videos, and little moments worth keeping.",
    "layout": "duo",
    "frame": "corners",
    "stickerTL": "🪻",
    "stickerBR": "🌹",
    "items": [
      {
        "id": "starter-1",
        "type": "photo",
        "src": "assets/album-pressed-flowers.jpg",
        "caption": "Pressed blooms & open pages for the moments ahead"
      },
      {
        "id": "starter-2",
        "type": "photo",
        "src": "assets/hero-floral-wreath.jpg",
        "caption": "Every flower saved for you, Angel"
      }
    ]
  }
];
