// Eye openings are traced on a 724-unit square. Each Bézier path follows the inside of an eyelid.
(() => {
  const assembly = document.querySelector('.assembly');
  const pointer = matchMedia('(hover: hover) and (pointer: fine)');
  const stillAssembly = [
    {
      rim: [292, 250, 304, 241, 327, 234, 347, 258, 325, 261, 304, 264],
      pupil: [318, 250],
    },
    {
      rim: [396, 258, 408, 238, 433, 237, 451, 249, 437, 262, 418, 264],
      pupil: [426, 250],
    },
  ];
  const eyes = {
    unga: { still: stillAssembly, floor: stillAssembly },
    ip: {
      still: [
        {
          rim: [296, 158, 309, 150, 325, 156, 334, 168, 320, 169, 304, 171],
          pupil: [304, 160],
          travel: [1.5, 4.5],
        },
        {
          rim: [367, 170, 379, 156, 393, 161, 408, 169, 399, 177, 380, 178],
          pupil: [379, 169],
          travel: [2, 4.5],
        },
      ],
      // The raised rangefinder covers her other eye.
      floor: [
        {
          rim: [370, 177, 380, 162, 396, 161, 411, 170, 401, 178, 386, 181],
          pupil: [382, 173],
          travel: [2, 4.5],
        },
      ],
    },
    unhrc: {
      still: [
        {
          rim: [282, 236, 298, 228, 315, 222, 333, 241, 320, 246, 297, 249],
          pupil: [307, 235],
        },
        {
          rim: [391, 241, 404, 224, 425, 225, 442, 235, 432, 247, 409, 249],
          pupil: [418, 235],
        },
      ],
      floor: [
        {
          rim: [282, 221, 298, 213, 318, 204, 336, 224, 320, 228, 299, 230],
          pupil: [308, 219],
        },
        {
          rim: [391, 224, 404, 205, 429, 210, 443, 220, 428, 230, 409, 229],
          pupil: [419, 218],
        },
      ],
    },
    aippm: {
      still: [
        {
          rim: [290, 260, 302, 250, 325, 245, 345, 267, 324, 273, 302, 273],
          pupil: [315, 261],
        },
        {
          rim: [391, 267, 405, 246, 427, 247, 445, 258, 435, 272, 411, 274],
          pupil: [420, 261],
        },
      ],
      floor: [
        {
          rim: [282, 261, 296, 253, 319, 249, 340, 271, 319, 275, 298, 276],
          pupil: [297, 263],
          travel: [1.5, 6],
        },
        {
          rim: [387, 272, 400, 253, 422, 255, 442, 265, 428, 277, 406, 278],
          pupil: [406, 266],
          travel: [2, 6],
        },
      ],
    },
  };
  const portraits = [];
  let cursor,
    frame = 0,
    previousTime = 0;
  function makeEye(layer, source, spec) {
    const r = spec.rim;
    const xs = r.filter((_, index) => index % 2 === 0),
      ys = r.filter((_, index) => index % 2 === 1);
    const left = Math.min(...xs),
      top = Math.min(...ys);
    const w = Math.max(...xs) - left,
      h = Math.max(...ys) - top;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    canvas.style.cssText = `left:${(left / 724) * 100}%;top:${
      (top / 724) * 100
    }%;width:${(w / 724) * 100}%;height:${(h / 724) * 100}%`;
    layer.append(canvas);
    const ctx = canvas.getContext('2d');
    const lid = new Path2D();
    lid.moveTo(r[0] - left, r[1] - top);
    lid.bezierCurveTo(
      r[2] - left,
      r[3] - top,
      r[4] - left,
      r[5] - top,
      r[6] - left,
      r[7] - top
    );
    lid.bezierCurveTo(
      r[8] - left,
      r[9] - top,
      r[10] - left,
      r[11] - top,
      r[0] - left,
      r[1] - top
    );
    ctx.clip(lid);
    const [px, py] = spec.pupil;
    const xCuts = [
      0,
      Math.max(3, px - left - 10),
      Math.min(w - 3, px - left + 10),
      w,
    ];
    const yCuts = [
      0,
      Math.max(2, py - top - 4),
      Math.min(h - 2, py - top + 4),
      h,
    ];
    let lastX, lastY;
    return {
      px,
      py,
      draw(nx, ny) {
        const range = spec.travel || [4.6, 4.6];
        const dx = nx * (nx < 0 ? range[0] : range[1]),
          dy = ny * 1.65;
        if (!source.naturalWidth || (dx === lastX && dy === lastY)) return;
        const sourceScale = source.naturalWidth / 724;
        lastX = dx;
        lastY = dy;
        const destX = [0, xCuts[1] + dx, xCuts[2] + dx, w];
        const destY = [0, yCuts[1] + dy, yCuts[2] + dy, h];
        // Move the original pupil and stretch the surrounding artwork back to its fixed rim.
        for (let row = 0; row < 3; row++)
          for (let col = 0; col < 3; col++) {
            ctx.drawImage(
              source,
              (left + xCuts[col]) * sourceScale,
              (top + yCuts[row]) * sourceScale,
              (xCuts[col + 1] - xCuts[col]) * sourceScale,
              (yCuts[row + 1] - yCuts[row]) * sourceScale,
              destX[col],
              destY[row],
              destX[col + 1] - destX[col],
              destY[row + 1] - destY[row]
            );
          }
      },
    };
  }
  function build() {
    for (const delegate of assembly.querySelectorAll('.hero-delegate')) {
      const ink = delegate.querySelector('.hero-ink');
      const patches = [];
      for (const pose of ['still', 'floor']) {
        const source = ink.querySelector('.speaker-' + pose);
        const layer = document.createElement('span');
        layer.className = 'gaze-layer gaze-' + pose;
        source.after(layer);
        for (const spec of eyes[delegate.dataset.committee][pose])
          patches.push(makeEye(layer, source, spec));
        source.addEventListener('load', queue, { once: true });
      }
      portraits.push({
        image: ink.querySelector('.speaker-still'),
        patches,
        x: 0,
        y: 0,
      });
    }
  }
  function draw(time) {
    frame = 0;
    if (
      !pointer.matches ||
      motionPreference.matches ||
      !document.documentElement.classList.contains('cover-active') ||
      panel.open
    ) {
      assembly.classList.remove('tracking');
      return;
    }
    if (!portraits.length) build();
    const blend =
      1 - Math.exp(-Math.min(80, Math.max(12, time - previousTime)) / 42);
    previousTime = time;
    let moving = false;
    for (const portrait of portraits) {
      const box = portrait.image.getBoundingClientRect();
      if (!box.width) continue;
      // Both eyes aim at the same point, keeping their sight lines parallel even under a close cursor.
      const midpoint = portrait.patches.slice(0, 2);
      const eyeX = (midpoint[0].px + midpoint[1].px) / 2 / 724;
      const eyeY = (midpoint[0].py + midpoint[1].py) / 2 / 724;
      const dx = cursor ? cursor.x - box.left - box.width * eyeX : 0;
      const dy = cursor ? cursor.y - box.top - box.height * eyeY : 0;
      const distance = Math.hypot(dx, dy, box.width * 0.18);
      const nx = dx / distance,
        ny = dy / distance;
      portrait.x += (nx - portrait.x) * blend;
      portrait.y += (ny - portrait.y) * blend;
      if (Math.abs(nx - portrait.x) + Math.abs(ny - portrait.y) > 0.015)
        moving = true;
      for (const patch of portrait.patches) patch.draw(portrait.x, portrait.y);
    }
    assembly.classList.toggle('tracking', Boolean(cursor) || moving);
    if (moving) queue();
  }
  function queue() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function reset() {
    cursor = null;
    if (portraits.length) queue();
  }
  document.addEventListener(
    'pointermove',
    (event) => {
      if (
        event.pointerType === 'touch' ||
        !pointer.matches ||
        motionPreference.matches ||
        panel.open ||
        !document.documentElement.classList.contains('cover-active')
      )
        return;
      cursor = { x: event.clientX, y: event.clientY };
      if (event.movementX || event.movementY) cancelIntroHandoff();
      queue();
    },
    { passive: true }
  );
  document.addEventListener('pointerout', (event) => {
    if (!event.relatedTarget) reset();
  });
  document.addEventListener('keydown', reset);
  window.addEventListener('blur', reset);
  window.addEventListener(
    'scroll',
    () => {
      if (cursor) queue();
    },
    { passive: true }
  );
  window.addEventListener('resize', reset);
  motionPreference.addEventListener('change', reset);
  pointer.addEventListener('change', reset);
})();
