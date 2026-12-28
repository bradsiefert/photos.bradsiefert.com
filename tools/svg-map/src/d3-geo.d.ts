declare module "d3-geo" {
  export type GeoJSONLike = object;

  export interface GeoProjection {
    (point: [number, number]): [number, number] | null;
    invert(point: [number, number]): [number, number] | null;
    fitExtent(
      extent: [[number, number], [number, number]],
      object: GeoJSONLike,
    ): this;
    clipExtent(extent: [[number, number], [number, number]] | null): this;
    rotate(rotation: [number, number] | [number, number, number]): this;
    scale(): number;
    scale(scale: number): this;
    translate(): [number, number];
    translate(translate: [number, number]): this;
  }

  export interface GeoPath {
    (object: GeoJSONLike): string | null;
    digits(digits: number): this;
  }

  export function geoMercator(): GeoProjection;
  export function geoEquirectangular(): GeoProjection;
  export function geoPath(projection?: GeoProjection | null): GeoPath;
  export function geoBounds(
    object: GeoJSONLike,
  ): [[number, number], [number, number]];
  export function geoContains(object: GeoJSONLike, point: [number, number]): boolean;
  export function geoArea(object: GeoJSONLike): number;
}
