/* ============================================================
   decor.js  -  gentle falling flowers and botanical blossoms
   Purely floral, warm, and respectful of reduced motion.
   ============================================================ */

(function () {
  const prefersReducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const flowers = [
    "🌸", "🌷", "🌹", "🌻", "🌼", "🌺", "🪻", "🪷", "💐", "💮"
  ];

  const box = document.createElement("div");
  box.id = "petals";
  box.setAttribute("aria-hidden", "true");
  document.body.prepend(box);

  if (prefersReducedMotion) return;

  const count = window.innerWidth < 600 ? 12 : 18;
  for (let i = 0; i < count; i++) {
    const p = document.createElement("span");
    p.className = "petal";
    p.textContent = flowers[Math.floor(Math.random() * flowers.length)];
    p.style.left = Math.random() * 100 + "%";
    p.style.fontSize = (Math.random() * 11 + 14).toFixed(1) + "px";
    p.style.opacity = (Math.random() * 0.25 + 0.38).toFixed(2);
    p.style.animationDuration = (Math.random() * 12 + 16).toFixed(1) + "s";
    p.style.animationDelay = "-" + (Math.random() * 24).toFixed(1) + "s";
    p.style.setProperty("--sway", (Math.random() * 34 - 17).toFixed(1) + "px");
    box.appendChild(p);
  }
})();
