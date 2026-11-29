// Public preview player. The sheet contains flattened samples of the nebula.
(() => {
  const canvas = document.getElementById("trail");
  const context = canvas.getContext("2d");
  const controls = document.getElementById("try-tools");
  const toggle = document.getElementById("toggle");
  const hint = document.getElementById("try-hint");
  const artwork = document.getElementById("artwork");
  if (!context || !window.PointerEvent) return;

  const sheet = new Image();
  const cell = 112, columns = 8, frames = 32;
  const life = 220;
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const wake = [];
  let enabled = !motion.matches;
  let point = null, previousArea = null, request = 0, pointerId = null;

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.ceil(innerWidth * ratio);
    canvas.height = Math.ceil(innerHeight * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    previousArea = null;
  }

  function reset() {
    cancelAnimationFrame(request);
    request = 0;
    point = pointerId = null;
    wake.length = 0;
    if (previousArea) context.clearRect(...previousArea);
    previousArea = null;
  }

  function frame(now) {
    request = 0;
    if (previousArea) context.clearRect(...previousArea);
    previousArea = null;
    while (wake.length && now - wake[0].time >= life) wake.shift();
    if (!point && !wake.length) return;

    let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
    function stamp(p, size, opacity, time) {
      const index = Math.floor(time * .030) % frames;
      const x = Math.round(p.x + 9 - size / 2), y = Math.round(p.y + 9 - size / 2);
      context.globalAlpha = opacity;
      context.drawImage(sheet, (index % columns) * cell, Math.floor(index / columns) * cell,
                        cell, cell, x, y, size, size);
      left = Math.min(left, x); right = Math.max(right, x + size);
      top = Math.min(top, y); bottom = Math.max(bottom, y + size);
    }

    for (const p of wake) {
      const fade = Math.max(0, 1 - (now - p.time) / life);
      if (p.released) stamp(p, cell, fade * fade, p.time);
      else stamp(p, cell * (.66 + .23 * fade), .24 * fade * fade, p.time);
    }
    if (point) stamp(point, cell, 1, now);
    context.globalAlpha = 1;
    previousArea = [left - 2, top - 2, right - left + 4, bottom - top + 4];
    request = requestAnimationFrame(frame);
  }

  function follow(event) {
    if (!enabled || document.hidden || !event.isPrimary || !sheet.naturalWidth) return;
    if (event.pointerType === "touch" && event.type === "pointerdown" && !artwork.contains(event.target)) return;
    if (event.pointerType === "touch" && event.type === "pointermove" && pointerId !== event.pointerId) return;
    // Leave native video controls and fullscreen playback clear.
    if (event.target.closest?.("video")) { reset(); return; }
    const x = event.clientX, y = event.clientY, now = performance.now();
    if (point && pointerId === event.pointerId) {
      const dx = x - point.x, dy = y - point.y, distance = Math.hypot(dx, dy);
      if (distance > 5 && distance < 280) {
        const steps = Math.min(10, Math.ceil(distance / 12));
        for (let i = 0; i < steps; i++)
          wake.push({ x: point.x + dx * i / steps, y: point.y + dy * i / steps, time: now });
        if (wake.length > 36) wake.splice(0, wake.length - 36);
      }
    }
    pointerId = event.pointerId;
    point = { x, y };
    if (!request) request = requestAnimationFrame(frame);
  }

  function reflect() {
    toggle.textContent = enabled ? "Pause effect" : "Try effect";
    hint.textContent = enabled ? "Move your mouse or touch the artwork to try the glow." : "Live pointer preview paused.";
  }

  sheet.onload = () => {
    resize();
    controls.hidden = false;
    reflect();
    document.addEventListener("pointermove", follow, { passive: true });
    document.addEventListener("pointerdown", follow, { passive: true });
    document.addEventListener("pointerup", e => {
      if (e.pointerType === "touch" && e.pointerId === pointerId && point) {
        wake.push({ ...point, time: performance.now(), released: true });
        point = pointerId = null;
      }
    });
    document.addEventListener("pointercancel", reset);
    document.addEventListener("pointerout", e => {
      if (e.pointerType !== "touch" && !e.relatedTarget) reset();
    });
    document.addEventListener("visibilitychange", () => { if (document.hidden) reset(); });
    window.addEventListener("blur", reset);
    window.addEventListener("resize", () => { reset(); resize(); });
    toggle.addEventListener("click", () => { enabled = !enabled; reset(); reflect(); });
    motion.addEventListener("change", () => { enabled = !motion.matches; reset(); reflect(); });
  };
  sheet.src = "media/light.webp";
})();
