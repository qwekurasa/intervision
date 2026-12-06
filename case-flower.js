(() => {
  'use strict';

  const canvas = document.querySelector('.case-flower');
  const context = canvas?.getContext('2d');
  if (!context) return;

  const tau = 2 * Math.PI;
  const points = [];
  const petalColors = ['#d4c6ce', '#e3d6db', '#b57c94', '#9d4e70', '#9b9b61'];
  const leafColors = ['#4f6345', '#758563', '#87916e'];
  const filaments = ['#b2a779', '#c4b789', '#85684d'];
  const anthers = ['#755542', '#ac7860', '#63473a'];

  // Deterministic irregularity gives the points a fine, printed texture.
  let seed = 1207;
  function noise() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  function addPoint(radius, side, height, angle, color, size) {
    points.push({
      x: radius * Math.cos(angle) - side * Math.sin(angle),
      y: height,
      z: radius * Math.sin(angle) + side * Math.cos(angle),
      color,
      size,
      projectedX: 0,
      projectedY: 0,
      depth: 0,
      perspective: 1
    });
  }

  // Six lily tepals with a raised midrib, tapered edge and curled tips.
  for (let petal = 0; petal < 6; petal++) {
    const angle = petal * tau / 6 + (noise() - .5) * .12;
    const upright = petal % 2 === 0;
    for (let row = 1; row <= 35; row++) {
      const t = row / 36;
      const width = Math.sin(Math.PI * t) ** .82 * (upright ? 24 : 28);
      const columnCount = Math.max(2, Math.round(width / 1.6));
      for (let column = 0; column <= columnCount; column++) {
        const across = (2 * column / columnCount - 1) * .94 + (noise() - .5) * .13;
        const radius = 8 + (upright ? 88 : 121) * t + (noise() - .5) * 4;
        const rise = upright ? 102 * t - 22 * t ** 5 : 63 * t - 85 * t ** 4;
        const height = 53 + rise - 14 * across ** 2 * Math.sin(Math.PI * t) + (noise() - .5) * 3;
        let color = petalColors[noise() < .6 ? 0 : 1];
        const vein = .65 * Math.sin(Math.PI * t);
        if (Math.abs(across) < vein && noise() < .85) color = petalColors[noise() < .6 ? 2 : 3];
        if (t < .21 && Math.abs(across) < .7) color = petalColors[4];
        addPoint(radius, across * width, height, angle, color, 1 + noise() * .56);
      }
    }
  }

  for (let row = 0; row <= 100; row++) {
    const t = row / 100;
    for (let side = 0; side < 6; side++) {
      const angle = side * tau / 6;
      addPoint(2 + t * 1.8, 0, 55 - 234 * t, angle, leafColors[side % 3], 1.05);
    }
  }

  for (let leaf = 0; leaf < 4; leaf++) {
    const angle = 1 + leaf * 2.4;
    for (let row = 1; row <= 24; row++) {
      const t = row / 25;
      const width = 14 * Math.sin(Math.PI * t);
      for (let column = -4; column <= 4; column++) {
        const across = column / 4;
        const color = leafColors[column === 0 ? 2 : Number(noise() > .36)];
        addPoint(2 + (54 + leaf * 7) * t, width * across, -1 - 42 * leaf + 66 * t - 22 * t ** 2 -
          Math.abs(across) * width * .31, angle, color, .9 + noise() * .4);
      }
    }
  }

  for (let stamen = 0; stamen < 7; stamen++) {
    const angle = stamen * tau / 6;
    const center = stamen === 6;
    const reach = center ? 3 : 26;
    const height = center ? 124 : 102 + noise() * 18;
    for (let row = 0; row < 20; row++) {
      const t = row / 19;
      addPoint(2 + reach * t, 0, 56 + (height - 56) * t, angle, filaments[row % 3], 1);
    }
    for (let dot = 0; dot < 34; dot++) {
      const t = noise() * 2 - 1;
      const side = (noise() * 2 - 1) * 5 * Math.sqrt(1 - t * t);
      addPoint(2 + reach + t * 4, side, height + t * 8, angle, center ? filaments[1] : anthers[dot % 3], 1.25);
    }
  }

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const frameInterval = 1000 / 30;
  let visible = false;
  let frame = 0;
  let lastFrame;
  let turn = .42;

  function draw() {
    const width = canvas.width;
    const height = canvas.height;
    const scale = Math.min(width, height) / 360;
    const cos = Math.cos(turn);
    const sin = Math.sin(turn);

    for (const point of points) {
      const x = point.x * cos - point.z * sin;
      const z = point.x * sin + point.z * cos;
      point.depth = z * .94 + point.y * .32;
      point.perspective = 620 / (620 - point.depth);
      point.projectedX = width / 2 + x * point.perspective * scale;
      point.projectedY = height * .48 - (point.y * .94 - z * .32) * point.perspective * scale;
    }
    points.sort((a, b) => a.depth - b.depth);
    context.clearRect(0, 0, width, height);

    for (const point of points) {
      const size = point.size * point.perspective * scale;
      context.fillStyle = point.color;
      context.globalAlpha = .67 + Math.max(-.11, Math.min(.13, point.depth / 740));
      context.fillRect(point.projectedX - size / 2, point.projectedY - size / 2, size, size);
    }
    context.globalAlpha = 1;
  }

  function tick(now) {
    if (!visible || reducedMotion.matches || document.hidden) {
      frame = 0;
      lastFrame = undefined;
      return;
    }
    const elapsed = lastFrame === undefined ? frameInterval : now - lastFrame;
    if (elapsed >= frameInterval - 1) {
      turn = (turn + Math.min(elapsed, 80) * tau / 27000) % tau;
      lastFrame = now;
      draw();
    }
    frame = requestAnimationFrame(tick);
  }

  function updateAnimation() {
    if (visible && !reducedMotion.matches && !document.hidden) {
      if (!frame) frame = requestAnimationFrame(tick);
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
      lastFrame = undefined;
    }
  }

  const resize = () => {
    const size = Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 1.5));
    if (!size) return;
    canvas.width = canvas.height = size;
    draw();
  };

  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    updateAnimation();
  }).observe(canvas);
  reducedMotion.addEventListener('change', updateAnimation);
  document.addEventListener('visibilitychange', updateAnimation);
})();
