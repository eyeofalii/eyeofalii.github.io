/* ------------------------------------------------------------
   THE MENU AND THE FOOTER
   They appear on every page, so they are written once, here.
   Change a word below and every page changes.
   ${root} means "the main folder of the site". Leave it in place.
   ------------------------------------------------------------ */
const root = new URL('.', document.currentScript.src).href;

const header = `
  <a href="${root}index.html">Achmad Ali Reza</a>
  <nav>
    <a href="${root}projects.html">Projects</a>
    <a href="${root}about.html">About</a>
    <a href="${root}contact.html">Contact</a>
  </nav>`;

const footer = `
  <p>Architecture and creative work by Achmad Ali Reza, a Bachelor of Design (Architecture) student at the University of Melbourne.</p>
  <div>
    <a href="${root}contact.html">Write to me</a>
    <a href="https://www.instagram.com/reza._alii/" target="_blank" rel="noopener">@reza._alii</a>
    <a href="https://www.instagram.com/eyeofalii/" target="_blank" rel="noopener">@eyeofalii</a>
  </div>`;


/* ------------------------------------------------------------
   THE WORKING PARTS
   You should not need to change anything below this line.
   ------------------------------------------------------------ */

// Shows a page only once its content has been read, so the change from the
// page before it is smooth.
const wait = document.createElement('link');
wait.rel = 'expect';
wait.setAttribute('blocking', 'render');
wait.href = '#content';
document.head.append(wait);

// Puts the menu and footer into <site-header> and <site-footer>.
customElements.define('site-header', class extends HTMLElement {
  connectedCallback() { this.innerHTML = header; }
});
customElements.define('site-footer', class extends HTMLElement {
  connectedCallback() { this.innerHTML = footer; }
});

document.addEventListener('DOMContentLoaded', () => {
  const cards = [...document.querySelectorAll('.card')];
  const buttons = [...document.querySelectorAll('.filter button')];

  // Numbers the projects page projects 01, 02, 03... in the order they are written,
  // and gives tall and wide pictures the same visual weight.
  const two = n => String(n).padStart(2, '0');
  cards.forEach((card, i) => {
    const frame = card.querySelector('span');
    const img = card.querySelector('img');
    frame.dataset.number = two(i + 1);
    const fit = () => {
      if (img.naturalWidth) frame.style.setProperty('--shape', Math.sqrt(img.naturalWidth / img.naturalHeight).toFixed(3));
    };
    const w = img.getAttribute('width'), h = img.getAttribute('height');
    if (w && h) frame.style.setProperty('--shape', Math.sqrt(w / h).toFixed(3));
    else if (img.complete) fit();
    else img.addEventListener('load', fit);
  });

  // The filter: counts the projects of each kind, and hides the others when pressed.
  buttons.forEach(button => {
    const kind = button.dataset.show;
    const matches = card => kind === 'all' || card.dataset.kind === kind;
    button.append(` (${two(cards.filter(matches).length)})`);
    button.addEventListener('click', () => {
      buttons.forEach(b => b.setAttribute('aria-pressed', b === button));
      cards.forEach(card => card.classList.toggle('off', !matches(card)));
    });
  });
});

