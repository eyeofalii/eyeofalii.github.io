/* ------------------------------------------------------------
   LIGHT AND DARK
   Follows the visitor's device, until they press Light or Dark.
   Their choice is kept in their browser, for every page and every
   later visit. The colours are in mode.css.
   ------------------------------------------------------------ */
{
  const page = document.documentElement;
  const device = matchMedia('(prefers-color-scheme: dark)');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let chosen = '';   // used when the browser refuses to remember anything

  const wanted = () => {
    try { chosen = localStorage.getItem('mode') || chosen; } catch {}
    return chosen || (device.matches ? 'dark' : 'light');
  };
  // A picture with data-night="..." has a second version, shown in the dark.
  const paint = img => {
    img.dataset.day ??= img.getAttribute('src');
    const path = page.dataset.mode === 'dark' ? img.dataset.night : img.dataset.day;
    if (img.getAttribute('src') !== path) img.src = path;
  };
  const show = () => {
    page.dataset.mode = wanted();
    document.querySelectorAll('img[data-night]').forEach(paint);
    document.querySelectorAll('.mode button').forEach(b => b.setAttribute('aria-pressed', b.dataset.colours === page.dataset.mode));
  };
  show();   // before the page is drawn, so it never flashes white
  new MutationObserver(changes => changes.forEach(change => change.addedNodes.forEach(node => {
    if (node.matches?.('img[data-night]')) paint(node);
  }))).observe(page, { childList: true, subtree: true });   // each picture as soon as it is on the page

  device.addEventListener('change', show);    // the device switches, for example at sunset
  addEventListener('storage', show);          // the choice was made in another tab
  addEventListener('pageshow', show);         // the Back button brought this page back

  document.addEventListener('DOMContentLoaded', () => {
    const bar = document.createElement('div');
    bar.className = 'mode';
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', 'Colours of the site');
    bar.innerHTML = '<button data-colours="light">Light</button><button data-colours="dark">Dark</button>';
    document.body.append(bar);
    show();
    bar.addEventListener('click', async event => {
      const to = event.target.dataset.colours;
      if (!to) return;
      chosen = to;
      try { localStorage.setItem('mode', to); } catch {}
      if (to === page.dataset.mode) return;
      // Fetches the other versions first, so the fade shows the right pictures. Waits half a second at most.
      const others = [...document.querySelectorAll('img[data-night]')].map(img => {
        const other = new Image();
        other.src = to === 'dark' ? img.dataset.night : img.dataset.day;
        return other.decode().catch(() => {});
      });
      await Promise.race([Promise.all(others), new Promise(done => setTimeout(done, 500))]);
      if (document.startViewTransition && !calm.matches) document.startViewTransition(show);   // a soft fade
      else show();
    });
  });
}
