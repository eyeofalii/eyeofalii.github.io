/* ------------------------------------------------------------
   THE MENU IN THE CORNER
   The black bar in the bottom right corner of every page. It opens
   into the pages, the Light / Dark switch and the music player.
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
  const RIPPLE = 1.1;         // seconds a ripple takes to reach the edge


  /* ---------- The working parts ---------- */
  const site = new URL('.', document.currentScript.src).href;
  const folder = `${site}music/`;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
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
  let levels = {};            // how loud each track is, ten times a second, for the ripples

  // Signs drawn with dots. x is a dot.
  const signs = {
    play:  ['x...', 'xx..', 'xxx.', 'xxxx', 'xxx.', 'xx..', 'x...'],
    start: Array.from({ length: 13 }, (_, y) => `..${'x'.repeat(7 - Math.abs(6 - y))}`),   // the large play sign
    pause: ['xx.xx', 'xx.xx', 'xx.xx', 'xx.xx', 'xx.xx'],
    back:  ['x...x', 'x..xx', 'x.xxx', 'x..xx', 'x...x'],
    next:  ['x...x', 'xx..x', 'xxx.x', 'xx..x', 'x...x'],
    close: ['x...x', '.x.x.', '..x..', '.x.x.', 'x...x'],
    loud:  ['..x..', 'xxx.x', 'xxx.x', 'xxx.x', '..x..'],
    light: ['...x...', '.x...x.', '..xxx..', 'x.xxx.x', '..xxx..', '.x...x.', '...x...'],
    dark:  ['..xxx..', '.xxx...', 'xxx....', 'xxx....', 'xxx...x', '.xxxxx.', '..xxx..'],
    note:  ['..xxxx', '..x..x', '..x..x', '..x..x', 'xxx.xxx', 'xx..xx.'],
  };
  const draw = name => {
    const rows = signs[name];
    const wide = Math.max(...rows.map(row => row.length));
    const dots = rows.flatMap((row, y) => [...row].map((dot, x) => dot === 'x' ? `<circle cx="${x * 4 + 2}" cy="${y * 4 + 2}" r="1.6"/>` : ''));
    return `<svg viewBox="0 0 ${wide * 4} ${rows.length * 4}" style="width: ${wide * 4}px; height: ${rows.length * 4}px" aria-hidden="true">${dots.join('')}</svg>`;
  };
  const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  const STEPS = 44;   // dots in the long row
  const menu = document.createElement('section');
  menu.className = 'menu';
  menu.setAttribute('aria-label', 'Menu');
  // Which link gets the red dot. A project's page belongs to Projects.
  const here = location.pathname.includes('/projects/') ? 'projects.html' : location.pathname.split('/').pop();
  const link = ([name, file]) => `<a href="${site}${file}"${here.replace('.html', '') === file.replace('.html', '') ? ' aria-current="page"' : ''}>${name}</a>`;
  menu.innerHTML = `
    <div class="case" id="menu-case">
      <nav class="pages" aria-label="Pages">${pages.map(link).join('')}</nav>
      <div class="colours" role="group" aria-label="Colours of the site">
        <button data-colours="light">${draw('light')}Light</button><button data-colours="dark">${draw('dark')}Dark</button>
      </div>
      <div class="player" role="group" aria-label="Music">
        <canvas aria-hidden="true"></canvas>
        <div aria-live="polite"><div class="name"></div><div class="by"><a class="who" target="_blank" rel="noopener"></a> <a class="terms" target="_blank" rel="noopener"></a></div></div>
        <input class="where" type="range" min="0" max="${STEPS - 1}" value="0" style="--count: ${STEPS}" aria-label="Place in the track">
        <div class="time"><span></span><span></span></div>
        <div class="keys">
          <button class="back" aria-label="Previous track">${draw('back')}</button>
          <button class="play"></button>
          <button class="next" aria-label="Next track">${draw('next')}</button>
          <label class="loud">${draw('loud')}<input type="range" min="0" max="9" style="--count: 10" aria-label="Volume"></label>
        </div>
      </div>
    </div>
    <button class="knob" aria-expanded="false" aria-controls="menu-case"><span><canvas aria-hidden="true"></canvas>${draw('close')}</span>Menu</button>`;
  const $ = name => menu.querySelector(name);
  const where = $('.where'), loud = $('.loud input'), play = $('.play'), knob = $('.knob');

  /* ---------- The round screens of dots ---------- */
  const screen = (canvas, across, size) => {
    const sharp = Math.min(3, Math.max(2, devicePixelRatio || 1));
    canvas.width = canvas.height = size * sharp;
    canvas.style.width = canvas.style.height = `${size}px`;
    const pen = canvas.getContext('2d'), gap = size * sharp / across, middle = (across - 1) / 2;
    const dots = [];
    for (let y = 0; y < across; y++) for (let x = 0; x < across; x++) {
      const far = Math.hypot(x - middle, y - middle) / (middle + 0.35);
      if (far <= 1) dots.push({ x, y, far });
    }
    // light(dot) says how bright a dot is, from 0 to 1.
    return { across, paint(light) {
      pen.clearRect(0, 0, canvas.width, canvas.height);
      for (const dot of dots) {
        const bright = Math.round(Math.min(1, Math.max(0, light(dot))) * 8) / 8;   // eight steps, like small lamps
        pen.fillStyle = `rgb(255 255 255 / ${0.16 + 0.84 * bright})`;
        pen.beginPath();
        pen.arc((dot.x + 0.5) * gap, (dot.y + 0.5) * gap, gap * (0.3 + 0.1 * bright), 0, 7);
        pen.fill();
      }
    } };
  };
  const large = screen($('.player canvas'), 25, 96), small = screen($('.knob canvas'), 11, 34);

  // A sign in the middle of a screen, each of its dots "times" dots wide.
  const sign = (name, across, times = 1) => {
    const rows = signs[name], wide = Math.max(...rows.map(row => row.length));
    const left = Math.floor((across - wide * times) / 2), top = Math.floor((across - rows.length * times) / 2);
    return ({ x, y }) => rows[Math.floor((y - top) / times)]?.[Math.floor((x - left) / times)] === 'x' ? 1 : 0;
  };
  const loudAt = time => {
    const line = levels[tracks[now].file];
    if (!line) return 0.5 + 0.5 * Math.sin(time * 2);   // no levels for this track: slow, even ripples
    const place = Math.max(0, time * 10), i = Math.floor(place), part = place - i;
    const at = n => (parseInt(line[n], 36) || 0) / 35;
    return at(i) * (1 - part) + at(i + 1) * part;
  };
  const ripple = ({ far }) => loudAt(sound.currentTime - far * RIPPLE) * (1 - far * 0.55);

  let frame = 0, last = 0;
  function paint() {
    const open = menu.classList.contains('open');
    const face = open ? large : small;
    if (sound.paused) face.paint(sign(open ? 'start' : wanted ? 'play' : 'note', face.across));
    else if (calm.matches) face.paint(sign('note', face.across, open ? 2 : 1));
    else face.paint(ripple);
  }
  function tick(time) {
    frame = 0;
    if (sound.paused) return;
    if (time - last > 32) { last = time; paint(); }
    if (!calm.matches) frame = requestAnimationFrame(tick);
  }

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
    play.innerHTML = draw(playing ? 'pause' : 'play');
    play.setAttribute('aria-label', playing ? 'Pause' : 'Play');
    knob.setAttribute('aria-label', playing ? 'Menu, music playing' : 'Menu');
    place();
    paint();
    if (playing && !frame) frame = requestAnimationFrame(tick);
  }
  const length = () => sound.duration || tracks[now].length;
  const at = () => sound.readyState ? sound.currentTime : from;
  let dragging = false;
  function place() {
    if (!dragging) where.value = Math.round(at() / length() * (STEPS - 1));
    const seconds = dragging ? where.value / (STEPS - 1) * length() : at();
    where.style.setProperty('--now', where.value);
    where.setAttribute('aria-valuetext', `${clock(seconds)} of ${clock(Math.round(length()))}`);
    const [gone, all] = menu.querySelectorAll('.time span');
    gone.textContent = clock(seconds);
    all.textContent = clock(Math.round(length()));
  }
  function start() {
    const address = folder + tracks[now].file;
    if (sound.src !== address) sound.src = address;
    if (!Object.keys(levels).length) fetch(`${folder}levels.json`).then(answer => answer.json()).then(found => levels = found).catch(() => {});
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

  // The dots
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
    const seconds = where.value / (STEPS - 1) * length();
    dragging = false;
    if (sound.readyState) sound.currentTime = seconds; else from = seconds;
    place();
  });

  // Phones that only change loudness with their own buttons ignore this, so there the row of dots is left out.
  const setLoudness = () => {
    sound.volume = (loudness / 9) ** 1.6;
    loud.value = loudness;
    loud.style.setProperty('--now', loudness);
  };
  sound.volume = 0.5;
  if (sound.volume !== 0.5) $('.loud').remove();
  else setLoudness();
  loud.addEventListener('input', () => { loudness = +loud.value; write(always, 'loudness', loudness); setLoudness(); });

  /* ---------- Opening and closing ---------- */
  function open(yes) {
    menu.classList.toggle('open', yes);
    knob.setAttribute('aria-expanded', yes);
    paint();
  }
  knob.addEventListener('click', () => open(!menu.classList.contains('open')));
  menu.addEventListener('keydown', event => {
    event.stopPropagation();       // so the arrow keys move the dots, not the pictures or the map behind
    if (event.key !== 'Escape' || !menu.classList.contains('open')) return;
    event.preventDefault();
    open(false);
    knob.focus();
  });

  // Pressing anywhere else on the page closes it too.
  addEventListener('pointerdown', event => {
    if (menu.classList.contains('open') && !menu.contains(event.target)) open(false);
  }, true);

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
    show();
    if (wanted) start().catch(show);         // some browsers want another press first: then the button shows play
  });
}