// The viewer. Pressing a picture on a project page opens it full screen, in a
// strip with all the others. Swipe, use the arrow keys, or press Previous and Next.
document.addEventListener('DOMContentLoaded', () => {
  const pictures = [...document.querySelectorAll('.gallery figure img, .sheets figure img')];
  if (!pictures.length) return;

  const viewer = document.createElement('dialog');
  viewer.className = 'viewer';
  viewer.setAttribute('aria-label', 'All pictures');
  viewer.innerHTML = `
    <div class="bar"><span></span><button data-do="close">Close (×)</button></div>
    <div class="strip" tabindex="-1"></div>
    <div class="bar"><p aria-live="polite"></p><nav><button data-do="back">Previous</button><button data-do="next">Next</button></nav></div>`;
  document.body.append(viewer);

  const strip = viewer.querySelector('.strip');
  const corners = document.querySelectorAll('.mode, .music');   // the Light / Dark switch and the music
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let now = 0;
  let shown = pictures.map((_, i) => i);   // on the Drawings page, only the kind that is picked

  const openers = pictures.map((picture, i) => {
    const slide = document.createElement('div');
    const copy = picture.cloneNode();
    copy.removeAttribute('style');
    copy.loading = 'lazy';
    if (picture.dataset.full) {          // the Drawings page shows small copies, and opens the big ones
      copy.src = copy.dataset.full;
      if (copy.dataset.fullNight) copy.dataset.night = copy.dataset.fullNight;
      delete copy.dataset.day;
      copy.removeAttribute('width');
      copy.removeAttribute('height');
    }
    slide.append(copy);
    strip.append(slide);

    const opener = document.createElement('button');
    opener.className = 'open';
    opener.setAttribute('aria-label', `Open full screen: ${picture.alt}`);
    picture.replaceWith(opener);
    opener.append(picture);
    opener.addEventListener('click', () => open(i));
    return opener;
  });

  function show(i) {
    now = i;
    const count = n => String(n).padStart(2, '0');
    const place = shown.indexOf(i);
    viewer.querySelector('span').textContent = `${count(place + 1)} / ${count(shown.length)}`;
    viewer.querySelector('p').replaceChildren(...[...pictures[i].closest('figure').querySelector('figcaption')?.childNodes || []].map(part => part.cloneNode(true)));
    viewer.querySelector('[data-do="back"]').disabled = place === 0;
    viewer.querySelector('[data-do="next"]').disabled = place === shown.length - 1;
  }

  function go(i, behavior = calm.matches ? 'instant' : 'smooth') {
    strip.scrollTo({ left: shown.indexOf(i) * strip.clientWidth, behavior });
    show(i);
  }

  function step(way) {
    const i = shown[shown.indexOf(now) + way];
    if (i !== undefined) go(i);
  }

  function open(i) {
    const room = pictures[i].closest('.room');   // pictures opened from a drawing (press.js) stay together
    shown = pictures.map((_, n) => n).filter(n => !pictures[n].closest('[hidden]') && pictures[n].closest('.room') === room);
    [...strip.children].forEach((slide, n) => slide.hidden = !shown.includes(n));
    viewer.append(...corners);   // they stay on screen here too
    viewer.showModal();
    strip.focus();
    go(i, 'instant');
    history.scrollRestoration = 'manual';
    history.pushState({ viewer: true }, '');   // so the Back button closes the viewer
  }

  // Follows a swipe once it settles on a picture.
  let settle;
  strip.addEventListener('scroll', () => {
    clearTimeout(settle);
    settle = setTimeout(() => {
      const i = shown[Math.round(strip.scrollLeft / strip.clientWidth)];
      if (viewer.open && i !== now) show(i);
    }, 80);
  });
  addEventListener('resize', () => viewer.open && go(now, 'instant'));

  viewer.addEventListener('click', event => {
    const what = event.target.dataset.do;
    if (what === 'close') viewer.close();
    if (what === 'back') step(-1);
    if (what === 'next') step(1);
  });
  viewer.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    step(event.key === 'ArrowRight' ? 1 : -1);
  });

  // Leaving the viewer puts you back on the page at the picture you were looking at.
  function land() {
    document.body.append(...corners);
    history.scrollRestoration = 'auto';
    openers[now].focus({ preventScroll: true });
    const box = openers[now].getBoundingClientRect();
    if (box.bottom < 0 || box.top > innerHeight) openers[now].scrollIntoView({ block: 'center', behavior: 'instant' });
  }
  viewer.addEventListener('close', () => history.state?.viewer ? history.back() : land());
  addEventListener('popstate', () => viewer.open ? viewer.close() : land());
});

// The change between pages. When you go from the projects page to a project, or back,
// the project's picture is given the name "photo" on both pages, and the browser
// moves it from one place to the other. Browsers that can't do this just switch.
const nameOf = address => (address.match(/projects\/([^/]+)\.html/) || [])[1];
const here = nameOf(location.pathname);
let last = '';   // the project most recently clicked

document.addEventListener('click', event => {
  const link = event.target.closest('a');
  if (link) last = nameOf(link.href) || '';
});

function clearPhoto() {
  document.querySelectorAll('img').forEach(img => img.style.viewTransitionName = '');
}

function markPhoto(project) {
  const photo = here
    ? document.querySelector('.gallery img')
    : document.documentElement.dataset.view === 'map'
    ? [...document.querySelectorAll('.trail')].find(trail => nameOf(trail.querySelector('a').href) === project)?.querySelector('figure:first-of-type:not(:has(~ .near)) img')
    : [...document.querySelectorAll('.card:not(.off)')].find(card => nameOf(card.href) === project)?.querySelector('img');
  if (!photo) return;
  const box = photo.getBoundingClientRect();
  if (box.bottom > 0 && box.top < innerHeight) photo.style.viewTransitionName = 'photo';
}

// Leaving a page.
addEventListener('pageswap', event => {
  clearPhoto();
  if (!event.viewTransition) return;
  const next = nameOf(event.activation?.entry?.url || '') || last;
  try { sessionStorage.setItem('from', here || 'home'); } catch {}
  if (!here || !next) markPhoto(next);
});

// Arriving at a page.
addEventListener('pagereveal', async event => {
  clearPhoto();
  if (!event.viewTransition) return;
  let from = '';
  try { from = sessionStorage.getItem('from') || ''; } catch {}
  if (here ? from !== 'home' : !from || from === 'home') return;
  markPhoto(from);
  await event.viewTransition.finished;
  clearPhoto();
});
