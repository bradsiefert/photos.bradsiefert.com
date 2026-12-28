# SVG map

A local Vite tool for drawing journey maps and exporting them into a journal. The photography site does not run this app. It only serves the SVG files the tool writes under `public/maps/`.

## Run

From this directory:

```bash
npm install
npm run dev
```

Open http://localhost:5173/.

## Use

1. Pick a map from the list, search it, or use New, Duplicate, Rename, and Delete. New starts a blank journey or a copy of Grand Teton, Sedona, or Catalina. The list is the only place to open a map. Each map is saved as its own JSON file in `tools/svg-map/maps/`, so the list survives a browser change, a different port, or cleared site data, and the files can be committed. The browser keeps a copy of unsaved edits until the file write finishes. Maps already stored only in the browser are copied into that folder the next time the tool opens. Deleting a map deletes its file. Each map keeps its own name, journal page, static or animated setting, and last edited time.
2. Add places by clicking the circle, searching, or pasting `Name, latitude, longitude`.
3. Rename a place, set its label side, mark it as a stop or a landmark, drag the handle to change travel order, or delete it.
4. Edit the title, dates, metrics, and badge.
5. Use the dials for zoom and position, contour detail and strength, land and water tone, dot and label size, route, locator show and zoom, card, badge, theme, and animation. Locator zoom starts zoomed out. Zooming in stays centered on the map area and keeps the marker visible. The locator setting is saved with the map and used in preview, download, copy, and journal export. Zoom and pan reload contours for the new frame. Road legs follow the current stops and stay put when the frame changes.
6. Play or replay the route. Static preview stays available. If a drive leg has no road path, the status line says so and Retry roads appears.
7. Pick a journal and export. Wait until contours and roads finish loading. The dev server writes light and dark SVGs, the animated pair when the map is animated, and `journey.json`, into `public/maps/<year>/<slug>/<map-id>/`. Two maps for the same journal page get separate folders. Saved maps keep the road legs so a reopen does not need the live road service. Older map JSON files still open. It asks before overwriting that map’s folder. Copy the Vue or React snippet onto the journal page yourself, directly below the hero image. The snippet follows the site `body[dark-mode]` toggle and the map’s static or animated setting. Both images use the map title as alt text.

Download and copy still write a standalone SVG. An animated SVG uses CSS and SMIL only, so it can play inside an `<img>`. If the viewer prefers reduced motion, the file shows the finished map.

`npm run render-sample` still checks the sample drawings, including contour coverage of the visible circle on land and that the Grand Teton road route does not cross Jackson Lake.

## Notes

Journey maps use the site palette. Light and dark files embed a JetBrains Mono subset so the type draws when the SVG is used as an image. The site face `SFM` is Apple SF Mono, and that license does not allow embedding it here.

DialKit supplies the dial panel. It is MIT licensed and runs here through its plain JavaScript adapter, so the map renderer stays framework-free.
