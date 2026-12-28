/** Where a workout went. Kept on this device only; see workout-details.ts. */

/** Latitude, longitude, seconds into the workout */
export type RoutePoint = [number, number, number];
/** One list of points per stretch. A new one starts after a pause, or when GPS was off for a while */
export type Route = RoutePoint[][];

export interface Split {
  km: number;
  /** Less than 1 for the last bit */
  distanceKm: number;
  seconds: number;
}

const rad = (deg: number) => (deg * Math.PI) / 180;

export const metresBetween = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
  const h = Math.sin(rad(lat2 - lat1) / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(h));
};

/** Time taken for each kilometre, pauses left out. */
export const computeSplits = (route: Route): Split[] => {
  const splits: Split[] = [];
  let metres = 0; // in this kilometre
  let seconds = 0;
  const close = (distanceKm: number) => {
    splits.push({ km: splits.length + 1, distanceKm, seconds: Math.round(seconds) });
    metres = 0;
    seconds = 0;
  };
  for (const stretch of route) {
    for (let i = 1; i < stretch.length; i++) {
      const [a, b] = [stretch[i - 1], stretch[i]];
      let length = metresBetween(a[0], a[1], b[0], b[1]);
      let time = b[2] - a[2];
      while (length > 0 && metres + length >= 1000) {
        const share = (1000 - metres) / length;
        seconds += time * share;
        time *= 1 - share;
        length *= 1 - share;
        close(1);
      }
      metres += length;
      seconds += time;
    }
  }
  if (metres >= 50) close(metres / 1000);
  return splits;
};

/** Drops points that don't change the shape by more than `tolerance` metres (Douglas-Peucker). */
export const simplify = (points: RoutePoint[], tolerance = 4): RoutePoint[] => {
  if (points.length < 3) return points;
  const mPerLon = 111_320 * Math.cos(rad(points[0][0]));
  const xy = points.map(([lat, lon]) => [lon * mPerLon, lat * 110_574]);
  const keep = new Set([0, points.length - 1]);
  const todo = [[0, points.length - 1]];
  while (todo.length > 0) {
    const [from, to] = todo.pop();
    const [ax, ay] = xy[from];
    const [dx, dy] = [xy[to][0] - ax, xy[to][1] - ay];
    const lengthSq = dx * dx + dy * dy;
    let worst = tolerance;
    let at = -1;
    for (let i = from + 1; i < to; i++) {
      const t = lengthSq ? Math.max(0, Math.min(1, ((xy[i][0] - ax) * dx + (xy[i][1] - ay) * dy) / lengthSq)) : 0;
      const off = Math.hypot(xy[i][0] - ax - t * dx, xy[i][1] - ay - t * dy);
      if (off > worst) [worst, at] = [off, i];
    }
    if (at > 0) {
      keep.add(at);
      todo.push([from, at], [at, to]);
    }
  }
  return points.filter((_, i) => keep.has(i));
};

/**
 * Phones stop GPS while their screen is off, so between two such points we only know
 * the ends. Found before simplifying, which also leaves points far apart.
 */
const splitAtGaps = (stretch: RoutePoint[]): Route => {
  const parts: Route = [[]];
  stretch.forEach((point, i) => {
    const last = stretch[i - 1];
    if (last && point[2] - last[2] > 60 && metresBetween(last[0], last[1], point[0], point[1]) > 100) parts.push([]);
    parts.at(-1).push(point);
  });
  return parts;
};

/** Ready to store: single stray points gone, shape kept, about 1 m of precision. */
export const tidyRoute = (route: Route): Route =>
  route
    .filter((stretch) => stretch.length > 1)
    .flatMap(splitAtGaps)
    .map((stretch) => simplify(stretch).map(([lat, lon, s]) => [Number(lat.toFixed(5)), Number(lon.toFixed(5)), Math.round(s)]));

/** Opens in Strava, Garmin Connect, Google Earth and most other fitness apps. */
export const toGpx = (route: Route, name: string, startedAt: number): string => {
  const safeName = name.replace(/[<>&'"]/g, "");
  const stretches = route.map((stretch) =>
    `<trkseg>${stretch.map(([lat, lon, s]) => `<trkpt lat="${lat}" lon="${lon}"><time>${new Date(startedAt + s * 1000).toISOString()}</time></trkpt>`).join("")}</trkseg>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="LeanTrack" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>${safeName}</name>${stretches.join("")}</trk></gpx>`;
};
