/* ============================================================
   decor.js  -  falling flowers, corner cats, tappable cat
   Add before </body>:  <script src="decor.js"></script>
   ============================================================ */

(function () {
  // Turn on the bright theme
  document.body.classList.add("bright");

  const prefersReducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ----- 1. Falling flowers and petals -----
  const flowers = ["🌸", "🌼", "🌷", "🌺", "🌻", "💮", "🌈"];
  const box = document.createElement("div");
  box.id = "petals";
  box.setAttribute("aria-hidden", "true");
  document.body.prepend(box);

  if (!prefersReducedMotion) {
    for (let i = 0; i < 18; i++) {
      const p = document.createElement("span");
      p.className = "petal";
      p.textContent = flowers[Math.floor(Math.random() * flowers.length)];
      p.style.left = Math.random() * 100 + "%";
      p.style.fontSize = Math.random() * 14 + 16 + "px";
      p.style.animationDuration = Math.random() * 10 + 12 + "s";
      p.style.animationDelay = "-" + Math.random() * 20 + "s"; // start mid-fall
      box.appendChild(p);
    }
  }

  // ----- 2. Cats peeking from the bottom corners -----
  ["left", "right"].forEach(function (side, i) {
    const cat = document.createElement("div");
    cat.className = "cat-corner " + side;
    cat.setAttribute("aria-hidden", "true");
    cat.textContent = i === 0 ? "🐱" : "😸";
    document.body.appendChild(cat);
  });

  // ----- 3. Tap the cat to make it wiggle -----
  // Needs an element like:  <span class="cat-hero">🐈</span>
  const whispers = [
    "meow! hello, Angel 💛",
    "sending you a soft purr 🐾",
    "you deserve every rainbow today 🌈",
    "little flowers just for you 🌸",
    "so glad you stopped by 💌",
    "purr... everything is saved safely ✨"
  ];
  let whisperIndex = 0;
  const whisperEl = document.getElementById("cat-whisper");

  function triggerWiggle(cat) {
    cat.classList.remove("wiggle");
    void cat.offsetWidth;            // restart the animation
    cat.classList.add("wiggle");

    if (whisperEl) {
      whisperEl.textContent = whispers[whisperIndex % whispers.length];
      whisperIndex += 1;
    }
  }

  document.querySelectorAll(".cat-hero").forEach(function (cat) {
    cat.addEventListener("click", function () {
      triggerWiggle(cat);
    });
    cat.addEventListener("keydown", function (event) {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        triggerWiggle(cat);
      }
    });
  });
})();
