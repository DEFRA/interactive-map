declare module 'polygon-splitter' {
  import type {
    Feature,
    LineString,
    MultiLineString,
    MultiPolygon,
    Polygon
  } from 'geojson'

  /**
   * Splits a polygon by a line. Returns the polygon given, unchanged, when the line doesn't cross it,
   * and otherwise a Feature whose MultiPolygon geometry holds the parts.
   */
  export default function polygonSplitter<
    P extends Polygon | MultiPolygon | Feature<Polygon | MultiPolygon>
  >(
    polygon: P,
    line: LineString | MultiLineString | Feature<LineString | MultiLineString>
  ): P | Feature<MultiPolygon>
}
