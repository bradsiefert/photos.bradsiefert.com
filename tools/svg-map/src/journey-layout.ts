type Box = {
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

type Circle = {
  cx: number;
  cy: number;
  r: number;
};

export function journeyLayoutIssues(svg: string): string[] {
  const issues: string[] = [];
  const view = svg.match(/viewBox="0 0 ([0-9.]+) ([0-9.]+)"/);
  const width = view ? Number(view[1]) : 0;
  const height = view ? Number(view[2]) : 0;
  const map = circleFrom(svg, "journey-map-disk");
  const locator = locatorCircle(svg);
  const card = cardRect(svg);
  if (!map) issues.push("map circle is missing");
  if (!locator) issues.push("locator is missing");
  if (!card) issues.push("card is missing");
  if (locator && card && circleHitsRect(locator, card)) issues.push("locator is covered by the card");
  if (locator && (locator.cx - locator.r < 0 || locator.cy - locator.r < 0 || locator.cx + locator.r > width || locator.cy + locator.r > height)) {
    issues.push("locator is outside the canvas");
  }
  const pin = svg.match(/<circle class="journey-locator-pin"[^>]* r="([^"]+)"/);
  if (pin && Number(pin[1]) > 4) issues.push("locator dot is too large");
  if (svg.includes('data-coast="ocean"')) {
    const disk = svg.match(/<circle class="journey-map-disk"[^>]* fill="([^"]+)"/);
    const fill = disk?.[1] ?? "";
    if (!fill.includes("--map-water") && !fill.includes("--journey-water") && !fill.includes("#d7e0e6") && !fill.includes("#10141a")) {
      issues.push("coastal frame leaves non-land as land fill");
    }
    const oceanCss = svg.match(/\.journey-ocean \{([^}]*)\}/)?.[1] ?? "";
    if (/<path class="journey-ocean"[^>]*\sstroke=/.test(svg) || (oceanCss.includes("stroke:") && !oceanCss.includes("stroke: none"))) {
      issues.push("ocean outline follows a data-extent edge");
    }
    if (!svg.includes('class="journey-ocean"') && !svg.includes('class="journey-land"')) {
      issues.push("coastal frame is missing ocean or land");
    }
    const corners = svg.match(/data-corner-water="([01]{4})"/)?.[1] ?? "";
    if (corners !== "1111") issues.push("coastal corner region is not water");
  }

  const labels = labelBoxes(svg);
  const dots = markCircles(svg);
  const route = routePoints(svg);
  for (const label of labels) {
    if (map && !boxInsideCircle(label, map, 8)) issues.push(`label outside the frame: ${label.name}`);
    if (dots.some((dot) => boxHitsCircle(label, dot))) issues.push(`label overlaps a dot: ${label.name}`);
    if (labelNearerOtherDot(label, dots)) issues.push(`label is nearer another dot: ${label.name}`);
    if (route.some((point) => pointInBox(point, label, 6))) issues.push(`label overlaps the route: ${label.name}`);
  }
  for (let i = 0; i < labels.length; i++) {
    for (let j = i + 1; j < labels.length; j++) {
      if (boxesOverlap(labels[i], labels[j])) {
        issues.push(`labels overlap: ${labels[i].name} / ${labels[j].name}`);
      }
    }
  }
  if (locator) {
    for (const dot of dots) {
      if (circlesOverlap(locator, dot)) issues.push("locator overlaps a dot");
    }
    for (const label of labels) {
      if (boxHitsCircle(label, locator)) issues.push(`locator overlaps a label: ${label.name}`);
    }
    if (svg.includes('data-coast="ocean"') && landHitsCircle(svg, locator, "journey-land")) {
      issues.push("locator overlaps the landmass");
    }
    if (!svg.includes('data-coast="ocean"') && landHitsCircle(svg, locator, "journey-park")) {
      issues.push("locator overlaps the landmass");
    }
  }
  if (card) {
    for (const dot of dots) {
      if (circleHitsRect(dot, card)) issues.push("card overlaps a dot");
    }
    for (const label of labels) {
      if (boxesOverlap(label, card)) issues.push(`card overlaps a label: ${label.name}`);
    }
    if (svg.includes('data-coast="ocean"') && landHitsRect(svg, card, "journey-land")) {
      issues.push("card overlaps the landmass");
    }
  }
  if (map && svg.includes('data-coast="ocean"') && landOutsideMargin(svg, map, 16)) {
    issues.push("landmass lacks a margin inside the circle");
  }
  return issues;
}

