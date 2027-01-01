/* ------------------------------------------------------------
   THE MENU IN THE CORNER
   "Menu (+)" in the bottom right corner of every page. It opens into
   the pages, the Light / Dark switch and the music player.
   How it looks is in menu.css. What Light and Dark do is in mode.js.
   ------------------------------------------------------------ */
{
  // The pages, in order. Add a line to add a link.
  const pages = [
    ['Projects', 'projects.html'],
    ['Drawings', 'drawings.html'],
    ['About', 'about.html'],
    ['Contact', 'contact.html'],
  ];

  // The music. Nothing plays, and no music is downloaded, until someone presses play.
  // The tracks play in the order they are written here. The files are in the music folder.
  const tracks = [
    {
      file: 'first-light-particles.mp3', length: 132,          // seconds
      name: 'First light particles', by: 'Yoiyami',
      page: 'https://opengameart.org/content/first-light-particles-%E2%80%93-cc0-atmospheric-pianoambient-track',
    },
    {
      file: 'lifewave-2k.mp3', length: 187,
      name: 'Lifewave 2k', by: 'The Cynic Project',
      page: 'https://opengameart.org/content/calm-ambient-3-lifewave-2k',
    },
    {
      file: 'the-budding-of-consciousness.mp3', length: 224,
      name: 'The budding of consciousness', by: 'Yoiyami',
      page: 'https://opengameart.org/content/the-budding-of-consciousness-%E2%80%93-cc0-ambient-minimalist-theme-yoiyami-blue-series-%E2%80%93-no4',
    },
    {
      file: 'yoiyami-core-theme.mp3', length: 235,
      name: 'Yoiyami core theme', by: 'Yoiyami',
      page: 'https://opengameart.org/content/yoiyami-core-theme-%E2%80%93-deep-blue-ambient-piano',
    },
  ];
  const START_LOUDNESS = 5;   // 0 is silent, 9 is full


  /* ---------- The working parts ---------- */
  const site = new URL('.', document.currentScript.src).href;
  const folder = `${site}music/`;
  const sound = new Audio();
  sound.preload = 'none';

  // What was playing, kept while someone moves between pages in this tab.
  const read = (box, name) => { try { return JSON.parse(box().getItem(name)); } catch {} };
  const write = (box, name, value) => { try { box().setItem(name, JSON.stringify(value)); } catch {} };
  const tab = () => sessionStorage, always = () => localStorage;
  const kept = read(tab, 'music') || {};
  let now = tracks[kept.now] ? kept.now : 0;
  let from = kept.at || 0;    // where to start once the track is ready
  let loudness = read(always, 'loudness') ?? START_LOUDNESS;
  let wanted = kept.on;       // someone pressed play and has not pressed pause

  const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  const STEPS = 100;   // the steps in the line that shows where you are in the track
  const menu = document.createElement('section');
  menu.className = 'menu';
  menu.setAttribute('aria-label', 'Menu');
  // Which link is underlined. A project's page belongs to Projects.
  const here = location.pathname.includes('/projects/') ? 'projects.html' : location.pathname.split('/').pop();
  const link = ([name, file]) => `<a href="${site}${file}"${here.replace('.html', '') === file.replace('.html', '') ? ' aria-current="page"' : ''}>${name}</a>`;
  menu.innerHTML = `
    <div class="case" id="menu-case">
      <nav class="pages" aria-label="Pages" data-label="Pages">${pages.map(link).join('')}</nav>
      <div class="colours" role="group" aria-label="Colours of the site" data-label="Colours">
        <button data-colours="light">Light</button><button data-colours="dark">Dark</button>
      </div>
      <div class="player" role="group" aria-label="Music" data-label="Music">
        <div class="track" aria-live="polite"><div class="name"></div><div class="by"><a class="who" target="_blank" rel="noopener"></a> <a class="terms" target="_blank" rel="noopener"></a></div></div>
        <input class="where" type="range" min="0" max="${STEPS}" value="0" aria-label="Place in the track">
        <div class="time"><span></span><span></span></div>
        <div class="keys">
          <button class="play"></button>
          <button class="back">Previous</button>
          <button class="next">Next</button>
          <label class="loud">Volume <input type="range" min="0" max="9"></label>
        </div>
      </div>
    </div>
    <button class="knob" aria-expanded="false" aria-controls="menu-case">Menu (+)</button>`;
  const $ = name => menu.querySelector(name);
  const where = $('.where'), loud = $('.loud input'), play = $('.play'), knob = $('.knob');

  /* ---------- Playing ---------- */
  function show() {
    const track = tracks[now], playing = !sound.paused;
    if ($('.name').textContent !== track.name) {
      $('.name').textContent = track.name;
      $('.who').textContent = track.by;
      $('.who').href = track.page;
      $('.terms').hidden = !track.licence;    // only for music whose licence asks to be named
      $('.terms').textContent = track.licence ? `(${track.licence})` : '';
      $('.terms').href = track.terms || '';
    }
    play.textContent = playing ? 'Pause' : 'Play';
    place();
  }
  const length = () => sound.duration || tracks[now].length;
  const at = () => sound.readyState ? sound.currentTime : from;
  let dragging = false;
  function place() {
    if (!dragging) where.value = Math.round(at() / length() * STEPS);
    const seconds = dragging ? where.value / STEPS * length() : at();
    where.style.setProperty('--part', where.value / STEPS);
    where.setAttribute('aria-valuetext', `${clock(seconds)} of ${clock(Math.round(length()))}`);
    const [gone, all] = menu.querySelectorAll('.time span');
    gone.textContent = clock(seconds);
    all.textContent = clock(Math.round(length()));
  }
  function start() {
    const address = folder + tracks[now].file;
    if (sound.src !== address) sound.src = address;
    if ('mediaSession' in navigator && window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({ title: tracks[now].name, artist: tracks[now].by });
    return sound.play();
  }
  function go(by) {
    const playing = !sound.paused || sound.ended;
    now = (now + by + tracks.length) % tracks.length;
    from = 0;
    sound.removeAttribute('src');
    sound.load();
    if (playing) start().catch(show);
    show();
  }
  const toggle = () => {
    wanted = sound.paused;
    if (wanted) start().catch(show); else sound.pause();
  };

  sound.addEventListener('loadedmetadata', () => { if (from) { sound.currentTime = from; from = 0; } place(); });
  sound.addEventListener('play', () => { show(); others?.postMessage('playing'); });
  sound.addEventListener('pause', show);
  sound.addEventListener('timeupdate', place);
  sound.addEventListener('ended', () => go(1));

  // Only one tab plays at a time.
  const others = 'BroadcastChannel' in window ? new BroadcastChannel('music') : null;
  others?.addEventListener('message', () => { wanted = false; sound.pause(); });

  // The keys on a keyboard, a headset or a lock screen.
  const media = { play: toggle, pause: toggle, previoustrack: () => go(-1), nexttrack: () => go(1) };
  for (const key in media) try { navigator.mediaSession.setActionHandler(key, media[key]); } catch {}

  // The buttons
  play.addEventListener('click', toggle);
  $('.back').addEventListener('click', () => {
    if (at() < 3) return go(-1);   // early in a track: the one before. Later: back to its start
    from = 0;
    if (sound.readyState) sound.currentTime = 0;
    place();
  });
  $('.next').addEventListener('click', () => go(1));
  where.addEventListener('input', () => { dragging = true; place(); });
  where.addEventListener('change', () => {
    const seconds = where.value / STEPS * length();
    dragging = false;
    if (sound.readyState) sound.currentTime = seconds; else from = seconds;
    place();
  });

  // Phones that only change loudness with their own buttons ignore this, so there the volume line is left out.
  const setLoudness = () => {
    sound.volume = (loudness / 9) ** 1.6;
    loud.value = loudness;
    loud.style.setProperty('--part', loudness / 9);
  };
  sound.volume = 0.5;
  if (sound.volume !== 0.5) $('.loud').remove();
  else setLoudness();
  loud.addEventListener('input', () => { loudness = +loud.value; write(always, 'loudness', loudness); setLoudness(); });

  /* ---------- Opening and closing ---------- */
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let isOpen = false, leaving = null;   // leaving: the box on its way out
  function open(yes) {
    if (yes === isOpen) return;
    isOpen = yes;
    knob.setAttribute('aria-expanded', yes);
    menu.classList.toggle('closing', !yes);
    if (leaving) return leaving.reverse();             // pressed again halfway: it turns around
    if (yes || calm.matches) return settle();
    leaving = menu.animate([{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: '0 10px' }], { duration: 300, easing: 'cubic-bezier(0.4, 0, 0.6, 1)', fill: 'both' });
    leaving.onfinish = () => {
      settle();
      leaving.cancel();
      leaving = null;
      if (!isOpen) knob.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250, easing: 'ease-out' });
    };
  }
  function settle() {
    menu.classList.toggle('open', isOpen);
    menu.classList.remove('closing');
    knob.textContent = isOpen ? 'Close (×)' : 'Menu (+)';
  }
  knob.addEventListener('click', () => open(!isOpen));
  menu.addEventListener('keydown', event => {
    event.stopPropagation();       // so the arrow keys move the lines, not the pictures or the map behind
    if (event.key !== 'Escape' || !isOpen) return;
    event.preventDefault();
    open(false);
    knob.focus();
  });

  // Pressing anywhere else on the page closes it too.
  addEventListener('pointerdown', event => {
    if (isOpen && !menu.contains(event.target)) open(false);
  }, true);

  /* ---------- The same pages under the name at the top ----------
     They drop down when the mouse is on the name, or when someone gets there
     with the Tab key. Phones have no mouse: there the name only opens the home page. */
  function underName() {
    const name = document.querySelector('site-header > a');
    if (!name) return;                       // the home page has no name at the top
    const spot = document.createElement('div');
    spot.className = 'name-spot';
    name.replaceWith(spot);
    spot.append(name);
    spot.insertAdjacentHTML('beforeend', `<nav class="drop" aria-label="Pages">${pages.map(link).join('')}</nav>`);
    const back = () => spot.classList.remove('shut');
    addEventListener('keydown', event => event.key === 'Escape' && spot.classList.add('shut'));   // Escape puts them away
    spot.addEventListener('pointerleave', back);
    spot.addEventListener('focusout', event => spot.contains(event.relatedTarget) || back());
  }

  /* ---------- Moving between pages ---------- */
  addEventListener('pagehide', () => {
    write(tab, 'music', { now, at: at(), on: wanted });
    sound.pause();
  });
  addEventListener('pageshow', event => {
    if (!event.persisted) return;             // the Back button brought this page back as it was
    const then = read(tab, 'music') || {};
    if (then.now !== now) { now = then.now || 0; sound.removeAttribute('src'); sound.load(); }
    from = then.at || 0;
    if (sound.readyState) { sound.currentTime = from; from = 0; }
    wanted = then.on;
    if (wanted) start().catch(show);
    show();
  });
  document.addEventListener('DOMContentLoaded', () => {
    document.body.append(menu);
    underName();
    show();
    if (wanted) start().catch(show);         // some browsers want another press first: then the button shows play
  });
}
