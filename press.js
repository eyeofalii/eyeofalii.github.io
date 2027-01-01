/* ------------------------------------------------------------
   A DRAWING YOU CAN PRESS
   On a project page, press a building on the drawing, or its name
   below it, and the rest of the drawing steps back while that
   building's own pictures open underneath. Press it again to close.

   The buildings are the buttons in <nav class="numbers">. data-room is
   the id of the pictures it opens. data-shape is the outline of the
   building: its corners, measured in pixels on the drawing.
   ------------------------------------------------------------ */
document.addEventListener('DOMContentLoaded', () => document.querySelectorAll('.press').forEach(press => {
  const drawing = press.querySelector('figure img');
  const sheet = drawing.closest('.open');          // site.js makes this: pressing it opens the drawing full screen
  const buttons = [...press.querySelectorAll('.numbers button')];
  const wide = drawing.getAttribute('width');
  const high = drawing.getAttribute('height');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let picked = null;

  const shapes = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  shapes.setAttribute('viewBox', `0 0 ${wide} ${high}`);
  shapes.setAttribute('aria-hidden', 'true');

  const buildings = buttons.map(button => {
    const corners = button.dataset.shape.split(' ').map(corner => corner.split(','));

    // A copy of the drawing cut to the building. It stays when the drawing behind it fades.
    const lit = drawing.cloneNode();
    lit.classList.add('lit');
    lit.alt = '';
    lit.style.clipPath = `polygon(${corners.map(([x, y]) => `${x / wide * 100}% ${y / high * 100}%`).join()})`;

    const shape = document.createElementNS(shapes.namespaceURI, 'polygon');
    shape.setAttribute('points', button.dataset.shape);
    shapes.append(shape);

    const building = { button, lit, shape, room: document.getElementById(button.dataset.room) };
    shape.addEventListener('click', () => pick(building));
    button.addEventListener('click', () => pick(building));
    for (const place of [shape, button]) {
      place.addEventListener('pointerenter', event => event.pointerType === 'mouse' && point(building));
      place.addEventListener('pointerleave', () => point(null));
    }
    return building;
  });
  const stack = document.createElement('div');
  stack.className = 'stack';
  sheet.replaceWith(stack);
  stack.append(sheet, shapes);
  sheet.append(...buildings.map(building => building.lit));

  // The mouse is over a building.
  function point(near) {
    press.classList.toggle('near', !!near);
    buildings.forEach(building => {
      building.lit.classList.toggle('on', building === near || building === picked);
      building.button.classList.toggle('on', building === near);
    });
  }

  function pick(building) {
    picked = building === picked ? null : building;
    press.classList.toggle('picked', !!picked);
    buildings.forEach(each => {
      each.lit.classList.toggle('on', each === picked);
      each.button.setAttribute('aria-expanded', each === picked);
      each.room.hidden = each !== picked;
    });
    if (!picked) return;
    // Scroll just enough to show the pictures, but keep the drawing in sight.
    const room = picked.room.getBoundingClientRect();
    const down = Math.min(room.bottom + 72 - innerHeight, sheet.getBoundingClientRect().top - 16);
    if (down > 0) scrollBy({ top: down, behavior: calm.matches ? 'instant' : 'smooth' });
  }

  // With a building open, pressing the empty part of the drawing closes it again.
  sheet.addEventListener('click', event => {
    if (!picked || !event.detail) return;
    event.stopImmediatePropagation();
    pick(picked);
  }, true);
}));
