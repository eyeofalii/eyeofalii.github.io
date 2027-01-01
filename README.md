# How to edit your site

Everything here is plain text you can change. There is nothing to install or compile: save a file, refresh the browser, and you see the result.

## Before you start

1. Get a free code editor. [VS Code](https://code.visualstudio.com) is a good one.
2. Open this whole folder in it (File, then Open Folder).
3. Double-click `index.html` in Finder to see the site in your browser. After each change, save the file and refresh the browser.

Tip: Cmd + Z undoes. Keep a copy of the folder before a big change.

## What each file does

| File | What it holds |
| --- | --- |
| `index.html` | The intro page with the drawing |
| `projects.html` | All your projects, as a map and as a grid |
| `drawings.html` | Every picture from every project, sorted by kind. See "The Drawings page" |
| `about.html`, `contact.html` | About and Contact |
| `projects/` | One file for each project |
| `images/` | One folder of pictures for each project, plus `home` for the pictures in the grid, `map` for the pictures on the map, `small` for the small copies on the Drawings page, and `drawings` for pictures that are only on that page |
| `style.css` | Colours, text sizes and spacing. The easy settings are at the top |
| `site.js` | Your name at the top of every page, and the footer |
| `map.js` | How the map moves and how its line is drawn. The easy settings are at the top |
| `press.js` | The drawing on the Unkept page that you can press. See "A drawing you can press" |
| `drawings.js` | Counts and sorts the Drawings page |
| `menu.css`, `menu.js` | The menu in the corner: page links, Light / Dark and the music player. See "The menu in the corner" |
| `music/` | The music tracks |
| `mode.css`, `mode.js` | The dark colours, and what Light and Dark do |
| `model/` | The 3D models on the Unkept and Politics of the Birrarung pages. See "The 3D models" |

## After changing `style.css`, `site.js`, `map.js`, `mode.css`, `mode.js`, `menu.css`, `menu.js`, `drawings.js` or `press.js`

Phones and browsers keep a saved copy of these files for about ten minutes. If a page is new but its saved style is old, the page can look broken. To avoid that, every page asks for them with a number:

```html
<link rel="stylesheet" href="style.css?v=18">
```

After you change one of them, search the whole folder for `?v=18` and replace it with `?v=19` on every page, then `?v=20` the next time, and so on.

## Change some words

Open the page and edit the text between the tags. In `<p>Some text</p>`, change only `Some text`.

Your name at the top and the footer appear on every page, so they are written once, at the top of `site.js`. The links to the pages are in the menu in the corner. If your email or Instagram changes, edit it in `site.js` and in `contact.html`.

## Swap a picture

Put the new picture in the right folder inside `images`, then change the file name in the page:

```html
<img src="../images/unkept/exterior.jpg" alt="What the picture shows">
```

- Save pictures as JPG, about 1600 pixels on the long side, so pages stay quick.
- Use small letters and dashes in file names, with no spaces: `my-new-model.jpg`.
- If the line has `width` and `height`, you can delete both.
- `alt` describes the picture for people who can't see it.

## Move or resize a picture

The picture area of a project page is 9 columns wide. Every picture says where it starts and how many columns it covers:

```html
<figure style="--start: 2; --span: 8">
```

- `--start: 1; --span: 9` fills the whole width.
- `--start: 1; --span: 4` and then `--start: 6; --span: 4` puts two pictures side by side.
- Start plus span should never be more than 10.

On phones the pictures stack by themselves, one under another.

## Add a project

1. In `projects`, make a copy of `_template.html` and name it, for example `my-project.html`.
2. Make a folder for its pictures: `images/my-project`.
3. Fill in the name, the sentence, the Info lines and the pictures. For linework, see "Light and dark".
4. In the copy, delete the line with `noindex` near the top, so that search engines can find the page. Then replace every `my-project` in the lines below it with your file name, and copy your project name and sentence into `og:title` and `og:description`.
   - Save one 1200 by 630 picture in `images/share` with that name. It shows when someone shares the link.
   - Add the page to `sitemap.xml` by copying one `<url>` line.
5. Put one picture for the projects page in `images/home`.
6. In `projects.html`, copy one whole block from `<a class="card"` to `</a>`, then change its link, picture and name. Set `data-kind` to `architecture` or `creative`.
7. To put it on the map too, copy one whole `<section class="trail"` block and change it the same way. See "Change the map".
8. To show its pictures on the Drawings page too, see "The Drawings page".
9. In the project that comes before it, change the `Next:` link near the bottom.

The numbers on the projects page and the counts in the filter update by themselves.

## Change the map

The projects page can be looked at as a map or as a grid. On the map, every picture is one line in `projects.html`:

```html
<figure style="--x: 1470; --y: 1120; --w: 390"><img src="images/map/unkept/exterior.jpg" width="560" height="400" ...
```

- `--x` is how far the picture is from the left, `--y` how far from the top, and `--w` how big its square is. Change them and the line follows.
- Every picture is cropped to a square from its middle, and shown whole when someone goes up close. To crop from another part, add `; --focus: 0` (the left or top end) up to `; --focus: 1` (the right or bottom end).
- The line and the project's name only show when someone points at a picture. The size of the names is `--name` at the top of `style.css`.
- The line visits a project's pictures in the order they are written. Move a `<figure>` up or down to change its route.
- Map pictures are small copies, 440 pixels on the short side, so the map stays quick. Keep the same folder and file name as the large one in `images`: the large one is shown when someone goes up close.
- `width` and `height` are needed here, because the crop is worked out from them.

At the top of `map.js` you can change how close the map starts, how much the line wanders, the size of its loops and how long it takes to draw.

## A drawing you can press

On the Unkept page, pressing a building on the axonometric, or its name below it, opens that building's pictures. It is all in `projects/unkept.html`, in `<section class="press">`:

- Each `<button>` in `<nav class="numbers">` is one building. `data-shape` is its outline: the corners, in pixels on the drawing, going around the building.
- Each `<section class="room">` holds the pictures of one building. Its `id` is the same word as `data-room` on the button. To add a picture, copy one whole `<figure>` line: `src` is the small copy in `images/small`, `data-full` is the big one.

How much the rest of the drawing fades is in `style.css`, under "A drawing you can press".

## The Drawings page

`drawings.html` shows every picture from every project, sorted into plans, sections, axonometrics and so on. Each kind is one `<section>`. To add a picture:

1. Put a small copy, about 560 pixels on the long side, in `images/small`, in the same folder as the big one.
2. Copy one whole `<figure>` line in the right section, and change the pictures, the words and the link:

```html
<figure><img class="drawing" src="images/small/unkept/roof-plan.jpg" data-full="images/unkept/roof-plan.jpg" alt="What the picture shows" loading="lazy"><figcaption>Roof plan <a href="projects/unkept.html">Unkept</a></figcaption></figure>
```

`src` is the small copy and `data-full` is the big one that opens full screen. Use `<span>` in place of the link when there is no project page. Big pictures that are only on this page are in `images/drawings`.

Add `class="long"` to a very long, thin picture, here and on its project page. It gets two rows, and full screen you scroll down it.

The counts update by themselves. To link straight to one kind, add its name to the address: `drawings.html?show=models`.

## Change the intro page

Everything on it is in `index.html`. The words are near the middle, inside `<div class="words">`. They stand in four columns under the drawing, one `<div>` for each, and `--small` near the top sets their size. Under "Easy to change" you can set how long the line takes to draw, the time between blinks, and which projects the eye looks at. For a new project, add a line there and put a square picture, 480 by 480 pixels, in `images/eye`. Its name has to match the project's file name.

The eye also answers the three links. Point at one, or tap it, and the eye sees what is behind it: your project pictures for See my projects, a climber for About, a letter for Contact. Then it shuts as the page opens. The words after "Looking at" are in each link, in `data-sees="..."`. Under "Easy to change", `lookFor` is how long the eye looks after a tap before the page opens.

Swiping or scrolling down on the intro page slides into the projects page. `swipeFor` is how far to swipe before that happens. A larger number makes it harder to do by accident.

## Remove or reorder projects

In `projects.html`, delete or move the project's whole block, from `<a class="card"` to `</a>`, and its `<section class="trail"` block on the map. Then fix the `Next:` links.

## The full screen viewer

Pressing any picture on a project page opens it full screen, with all the page's pictures in a strip you can swipe through. New pictures join it by themselves, in the order they are on the page, as long as each one is inside `<figure>` and `</figure>`. The text under it is the picture's `<figcaption>`.

## The 3D models

Two pages have a 3D model that moves as you scroll: the archive in Unkept, and the pavilion in Politics of the Birrarung. "View in 3D" opens the same model full screen, to turn and zoom. On the page it is the block that starts with `<section class="model apart"`. Move that block to move the model, or delete it to remove the model. The names and short lines that appear at each step are the `<li>` lines inside it. `--length: 6` is how much scrolling it takes, in screens.

The files are in the `model` folder:

- `unkept.js` and `pavilion.js` say what each model does: how far each part moves or turns at each step, how springy it feels, where you stand, and what the buttons in the full screen view do.
- `unkept-archive.bin` and `pavilion.bin` are the models themselves, light copies made from the Rhino files.
- `apart.js` is the scrolling version and `model.js` is the full screen view. Both models share them.
- `scene.js` is how the models are drawn. At the top you can change how strong the lines are.
- `model.css` is how the page and the screen around a model look.
- `three.js` and `motion.js` are the free libraries that draw them and follow the scrolling. Don't edit them.

A model downloads when someone gets near it. People who ask their device for less motion see a still picture, `model-apart.jpg` in the project's picture folder, and the list of parts.

After changing one of these files, raise the number after `?v=` beside its name in both project pages. For `scene.js` the number is at the top of `apart.js` and `model.js`: change it in both, then raise their numbers too.

## The menu in the corner

The + in the bottom right corner is on every page. Pressing it turns it into an ×, and a soft, see-through layer comes over the page with three things on it, in plain words: links to the pages, the Light / Dark switch, and the music player. The page you are on is underlined. Pressing anywhere else closes it. On a phone the layer covers the screen, and on a computer it covers the right side and fades out to the left. How see-through it is, is the 82% beside `.menu .veil` in `menu.css`.

The same links drop down from your name at the top when the mouse is on it. They are only words, with no box. A soft glow in the colour of the page keeps them readable on top of pictures, and the title in the left column fades away while they are showing. Your name floats like the menu: it stays on screen as the page scrolls. Pressing the name still opens the home page.

The links are the list called `pages` at the top of `menu.js`. Copy a line to add one: the words first, then the file, then the small count beside it if you want one. When you add a project or a drawing, change its count there too.

## The music player

It is inside the menu in the corner. Nothing plays, and no music is downloaded, until someone presses play. The song and the moment are remembered from page to page, but some browsers ask for another press after a page change.

The tracks are the list called `tracks` at the top of `menu.js`, and they play in that order. To add one, put the MP3 in the `music` folder and copy one block from `{` to `},`:

```js
{
  file: 'my-track.mp3', length: 187,          // seconds
  name: 'My track', by: 'Who made it',
  page: 'https://where-you-found-it.com',
},
```

- Only use music whose licence allows it on a website. If the licence asks to be named, as Creative Commons Attribution does, add `licence: 'CC BY 4.0', terms: 'https://creativecommons.org/licenses/by/4.0/',` to the block.
- To remove a track, delete its block and its file.
- `START_LOUDNESS` is how loud it starts, from 0 to 9. Quieter and Louder in the menu change it. They don't show on iPhones, which only use their own volume buttons.

The four tracks here are CC0, which means free for any use. Each one's page is in the list.

## Change colours, sizes or spacing

Open `style.css`. The settings at the top control the whole site. For example, change `--paper: #ffffff` for another background, or `--thumb: 58%` for bigger or smaller project pictures.

`--fade: 0.6s` is how long the change between pages takes. Use a bigger number for slower, or `0s` for none.

`--zoom: 1.15` is how much a project picture grows when you point at it, and `--blur: 3px` is how blurry the other projects get. Use `1` and `0px` for none.

## Light and dark

The site follows the visitor's phone, computer or browser. The Light / Dark switch is in the menu in the corner of every page, and a visitor's choice stays until they press the other one. The dark colours are in `mode.css`, and what the switch does is in `mode.js`.

In the dark, a drawing with black lines on white is turned into white lines on the dark page. This only happens to pictures marked as a drawing, and the picture file itself never changes:

```html
<img class="drawing" src="../images/unkept/floor-plan.jpg" ...
```

Add `class="drawing"` to new linework, on the project page and on the map. Leave it out for photos, renders and models, or they will look like negatives. Remove it to show a drawing on white paper again.

A picture can also have its own night version, a second file that is shown in the dark, like the shared street drawing in Weightless Footprints:

```html
<img src="../images/weightless-footprints/perspective.jpg" data-night="../images/weightless-footprints/perspective-night.jpg" ...
```

Both files need the same shape. For the map, put a small copy in `images/map` with the same name.

## The website address

The site lives at eyeofali.com. The file called `CNAME` tells GitHub that, so don't delete it. The full address is also written near the top of every page, in `sitemap.xml` and in `robots.txt`, for search engines and link previews. If the address ever changes, search the whole folder for `https://eyeofali.com` and replace it everywhere.

## The contact form

The form is in `contact.html`. Messages reach your inbox through [Web3Forms](https://web3forms.com), because GitHub can only show pages, not receive messages. To send them to another inbox, get a new access key there and replace the one after `name="access_key"`.

## If something breaks

It is almost always a missing `>`, `"` or closing tag such as `</p>`. Undo until it works again, then make the change in smaller steps.

The typeface is Instrument Sans, free to use under the licence in `fonts/OFL.txt`.
