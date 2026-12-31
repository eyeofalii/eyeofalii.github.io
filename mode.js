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
  const show = () => {
    page.dataset.mode = wanted();
    document.querySelectorAll('.mode button').forEach(b => b.setAttribute('aria-pressed', b.dataset.colours === page.dataset.mode));
  };
  show();   // before the page is drawn, so it never flashes white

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
    bar.addEventListener('click', event => {
      const to = event.target.dataset.colours;
      if (!to) return;
      chosen = to;
      try { localStorage.setItem('mode', to); } catch {}
      if (to === page.dataset.mode) return;
      if (document.startViewTransition && !calm.matches) document.startViewTransition(show);   // a soft fade
      else show();
    });
  });
}