export function journeyContourCoverageIssues(svg: string): string[] {
  const issues: string[] = [];
  const map = circleFrom(svg, "journey-map-disk");
  if (!map) return ["map circle is missing"];
  const points = contourPoints(svg).filter(([x, y]) => {
    const dx = x - map.cx;
    const dy = y - map.cy;
    return dx * dx + dy * dy <= map.r * map.r;
  });
  if (points.length < 24) {
    issues.push("contours do not cover the visible circle");
    return issues;
  }
  if (svg.includes('data-coast="ocean"')) {
    const land = landBounds(svg);
    if (!land) {
      issues.push("coastal land is missing");
      return issues;
    }
    const left = Math.min(...points.map((point) => point[0]));
    const right = Math.max(...points.map((point) => point[0]));
    const top = Math.min(...points.map((point) => point[1]));
    const bottom = Math.max(...points.map((point) => point[1]));
    if (left > land.west + 28 || right < land.east - 28 || top > land.south + 28 || bottom < land.north - 28) {
      issues.push("contours do not cover the land inside the circle");
    }
    return issues;
  }
  const margin = 36;
  const left = Math.min(...points.map((point) => point[0]));
  const right = Math.max(...points.map((point) => point[0]));
  const top = Math.min(...points.map((point) => point[1]));
  const bottom = Math.max(...points.map((point) => point[1]));
  if (left > map.cx - map.r + margin) issues.push("contours stop short of the left edge");
  if (right < map.cx + map.r - margin) issues.push("contours stop short of the right edge");
  if (top > map.cy - map.r + margin) issues.push("contours stop short of the top edge");
  if (bottom < map.cy + map.r - margin) issues.push("contours stop short of the bottom edge");
  return issues;
}

function contourPoints(svg: string): Array<[number, number]> {
  const points: Array<[number, number]> = [];
  for (const match of svg.matchAll(/<path class="journey-contour" d="([^"]*)"/g)) {
    for (const point of match[1].matchAll(/[ML](-?[0-9.]+) (-?[0-9.]+)/g)) {
      points.push([Number(point[1]), Number(point[2])]);
    }
  }
  return points;
}

function landBounds(svg: string): { west: number; east: number; south: number; north: number } | null {
  const path = svg.match(/<path class="journey-land" d="([^"]*)"/)?.[1];
  if (!path) return null;
  const points = [...path.matchAll(/[ML](-?[0-9.]+)[ ,](-?[0-9.]+)/g)].map((match) => [Number(match[1]), Number(match[2])] as [number, number]);
  if (points.length === 0) return null;
  return {
    west: Math.min(...points.map((point) => point[0])),
    east: Math.max(...points.map((point) => point[0])),
    south: Math.min(...points.map((point) => point[1])),
    north: Math.max(...points.map((point) => point[1])),
  };
}

function circleFrom(svg: string, className: string): Circle | null {
  const match = svg.match(new RegExp(`<circle class="${className}" cx="([^"]+)" cy="([^"]+)" r="([^"]+)"`));
  if (!match) return null;
  return { cx: Number(match[1]), cy: Number(match[2]), r: Number(match[3]) };
}

function locatorCircle(svg: string): Circle | null {
  const match = svg.match(/<g class="journey-locator" data-cx="([^"]+)" data-cy="([^"]+)" data-r="([^"]+)"/);
  if (!match) return null;
  return { cx: Number(match[1]), cy: Number(match[2]), r: Number(match[3]) };
}

function cardRect(svg: string): Box | null {
  const match = svg.match(/<rect class="journey-card-surface" x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/);
  if (!match) return null;
  return { name: "card", x: Number(match[1]), y: Number(match[2]), width: Number(match[3]), height: Number(match[4]) };
}

function labelBoxes(svg: string): Box[] {
  const boxes: Box[] = [];
  for (const match of svg.matchAll(/<text class="journey-label"([^>]*)>([^<]*)<\/text>/g)) {
    const attrs = match[1];
    const name = match[2];
    const x = Number(attrs.match(/\bx="([^"]+)"/)?.[1]);
    const y = Number(attrs.match(/\by="([^"]+)"/)?.[1]);
    const fontSize = Number(attrs.match(/font-size="([^"]+)"/)?.[1] ?? 28);
    const anchor = attrs.match(/text-anchor="([^"]+)"/)?.[1] ?? "start";
    const baseline = attrs.match(/dominant-baseline="([^"]+)"/)?.[1] ?? "middle";
    const width = Math.max(fontSize, name.length * fontSize * 0.58);
    const height = fontSize * 1.15;
    let left = x;
    if (anchor === "end") left -= width;
    if (anchor === "middle") left -= width / 2;
    let top = y - height / 2;
    if (baseline === "auto") top = y - height;
    if (baseline === "hanging") top = y;
    boxes.push({ name, x: left, y: top, width, height });
  }
  return boxes;
}

