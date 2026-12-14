(() => {
  const dialog = document.querySelector('#atlas');
  const sheet = dialog.querySelector('.sheet');
  const cord = dialog.querySelector('.cord');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  // Destination label anchors (longitude, latitude), not city-level itineraries.
  const destinations = [
    ['Ghana', -1.04, 7.72],
    ['Seychelles', 55.48, -4.68],
    ['South Africa', 23.67, -29.71],
    ['Cambodia', 104.50, 12.65],
    ['Indonesia', 101.89, -0.95],
    ['Nepal', 83.64, 28.30],
    ['Thailand', 101.07, 15.46],
    ['Vietnam', 105.39, 21.72],
    ['Czech Republic', 15.38, 49.88],
    ['Denmark', 9.02, 55.97],
    ['France', 2.55, 46.70],
    ['Germany', 9.68, 50.96],
    ['Portugal', -8.27, 39.61],
    ['Spain', -3.46, 40.09],
    ['Sweden', 19.02, 65.86],
    ['United Kingdom', -2.12, 54.40],
    ['Italy', 11.08, 44.73],
    ['Netherlands', 5.61, 52.42],
    ['Vatican City', 12.4534, 41.9033],
    ['Antigua and Barbuda', -61.79, 17.08],
    ['Bahamas', -77.15, 26.40],
    ['Belize', -88.71, 17.20],
    ['Dominican Republic', -70.65, 19.10],
    ['Haiti', -72.55, 19.25],
    ['Jamaica', -77.32, 18.14],
    ['Mexico', -102.29, 23.92],
    ['Cayman Islands', -81.285, 19.321],
    ['U.S. Virgin Islands', -64.928, 18.354],
    ['British Virgin Islands', -64.621, 18.423],
    ['St. Martin', -63.06, 18.07],
    ['Saint Lucia', -60.98, 13.89],
    ['United States', -97.48, 39.54],
    ['Hawaii', -157.97, 21.465],
    ['Costa Rica', -84.08, 10.07],
    ['Panama', -80.35, 8.72],
    ['Ecuador', -78.19, -1.26],
    ['Galápagos Islands', -90.357, -0.625],
    ['Croatia', 16.37, 45.81],
  ];

  const label = document.createElement('span');
  label.className = 'pin-label';
  label.hidden = true;
  sheet.append(label);
  function identify(pin) {
    label.hidden = !pin;
    if (!pin) return;
    label.textContent = pin.getAttribute('aria-label');
    const margin = label.offsetWidth / 2 + 4;
    const center = Math.min(sheet.clientWidth - margin, Math.max(margin, pin.offsetLeft));
    label.style.left = center + 'px';
    label.style.top = (pin.offsetTop < 45 ? pin.offsetTop + 12 : pin.offsetTop - label.offsetHeight - 12) + 'px';
  }
  // Five-degree Robinson coefficients and margins match classroom.svg.
  const parallels = [1, 0.9986, 0.9954, 0.99, 0.9822, 0.973, 0.96, 0.9427, 0.9216, 0.8962, 0.8679, 0.835, 0.7986, 0.7597, 0.7186, 0.6732, 0.6213, 0.5722, 0.5322];
  const northings = [0, 0.062, 0.124, 0.186, 0.248, 0.31, 0.372, 0.434, 0.4958, 0.5571, 0.6176, 0.6769, 0.7346, 0.7903, 0.8435, 0.8936, 0.9394, 0.9761, 1];
  function project(lon, lat) {
    const step = Math.abs(lat) / 5;
    const i = Math.min(17, Math.floor(step));
    const interpolate = a => a[i] + (a[i + 1] - a[i]) * (step - i);
    return {
      u: (720 + lon * 3.8 * interpolate(parallels)) / 1440,
      v: (360 - Math.sign(lat) * 339 * interpolate(northings)) / 720
    };
  }
  const pins = destinations.map(([name, lon, lat]) => {
    const pin = document.createElement('button');
    pin.className = 'pin';
    pin.setAttribute('aria-label', name);
    pin.onpointerenter = e => { if (e.pointerType === 'mouse') identify(pin) };
    pin.onpointerleave = e => { if (e.pointerType === 'mouse') identify(null) };
    pin.onfocus = pin.onclick = () => identify(pin);
    pin.onblur = () => identify(null);
    sheet.append(pin);
    return {pin, ...project(lon, lat)};
  });

  // Measure clearance along the entire needle, including its geographic tip.
  function clearance(x, y, p) {
    const dx = p.x - p.tx, dy = p.y - p.ty;
    const t = Math.max(0, Math.min(1,
      ((x - p.tx) * dx + (y - p.ty) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(x - p.tx - t * dx, y - p.ty - t * dy);
  }
  function crosses(a, b) {
    const side = (p, x, y) => (p.x - p.tx) * (y - p.ty) - (p.y - p.ty) * (x - p.tx);
    const straddles = (p, q) => side(p, q.x, q.y) * side(p, q.tx, q.ty) < 0;
    return straddles(a, b) && straddles(b, a);
  }

  // Fan the Antilles out over open water. Angles are clockwise from north.
  const bearings = {
    'Cayman Islands': -56, Jamaica: -146, Bahamas: 42, Haiti: -6,
    'Dominican Republic': 166, 'U.S. Virgin Islands': 147,
    'British Virgin Islands': 8, 'St. Martin': 55,
    'Antigua and Barbuda': 96, 'Saint Lucia': 135
  };
  function arrange(width, height, radius, gap) {
    const placed = [];
    const margin = Math.min(1.5, width / 340);
    if (width < 430) gap = Math.min(gap, Math.max(2 * radius + 2, width / 40));
    for (const p of pins) {
      p.tx = p.u * width;
      p.ty = p.v * height;
    }
    // Keep the two nearest small state dots clear of the Caribbean pins.
    const coast = [[421.87, 241.04], [427.13, 216.45]];
    // Give the most constrained destinations first choice of direction.
    const density = p => pins.reduce((sum,q) => sum + 1 / (1 + ((p.tx-q.tx)**2 + (p.ty-q.ty)**2) / gap**2), 0);
    for (const p of pins) p.density = density(p);
    const order = [...pins].sort((a,b) => b.density - a.density);
    for (let attempt = 0; attempt < 8; attempt++) {
      placed.length = 0;
      const blocked = [];
      for (const p of order) {
        const near = pins.filter(q => Math.hypot(q.tx-p.tx, q.ty-p.ty) < gap * 5);
        const bearing = bearings[p.pin.getAttribute('aria-label')] || 0;
        let best = Infinity;
        for (let ring = 0; ring < 15; ring++) {
          if (ring >= best) break;
          const length = gap * (.67 + ring * .25);
          for (let i = 0; i < 36; i++) {
            const score = ring + i * .18;
            if (score >= best) break;
            const angle = (bearing + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 10) * Math.PI / 180;
            const x = p.tx + length * Math.sin(angle), y = p.ty - length * Math.cos(angle);
            const candidate = {x, y, tx:p.tx, ty:p.ty};
            if (near.some(q => q !== p && (Math.hypot(x-q.tx, y-q.ty) < radius + margin ||
                clearance(q.tx, q.ty, candidate) < Math.min(margin, .65 * Math.hypot(q.tx-p.tx, q.ty-p.ty))))) continue;
            if (placed.some(q => Math.hypot(x-q.x, y-q.y) < gap ||
                clearance(x, y, q) < radius + margin || clearance(q.x, q.y, candidate) < radius + margin ||
                crosses(q, candidate))) continue;
            if (coast.some(([cx,cy]) => Math.hypot(x-cx*width/1440, y-cy*height/720) < radius + width/360)) continue;
            best = score;
            p.x = x;
            p.y = y;
          }
        }
        if (!Number.isFinite(best)) {
          blocked.push(p);
          p.x = p.tx;
          p.y = p.ty - gap;
        }
        placed.push(p);
      }
      if (!blocked.length) return;
      // Retry enclosed pins before their neighbours on small screens.
      for (const p of blocked) order.unshift(...order.splice(order.indexOf(p), 1));
    }
    if (gap > 2 * radius + 2) arrange(width, height, radius, 2 * radius + 2);
  }
  function placePins() {
    const {width, height} = sheet.getBoundingClientRect();
    if (!width) return;
    identify(null);
    const desktop = matchMedia('(min-width: 761px) and (hover: hover)').matches;
    const diameter = desktop ? Math.max(6, Math.round(width * .014)) : 0;
    if (desktop) sheet.style.setProperty('--pin-size', diameter + 'px');
    else sheet.style.removeProperty('--pin-size');
    const gap = Math.max(width < 600 ? 11 : 15, diameter + 6);
    arrange(width, height, (diameter || (innerWidth <= 680 ? 5 : 6)) / 2, gap);
    for (const {x,y,u,v,pin} of pins) {
      const dx = u * width - x, dy = v * height - y;
      pin.style.left = x + 'px';
      pin.style.top = y + 'px';
      pin.style.setProperty('--needle', Math.hypot(dx, dy) + 'px');
      pin.style.setProperty('--angle', Math.atan2(-dx, dy) + 'rad');
    }
  }
  sheet.addEventListener('click', event => {
    if (event.target.closest('.pin')) return;
    const rect = sheet.getBoundingClientRect();
    const x = event.clientX - rect.left, y = event.clientY - rect.top;
    let nearest, distance = 18;
    for (const p of pins) {
      const d = Math.hypot(x - p.x, y - p.y);
      if (d < distance) { nearest = p.pin; distance = d }
    }
    identify(nearest);
  });

  let fraction = 0, frame, drag, target = 0, closing = false;
  function draw(value) {
    fraction = Math.min(1, Math.max(0, value));
    dialog.style.setProperty('--drop', fraction * sheet.getBoundingClientRect().height + 'px');
    sheet.inert = fraction !== 1;
  }
  new ResizeObserver(() => {placePins(); draw(fraction)}).observe(sheet);

  function roll(to, dismiss = false) {
    cancelAnimationFrame(frame);
    drag = null;
    closing = dismiss;
    identify(null);
    target = to;
    cord.setAttribute('aria-expanded', String(Boolean(to)));
    cord.setAttribute('aria-label', to ? 'Roll up map' : 'Unroll map');
    const start = fraction;
    const duration = (to ? 850 : 490) * Math.abs(to - start);
    let began;
    function tick(now) {
      began ??= now;
      const t = motion.matches || !duration ? 1 : Math.min(1, (now - began) / duration);
      draw(start + (to - start) * t * t * (3 - 2 * t));
      if (t < 1) frame = requestAnimationFrame(tick);
      else {
        draw(to);
        if (dismiss) dialog.close();
      }
    }
    if (motion.matches) tick(0);
    else frame = requestAnimationFrame(tick);
  }
  document.querySelector('.travel').onclick = () => {
    dialog.showModal();
    draw(0);
    roll(1);
  };
  function dismiss() {
    if (!closing) roll(0, true);
  }
  dialog.oncancel = event => {event.preventDefault(); dismiss()};
  dialog.querySelector('.dismiss').onclick = dismiss;
  dialog.onclick = event => {
    if (event.target === dialog || event.target === sheet.parentElement) dismiss();
  };
  motion.onchange = () => {
    if (dialog.open && motion.matches) roll(target, closing);
  };
  cord.onpointerdown = event => {
    if (closing || !event.isPrimary || event.button !== 0) return;
    drag = {id:event.pointerId, y:event.clientY, start:fraction, moved:false};
    cord.setPointerCapture(event.pointerId);
  };
  cord.onpointermove = event => {
    if (drag?.id !== event.pointerId) return;
    const dy = event.clientY - drag.y;
    if (!drag.moved && Math.abs(dy) < 4) return;
    drag.moved = true;
    cancelAnimationFrame(frame);
    draw(drag.start + dy / sheet.getBoundingClientRect().height);
  };
  cord.onpointerup = event => {
    if (drag?.id !== event.pointerId) return;
    roll(drag.moved ? Number(fraction >= .5) : 1 - target);
  };
  cord.onpointercancel = () => {if (drag) roll(target)};
  cord.onclick = event => {
    if (!closing && !event.detail) roll(1 - target);
  };
})();
