(() => {
  const DIRS = ["e", "se", "s", "sw", "w", "nw", "n", "ne"];
  const el = document.createElement("div");
  el.className = "bird-cursor";
  el.dataset.dir = "e";
  el.dataset.state = "fly";
  el.innerHTML = '<div class="bird-sprite"></div>';
  document.body.appendChild(el);

  let tx = innerWidth / 2, ty = innerHeight / 2;
  let x = tx, y = ty - 40, vx = 0, vy = 0;
  let state = "fly", dir = "e", facing = "e";
  let lastMove = 0, fallUntil = 0, visible = false;

  const onPointer = (e) => {
    tx = e.clientX;
    ty = e.clientY;
    lastMove = performance.now();
    if (!visible) {
      visible = true;
      el.style.opacity = "1";
    }
  };

  addEventListener("pointerdown", onPointer, { passive: true });
  addEventListener("pointermove", onPointer, { passive: true });
  addEventListener("touchmove", (e) => e.preventDefault(), { passive: false });

  const setAttr = (nextState, nextDir) => {
    if (state !== nextState) el.dataset.state = state = nextState;
    if (dir !== nextDir) el.dataset.dir = dir = nextDir;
  };

  const tick = (now) => {
    const px = tx, py = ty - 12; // perch slightly above cursor tip
    const dx = px - x, dy = py - y;
    const dist = Math.hypot(dx, dy);

    if (state === "perch") {
      if (dist > 6) {
        vy = 0.6;
        fallUntil = now + 240;
        setAttr("fall", facing);
      }
    } else if (state === "fall") {
      vy += 0.34;
      x += vx;
      y += vy;
      if (now >= fallUntil) {
        vy = -2.6; // catch itself with a wingbeat
        setAttr("fly", facing);
      }
    } else {
      // Flap-and-glide speed cycle (independent of distance), tapering in to land
      const beat = Math.sin(now * 0.0055);
      const cruise = 7.2 + beat * 2.4;
      const approach = Math.min(1, dist / 95);
      const targetSpeed = dist < 95 ? Math.min(cruise, Math.max(1.2, dist * 0.095)) : cruise;
      const nx = dist > 0.001 ? dx / dist : 0;
      const ny = dist > 0.001 ? dy / dist : 0;

      // Wide lateral swoop + vertical lift arc so it never flies on a straight rail
      const sway = Math.sin(now * 0.0024) * 3.8 * approach;
      const lift = -Math.cos(now * 0.0055) * 1.8 * approach;

      const dvx = nx * targetSpeed - ny * sway;
      const dvy = ny * targetSpeed + nx * sway + lift;

      // Steering factor = momentum, wider turns, smooth accel/decel
      vx += (dvx - vx) * 0.048;
      vy += (dvy - vy) * 0.048;
      x += vx;
      y += vy;

      const speed = Math.hypot(vx, vy);
      if (speed > 0.25) {
        if (speed > 1.6 && Math.abs(vx) > 0.4) facing = vx >= 0 ? "e" : "w";
        const idx = Math.round(Math.atan2(vy, vx) / (Math.PI / 4)) & 7;
        setAttr("fly", DIRS[idx]);
      }

      if (now - lastMove > 140 && dist < 10 && speed < 1.5) {
        x = px; y = py; vx = 0; vy = 0;
        setAttr("perch", facing);
      }
    }

    el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    requestAnimationFrame(tick);
  };

  el.style.opacity = "0";
  requestAnimationFrame(tick);
})();
