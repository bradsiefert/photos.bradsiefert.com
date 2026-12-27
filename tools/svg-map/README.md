# SVG map

A local tool that draws a flat locator: a cropped land or country shape, lakes, and the places you add. US frames also get thin contour lines from USGS 3DEP elevation, and a more detailed shoreline from USGS hydrography. Journey drive legs follow Census TIGER roads when a land route exists, and otherwise keep a simple curve. It writes one SVG file.

The photography site does not run this app and does not read this folder. Download the SVG and add that file to a journal page when you want the map on the site.

## Install and run

From this directory:

```bash
npm install
npm run dev
```

Vite serves the authoring page at <http://localhost:5173/>.

Paste lines of `Name, latitude, longitude`, paste a GeoJSON set of points, or click the preview. The frame refits as the list changes. Download SVG saves a standalone file.

Journey maps use a circular crop, a locator inset, and an info card. When the route is on, stops are numbered in location-list order. When the route is off, stops are clear unnumbered dots. A leg such as `drive` or `hike` is stored on the stop it arrives at. Landmarks are drawn without a stop number. Dates sit under the title. Other metrics form one row, and a missing or placeholder value is left out. Light and Dark SVG buttons write separate files. The Variables theme uses the site font name `SFM` and the site color variables so an inline SVG can follow the page. An SVG opened as an image cannot see `body[dark-mode]`. Light and dark files embed a JetBrains Mono subset so the type still draws when the SVG is used as an image. The site face `SFM` is Apple SF Mono, and that license does not allow embedding it in these files.

`npm run render-sample` draws the Grand Cayman sample and checks that the SVG contains the land shape, dots, and labels. It also checks that contour coordinates come from the elevation raster georeference, not from the request box, and that journey labels stay inside the circle without covering dots, the route, other labels, the locator, or the card. Coastal journey frames fill the circle with water, draw real land on top, leave clipped ocean edges unstroked, and keep each corner region as water.
