/* NOVA WARS — visual level images
   Add this file AFTER src/game.js, or paste its small hook into game.js.
   It draws the supplied/cropped level artwork over the canvas as a visual
   level layer without changing the existing game logic.
*/
(() => {
  const visualLevels = [
    "assets/landgrabbers/level_01.jpg",
    "assets/landgrabbers/level_02.jpg",
    "assets/landgrabbers/level_03.jpg",
    "assets/landgrabbers/level_04.jpg",
    "assets/landgrabbers/level_05.jpg",
    "assets/landgrabbers/level_06.jpg",
    "assets/landgrabbers/level_07.jpg",
    "assets/landgrabbers/level_08.jpg",
    "assets/landgrabbers/level_09.jpg"
  ];

  const visualImages = visualLevels.map(src => {
    const img = new Image();
    img.src = src;
    return img;
  });

  window.NOVA_VISUALS = {
    enabled: true,
    level: 0,
    images: visualImages,
    setLevel(n) {
      this.level = Math.max(0, Math.min(visualImages.length - 1, n | 0));
      if (typeof window.draw === "function") window.draw();
    },
    next() {
      this.setLevel(this.level + 1 >= visualImages.length ? 0 : this.level + 1);
    }
  };

  // Hook canvas drawing without replacing the existing game logic.
  const canvas = document.getElementById("game");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  const oldDraw = window.draw;
  if (typeof oldDraw !== "function") return;

  window.draw = function () {
    oldDraw.apply(this, arguments);

    if (!NOVA_VISUALS.enabled) return;
    const img = NOVA_VISUALS.images[NOVA_VISUALS.level];
    if (!img || !img.complete || !img.naturalWidth) return;

    // Draw the artwork as a full-canvas visual layer.
    // The browser/canvas itself contains no phone status/charging bar.
    const cw = canvas.width, ch = canvas.height;
    const ir = img.naturalWidth / img.naturalHeight;
    const cr = cw / ch;
    let dw, dh, dx, dy;

    if (ir > cr) {
      dh = ch; dw = dh * ir; dx = (cw - dw) / 2; dy = 0;
    } else {
      dw = cw; dh = dw / ir; dx = 0; dy = (ch - dh) / 2;
    }
    ctx.drawImage(img, dx, dy, dw, dh);
  };

  visualImages.forEach(img => {
    img.onload = () => {
      if (typeof window.draw === "function") window.draw();
    };
  });
})();
