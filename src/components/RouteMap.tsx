import { useEffect, useRef, useState } from "react";
import type { Route, RoutePoint } from "@/lib/route";
import { cn } from "@/lib/utils";

const TILE = 256;
const MAX_ZOOM = 17;
const MARGIN = 28;

/** Web Mercator: position on the world map, in pixels, at a zoom level. */
const project = ([lat, lon]: RoutePoint, zoom: number): [number, number] => {
  const size = TILE * 2 ** zoom;
  const sin = Math.sin((lat * Math.PI) / 180);
  return [((lon + 180) / 360) * size, (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size];
};

const bounds = (points: [number, number][]) => {
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
};

/**
 * The route over a street map. Streets come from OpenStreetMap, which is free but must
 * be credited, and must not be saved for offline use. Without internet the line still shows.
 */
export const RouteMap = ({ route, height = 240, className }: { route: Route; height?: number; className?: string }) => {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);

  const points = route.flat();
  if (points.length < 2) return null;

  let zoom = MAX_ZOOM;
  let area = bounds(points.map((p) => project(p, zoom)));
  while (zoom > 2 && (area.right - area.left > width - 2 * MARGIN || area.bottom - area.top > height - 2 * MARGIN)) {
    zoom--;
    area = bounds(points.map((p) => project(p, zoom)));
  }
  const left = (area.left + area.right - width) / 2;
  const top = (area.top + area.bottom - height) / 2;
  const at = (p: RoutePoint) => {
    const [x, y] = project(p, zoom);
    return [x - left, y - top];
  };

  const tiles: { key: string; x: number; y: number }[] = [];
  for (let x = Math.floor(left / TILE); width > 0 && x * TILE < left + width; x++) {
    for (let y = Math.floor(top / TILE); y * TILE < top + height; y++) {
      if (x >= 0 && y >= 0 && x < 2 ** zoom && y < 2 ** zoom) tiles.push({ key: `${zoom}/${x}/${y}`, x: x * TILE - left, y: y * TILE - top });
    }
  }

  const solid = route.map((stretch) => stretch.map((p, i) => `${i === 0 ? "M" : "L"}${at(p).join(" ")}`).join("")).join("");
  const gaps = route.slice(1).map((stretch, i) => `M${at(route[i].at(-1)).join(" ")}L${at(stretch[0]).join(" ")}`).join("");
  const [startX, startY] = at(points[0]);
  const [endX, endY] = at(points.at(-1));

  return (
    <div ref={box} className={cn("relative overflow-hidden bg-muted", className)} style={{ height }}>
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label="Map of your route" className="block">
          <g className="dark:brightness-75">
            {tiles.map(({ key, x, y }) => <image key={key} href={`https://tile.openstreetmap.org/${key}.png`} x={x} y={y} width={TILE} height={TILE} />)}
          </g>
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d={solid} stroke="white" strokeWidth={8} />
            <path d={solid} stroke="hsl(var(--primary))" strokeWidth={4.5} />
            {gaps && <path d={gaps} stroke="hsl(var(--primary))" strokeWidth={3} strokeDasharray="2 8" />}
          </g>
          <g stroke="white" strokeWidth={3}>
            <circle cx={startX} cy={startY} r={8} fill="hsl(var(--success))"><title>Start</title></circle>
            <circle cx={endX} cy={endY} r={8} fill="hsl(var(--secondary))"><title>Finish</title></circle>
          </g>
        </svg>
      )}
      <a
        href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener"
        className="absolute bottom-0 right-0 rounded-tl-md bg-white/85 px-1.5 py-0.5 text-[10px] text-black"
      >
        © OpenStreetMap contributors
      </a>
    </div>
  );
};

/** Names the two dots; the map alone would leave that to colour. */
export const RouteLegend = ({ route, className }: { route: Route; className?: string }) => (
  <div className={cn("flex flex-wrap gap-x-4 gap-y-1 text-xs", className)}>
    <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-success" /> Start</span>
    <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-secondary" /> Finish</span>
    {route.length > 1 && <span>Dotted: paused or screen off</span>}
  </div>
);
