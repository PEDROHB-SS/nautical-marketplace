# Nautica — Boat Listings Website

A static website for presenting boats for sale. Each boat has its own page with a photo gallery,
key facts, specifications, an equipment list and a WhatsApp contact button.

The site content is in Brazilian Portuguese (pt-BR). The code, file names and this documentation are in English.

No build step, no framework, no backend and no external dependencies.

---

## Features

- **Home page** with a featured-listings carousel: one listing at a time, previous/next arrows,
  clickable dots and keyboard arrows. No autoplay.
- **Catalog page** listing every boat for sale.
- **Boat pages** with:
  - a photo gallery (main photo plus the next two; arrows, counter, keyboard arrows, click on the
    smaller photos and swipe on touch screens; captions taken from the image `alt` text);
  - optional short videos inside the same gallery, shown with a play icon. They have no audio track,
    never autoplay and are only downloaded when the visitor presses play;
  - key facts, specifications, equipment grouped by category and a contact panel;
  - a **related listings** section generated from a single listings file, in cyclic order.
- **WhatsApp contact** links with a pre-filled message (the boat name and page URL on boat pages).
  The phone number is configured in one place.
- **Mobile-first details**: mobile menu, sticky price bar on boat pages, touch targets of about 44 px,
  responsive layout from 320 px wide.
- **Accessibility**: skip link, keyboard navigation, screen-reader labels and live regions,
  `prefers-reduced-motion` support.
- **Works without JavaScript**: content and photos stay visible; interactive controls are hidden.
- **Self-hosted fonts**: Newsreader and Instrument Sans (SIL Open Font License).
- **404 page** that finds the site root by itself, so it works under a GitHub Pages project path.

## Technologies

- HTML5
- CSS3 (custom properties, grid, flexbox)
- Vanilla JavaScript (no libraries)
- GitHub Pages for hosting

## Project structure

```
.
├── index.html                  Home page
├── 404.html                    Not-found page
├── _config.yml                 GitHub Pages (Jekyll) configuration
├── assets/
│   ├── css/
│   │   └── main.css            All styles
│   ├── js/
│   │   ├── main.js             WhatsApp links, menu, related listings, carousel, scroll reveal, sticky bar
│   │   ├── listings.js         List of published boats (used by the related listings section)
│   │   └── gallery.js          Boat page gallery (photos and videos)
│   ├── fonts/                  WOFF2 fonts and their licenses
│   ├── img/                    Home page images (hero-desktop.jpg, buy.png, sell.png)
│   └── videos/
│       └── <boat>/             video-01.mp4, video-01-poster.jpg, … (muted MP4 videos and their cover frames)
└── embarcacoes/
    ├── index.html              Catalog
    └── <boat-folder>/
        ├── index.html          Boat page
        └── photos/             01.jpg, 02.jpg, … and an optional cover.jpg
```

Folder names under `embarcacoes/` are part of the public URLs, so they stay as they are once published.

## Running locally

Folder links (such as `embarcacoes/`) need a web server. Opening the HTML files directly does not work.

From the project root:

```bash
python -m http.server 8000
```

Then open <http://localhost:8000>.

## Images and videos

- **Home images** live in `assets/img/`.
- **Boat photos** live in `embarcacoes/<boat-folder>/photos/`, numbered in gallery order
  (`01.jpg`, `02.jpg`, …).
- **`cover.jpg`** (optional, 3:2 crop) is the card photo used in the catalog, the Home carousel,
  the related listings and the Open Graph preview.
- Use lowercase file names without spaces or accents. GitHub Pages is case-sensitive.
- Remove EXIF/GPS metadata from photos before adding them.
- **Videos** live in `assets/videos/<boat>/` as `video-01.mp4`, `video-02.mp4`, … each with a cover image
  (`video-01-poster.jpg`, a frame taken from the video). They are H.264 MP4 files with the audio track removed.
- To add a video to a gallery, add one `<li>` with a `data-video` attribute and the cover image inside it,
  at the position where it should appear:

  ```html
  <li data-video="../../assets/videos/<boat>/video-01.mp4"><img src="../../assets/videos/<boat>/video-01-poster.jpg" alt="Boat name — description" width="464" height="832" loading="lazy"></li>
  ```

  `width` and `height` are the size of the cover image. Boats without videos need no change.
- To remove the audio track without re-encoding the image (with FFmpeg):

  ```bash
  ffmpeg -i input.mp4 -map 0:v:0 -c:v copy -an -sn -dn -map_metadata -1 -movflags +faststart video-01.mp4
  ```

- Keep video files small: GitHub rejects files over 100 MB, and every version of a file stays in the
  repository history.

## Adding a new boat

1. **Create the folder.** Copy an existing boat folder inside `embarcacoes/` and rename it
   (lowercase, hyphens, no accents). The folder name becomes the page URL.
2. **Add the photos.** Replace the files in `photos/` (`01.jpg`, `02.jpg`, … and optionally `cover.jpg`).
3. **Edit the page** (`index.html` in the new folder):
   - `<title>`, `meta description` and the Open Graph tags;
   - the gallery list (`<ul class="galeria-fotos">`: one `<li>` per photo or video, in order);
   - name, price, key facts, description, specifications and equipment;
   - the `data-outras` attribute of the related listings section: set it to the new folder name.
4. **Catalog.** Add a row to `embarcacoes/index.html` (copy an `<article class="hv row">` block).
5. **Listings file.** Add an entry to `assets/js/listings.js` (`pasta`, `nome`, `resumo`, `preco`
   and optionally `capa` / `capa2`). The order in this file is the related-listings order.
6. **Home carousel.** In `index.html`, copy a slide (`<article class="… car-s">`) and add the matching
   dot button in `.car-dots`. Update the `aria-label="n de N"` of every slide.

## Updating a listing

- **Price, facts or text:** edit the boat page, its catalog row, its Home carousel slide and its
  entry in `assets/js/listings.js`. The same information appears in all four places.
- **Sold boat:** on the boat page, replace `<span class="st">Disponível</span>` with
  `<span class="st vendida">Vendida</span>`. To remove a boat from the site, delete its catalog row,
  its carousel slide and dot, and its `listings.js` entry.
- **WhatsApp number:** change the `WHATSAPP` constant at the top of `assets/js/main.js`.
  The phone number shown in the page text is written in the HTML of each page.

## Cache busting (`?v=`)

CSS and JS files are loaded with a version parameter, for example `assets/css/main.css?v=1`.
After changing one of these files, increase its number in **every page that loads it**,
so visitors receive the new version:

| File | Loaded by |
|---|---|
| `main.css`, `main.js` | every page |
| `listings.js`, `gallery.js` | every boat page |

## Deployment (GitHub Pages)

- Publish from the repository's default branch, root folder (`/`). There is no build step.
- All paths are relative, so the site works both at `https://<user>.github.io/<repository>/` and on a custom domain.
- Jekyll (the GitHub Pages default) copies the files as they are. Files and folders starting with
  `_` or `.` are not published.
- `404.html` is served by GitHub Pages for any missing URL.
- In the repository settings, turn on **Enforce HTTPS** for the Pages site.
- The site is published at <https://pedrohb-ss.github.io/nautical-marketplace/>. The Open Graph tags
  (`og:image`, `og:url`) use absolute URLs under this address; update them if the address changes.

## License

The license for this project has not been defined yet.

The bundled fonts are distributed under the SIL Open Font License (see `assets/fonts/`).
