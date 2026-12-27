# Natural Earth terms

`land.geojson`, `lakes.geojson`, and `countries.geojson` are derived from Natural Earth 1:10,000,000 vectors:

- `ne_10m_land`, version 5.1.1
- `ne_10m_lakes`, version 5.0.0
- `ne_10m_admin_0_countries`, version 5.1.1

Source: [naturalearthdata.com](https://www.naturalearthdata.com/).

Natural Earth vector data is in the public domain. Tom Patterson, Nathaniel Vaughn Kelso, and the other contributors renounce all financial claim to the maps. You may use them for any purpose, including modifying them and publishing them. No permission is needed. Crediting the authors is unnecessary.

If you want a citation: Natural Earth. Free vector and raster map data @ naturalearthdata.com.

These copies were simplified once for this tool:

- Multipart shapes were exploded into separate polygons.
- A polygon whose longer side is under 1.5°, or that has fewer than 120 points, is kept at 0.0001° precision. That preserves small islands such as Grand Cayman.
- Larger polygons were simplified with the Douglas–Peucker algorithm at 0.012° and rounded to 0.001°.
- Rings that cross the antimeridian were left unchanged.

Country outlines use the same simplification. The renderer draws the country that holds the places, so a coast and a border both read as the edge of the gray shape.

US frames can also draw terrain and a finer shoreline. Elevation comes from the USGS 3D Elevation Program, requested for the visible frame from the National Map. The tool traces that elevation into thin contour lines. Shorelines and lakes come from the USGS National Hydrography Dataset, also requested for the visible frame. USGS 3DEP and NHD data are in the public domain. There are no map tiles and no place-name layers.

The journey locator uses Natural Earth 1:110m country and admin-1 state outlines, public domain, rounded to 0.01°. The Grand Teton park fill uses the National Park Service Land Resources Division boundary for unit GRTE, a U.S. government work. The skyline badge is an original drawing for this tool. It is not the NPS arrowhead. Drive legs can follow Census TIGER road lines, which are U.S. government work in the public domain.