function markCircles(svg: string): Circle[] {
  const circles: Circle[] = [];
  for (const match of svg.matchAll(/<g class="journey-(?:stop|landmark)"[\s\S]*?<circle cx="([^"]+)" cy="([^"]+)" r="([^"]+)"/g)) {
    circles.push({ cx: Number(match[1]), cy: Number(match[2]), r: Number(match[3]) });
  }
  return circles;
}

function routePoints(svg: string): Array<[number, number]> {
  const points: Array<[number, number]> = [];
  for (const match of svg.matchAll(/<path class="journey-route"[^>]* d="([^"]+)"/g)) {
    const nums = [...match[1].matchAll(/-?\d+(?:\.\d+)?/g)].map((item) => Number(item[0]));
    for (let i = 0; i + 1 < nums.length; i += 2) points.push([nums[i], nums[i + 1]]);
  }
  return points;
}

function boxInsideCircle(box: Box, circle: Circle, inset: number): boolean {
  const corners: Array<[number, number]> = [
    [box.x, box.y],
    [box.x + box.width, box.y],
    [box.x, box.y + box.height],
    [box.x + box.width, box.y + box.height],
  ];
  const limit = (circle.r - inset) * (circle.r - inset);
  return corners.every(([x, y]) => {
    const dx = x - circle.cx;
    const dy = y - circle.cy;
    return dx * dx + dy * dy <= limit;
  });
}

function boxHitsCircle(box: Box, circle: Circle): boolean {
  const nearestX = Math.max(box.x, Math.min(circle.cx, box.x + box.width));
  const nearestY = Math.max(box.y, Math.min(circle.cy, box.y + box.height));
  const dx = circle.cx - nearestX;
  const dy = circle.cy - nearestY;
  return dx * dx + dy * dy < (circle.r + 3) * (circle.r + 3);
}

function boxesOverlap(a: Box, b: Box): boolean {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

function pointInBox(point: [number, number], box: Box, pad: number): boolean {
  return point[0] >= box.x - pad && point[0] <= box.x + box.width + pad && point[1] >= box.y - pad && point[1] <= box.y + box.height + pad;
}

function circlesOverlap(a: Circle, b: Circle): boolean {
  const dx = a.cx - b.cx;
  const dy = a.cy - b.cy;
  return dx * dx + dy * dy < (a.r + b.r) * (a.r + b.r);
}

function labelNearerOtherDot(label: Box, dots: Circle[]): boolean {
  if (dots.length < 2) return false;
  const cx = label.x + label.width / 2;
  const cy = label.y + label.height / 2;
  const distances = dots.map((dot) => Math.hypot(cx - dot.cx, cy - dot.cy)).sort((a, b) => a - b);
  return distances[1] - distances[0] < 8;
}

function landOutsideMargin(svg: string, circle: Circle, margin: number): boolean {
  const limit = (circle.r - margin) * (circle.r - margin);
  for (const match of svg.matchAll(/<path class="journey-land" d="([^"]+)"/g)) {
    const nums = [...match[1].matchAll(/-?\d+(?:\.\d+)?/g)].map((item) => Number(item[0]));
    for (let i = 0; i + 1 < nums.length; i += 2) {
      const dx = nums[i] - circle.cx;
      const dy = nums[i + 1] - circle.cy;
      if (dx * dx + dy * dy > limit) return true;
    }
  }
  return false;
}

function landHitsCircle(svg: string, circle: Circle, className: string): boolean {
  for (const match of svg.matchAll(new RegExp(`<path class="${className}" d="([^"]+)"`, "g"))) {
    const nums = [...match[1].matchAll(/-?\d+(?:\.\d+)?/g)].map((item) => Number(item[0]));
    for (let i = 0; i + 1 < nums.length; i += 2) {
      const dx = nums[i] - circle.cx;
      const dy = nums[i + 1] - circle.cy;
      if (dx * dx + dy * dy < circle.r * circle.r) return true;
    }
  }
  return false;
}

function landHitsRect(svg: string, rect: Box, className: string): boolean {
  for (const match of svg.matchAll(new RegExp(`<path class="${className}" d="([^"]+)"`, "g"))) {
    const nums = [...match[1].matchAll(/-?\d+(?:\.\d+)?/g)].map((item) => Number(item[0]));
    for (let i = 0; i + 1 < nums.length; i += 2) {
      if (pointInBox([nums[i], nums[i + 1]], rect, 0)) return true;
    }
  }
  return false;
}

function circleHitsRect(circle: Circle, rect: Box): boolean {
  const nearestX = Math.max(rect.x, Math.min(circle.cx, rect.x + rect.width));
  const nearestY = Math.max(rect.y, Math.min(circle.cy, rect.y + rect.height));
  const dx = circle.cx - nearestX;
  const dy = circle.cy - nearestY;
  return dx * dx + dy * dy < circle.r * circle.r;
}
