# SVG map

A local tool that draws a flat locator: a cropped land or country shape, lakes, and the places you add. US frames also get thin contour lines from USGS 3DEP elevation, and a more detailed shoreline from USGS hydrography. It writes one SVG file.

The photography site does not run this app and does not read this folder. Download the SVG and add that file to a journal page when you want the map on the site.

## Install and run

From this directory:

```bash
npm install
npm run dev
```

Vite serves the authoring page at <http://localhost:5173/>.

Paste lines of `Name, latitude, longitude`, paste a GeoJSON set of points, or click the preview. The frame refits as the list changes. Download SVG saves a standalone file.

`npm run render-sample` draws the Grand Cayman sample and checks that the SVG contains the land shape, dots, and labels.
