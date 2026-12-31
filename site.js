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
    <a href="${root}index.html">Projects</a>
    <a href="${root}about.html">About</a>
    <a href="${root}contact.html">Contact</a>
  </nav>`;

const footer = `
  <p>Architecture and creative work by Achmad Ali Reza, a Bachelor of Design (Architecture) student at the University of Melbourne.</p>
  <div>
    <a href="mailto:ali.alirezax@gmail.com">ali.alirezax@gmail.com</a>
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

  // Numbers the homepage projects 01, 02, 03... in the order they are written,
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

// The change between pages. When you go from the homepage to a project, or back,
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
