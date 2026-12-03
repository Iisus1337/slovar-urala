'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  clamp,
  makeProjection,
  MAP_FRAME,
  type Bounds,
  type MapPoint,
  type MapRegion,
} from '@/lib/mapTypes';

type View = { x: number; y: number; w: number; h: number };
type Placed = MapPoint & { x: number; y: number };
type RegionsFile = { bbox: [number, number, number, number]; regions: MapRegion[] };

const ZOOM_MAX = 24;
const ZOOM_STEP = 2;

const SECTION_COLORS: Record<string, string> = {
  География: '#1f5b7a',
  Природа: '#0d4a37',
  Культура: '#8a4a6b',
  Личности: '#a3612f',
  История: '#6b5b2a',
  Промышленность: '#4a5a5a',
};
const FALLBACK_COLOR = '#0d4a37';

const norm = (value: string) =>
  value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export default function MapClient({
  sections,
  count,
}: {
  sections: string[];
  count: number;
}) {
  const [points, setPoints] = useState<MapPoint[] | null>(null);
  const [regions, setRegions] = useState<MapRegion[]>([]);
  const [bbox, setBbox] = useState<Bounds | null>(null);
  const [failed, setFailed] = useState(false);

  const [query, setQuery] = useState('');
  const [sectionFilter, setSectionFilter] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [view, setView] = useState<View | null>(null);
  const [dragging, setDragging] = useState(false);
  const [unmarked, setUnmarked] = useState(false);

  const dragRef = useRef<{ px: number; py: number; view: View; scale: number } | null>(null);
  const initialized = useRef(false);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const latest = useRef<{
    view: View | null;
    zoom: number;
    size: { width: number; height: number };
  } | null>(null);

  // Колесо мыши приближает к точке под курсором: так плотные места разбираются быстрее.
  useEffect(() => {
    const node = svgRef.current;
    if (!node) return;
    const onWheel = (event: WheelEvent) => {
      const state = latest.current;
      const current = state?.view;
      if (!state || !current) return;
      event.preventDefault();
      const next = clamp(state.zoom * Math.exp(-event.deltaY * 0.0015), 1, ZOOM_MAX);
      if (Math.abs(next - state.zoom) < 0.001) return;
      const rect = node.getBoundingClientRect();
      const px = current.x + ((event.clientX - rect.left) / rect.width) * current.w;
      const py = current.y + ((event.clientY - rect.top) / rect.height) * current.h;
      const fx = clamp((px - current.x) / current.w, 0, 1);
      const fy = clamp((py - current.y) / current.h, 0, 1);
      const w = state.size.width / next;
      const h = state.size.height / next;
      setZoom(next);
      setView(
        next <= 1
          ? null
          : {
              x: clamp(px - fx * w, 0, state.size.width - w),
              y: clamp(py - fy * h, 0, state.size.height - h),
              w,
              h,
            },
      );
    };
    node.addEventListener('wheel', onWheel, { passive: false });
    return () => node.removeEventListener('wheel', onWheel);
  }, []);

  // Размеры меток и подписей задаём в экранных пикселях: для этого нужна
  // настоящая ширина канвы, а не ширина проекции.
  const [pxWidth, setPxWidth] = useState(0);

  useEffect(() => {
    const node = svgRef.current;
    if (!node) return;
    const update = () => setPxWidth(node.getBoundingClientRect().width);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let alive = true;
    Promise.all([
      fetch('/data/map-points.json').then((response) =>
        response.ok ? response.json() : Promise.reject(new Error(String(response.status))),
      ),
      fetch('/data/ural-regions.json')
        .then((response) => (response.ok ? response.json() : null))
        .catch(() => null),
    ])
      .then(([list, shapes]: [MapPoint[], RegionsFile | null]) => {
        if (!alive) return;
        setPoints(Array.isArray(list) ? list : []);
        if (shapes && Array.isArray(shapes.regions) && Array.isArray(shapes.bbox)) {
          setRegions(shapes.regions);
          setBbox({
            lngMin: shapes.bbox[0],
            latMin: shapes.bbox[1],
            lngMax: shapes.bbox[2],
            latMax: shapes.bbox[3],
          });
        }
      })
      .catch(() => {
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  const bounds: Bounds = useMemo(() => bbox ?? MAP_FRAME, [bbox]);

  const size = useMemo(() => {
    const midLat = (bounds.latMin + bounds.latMax) / 2;
    const k = Math.cos((midLat * Math.PI) / 180);
    const ratio = ((bounds.lngMax - bounds.lngMin) * k) / (bounds.latMax - bounds.latMin);
    return { width: Math.round(1000 * ratio), height: 1000 };
  }, [bounds]);

  const project = useMemo(
    () => makeProjection(bounds, size.width, size.height, 36).project,
    [bounds, size],
  );

  const fullView = useMemo(() => ({ x: 0, y: 0, w: size.width, h: size.height }), [size]);
  const activeView = view ?? fullView;
  const unit = activeView.w / (pxWidth || size.width);

  latest.current = { view, zoom, size };

  const placed = useMemo<Placed[]>(
    () =>
      (points ?? []).map((point) => {
        const [x, y] = project(point.lng, point.lat);
        return { ...point, x, y };
      }),
    [points, project],
  );

  const regionShapes = useMemo(
    () =>
      regions.map((region, index) => ({
        slug: region.slug,
        name: region.short,
        alt: index % 2 === 1,
        d: region.rings
          .map((ring) => {
            const path = ring.map(([lng, lat]) => {
              const [x, y] = project(lng, lat);
              return `${x.toFixed(1)},${y.toFixed(1)}`;
            });
            return `M${path.join('L')}Z`;
          })
          .join(''),
        label: project(region.label[0], region.label[1]),
      })),
    [regions, project],
  );

  const graticule = useMemo(() => {
    const step = zoom < 2.5 ? 2 : zoom < 6 ? 1 : zoom < 12 ? 0.5 : 0.25;
    const lines: { x1: number; y1: number; x2: number; y2: number }[] = [];
    for (let lng = Math.ceil(bounds.lngMin / step) * step; lng < bounds.lngMax; lng += step) {
      const [x] = project(lng, bounds.latMin);
      lines.push({ x1: x, y1: 0, x2: x, y2: size.height });
    }
    for (let lat = Math.ceil(bounds.latMin / step) * step; lat < bounds.latMax; lat += step) {
      const [, y] = project(bounds.lngMin, lat);
      lines.push({ x1: 0, y1: y, x2: size.width, y2: y });
    }
    return lines;
  }, [bounds, project, size, zoom]);

  const ridge = useMemo(() => {
    const dots: string[] = [];
    for (let lat = bounds.latMin + 1; lat <= bounds.latMax - 0.8; lat += 0.4) {
      const lng = 59.3 + Math.sin(lat * 1.3) * 0.5;
      const [x, y] = project(lng, lat);
      dots.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    }
    return dots.length > 2 ? `M${dots.join('L')}` : '';
  }, [bounds, project]);

  const ridgeLabel = useMemo(() => project(60.1, 59.1), [project]);

  const syncUrl = useCallback((slug: string | null) => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (slug) url.searchParams.set('slug', slug);
    else url.searchParams.delete('slug');
    window.history.replaceState(null, '', url);
  }, []);

  const zoomTo = useCallback(
    (level: number, center?: [number, number]) => {
      const safe = clamp(level, 1, ZOOM_MAX);
      setZoom(safe);
      if (safe <= 1) {
        setView(null);
        return;
      }
      const w = size.width / safe;
      const h = size.height / safe;
      const [cx, cy] = center ?? [size.width / 2, size.height / 2];
      setView({
        x: clamp(cx - w / 2, 0, size.width - w),
        y: clamp(cy - h / 2, 0, size.height - h),
        w,
        h,
      });
    },
    [size],
  );

  const select = useCallback(
    (slug: string) => {
      setSelected(slug);
      setUnmarked(false);
      const point = placed.find((item) => item.slug === slug);
      if (point && zoom < ZOOM_MAX) {
        zoomTo(Math.max(zoom, ZOOM_STEP), [point.x, point.y]);
      }
      syncUrl(slug);
    },
    [placed, zoom, zoomTo, syncUrl],
  );

  useEffect(() => {
    if (initialized.current || !points) return;
    initialized.current = true;
    const slug = new URLSearchParams(window.location.search).get('slug');
    if (!slug) return;
    const point = placed.find((item) => item.slug === slug);
    if (!point) {
      setUnmarked(true);
      return;
    }
    setSelected(slug);
    zoomTo(ZOOM_STEP, [point.x, point.y]);
  }, [points, placed, zoomTo]);

  const q = norm(query.trim());

  const visible = useMemo(
    () =>
      placed.filter((point) => {
        if (sectionFilter && point.sectionTitle !== sectionFilter) return false;
        if (!q) return true;
        return norm(`${point.title} ${point.subtitle ?? ''}`).includes(q);
      }),
    [placed, sectionFilter, q],
  );

  const sectionTitles = useMemo(
    () =>
      sections.filter((title) =>
        (points ?? []).some((point) => point.sectionTitle === title),
      ),
    [sections, points],
  );

  const selectedPoint = useMemo(
    () => placed.find((point) => point.slug === selected) ?? null,
    [placed, selected],
  );

  const onPointerDown = (event: React.PointerEvent<SVGSVGElement>) => {
    if (!view) return;
    const rect = event.currentTarget.getBoundingClientRect();
    dragRef.current = {
      px: event.clientX,
      py: event.clientY,
      view,
      scale: view.w / rect.width,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
  };

  const onPointerMove = (event: React.PointerEvent<SVGSVGElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    setView({
      ...drag.view,
      x: clamp(drag.view.x - (event.clientX - drag.px) * drag.scale, 0, size.width - drag.view.w),
      y: clamp(drag.view.y - (event.clientY - drag.py) * drag.scale, 0, size.height - drag.view.h),
    });
  };

  const endDrag = () => {
    dragRef.current = null;
    setDragging(false);
  };

  return (
    <div className="map">
      <div className="map__canvas">
        <svg
          ref={svgRef}
          viewBox={`${activeView.x.toFixed(2)} ${activeView.y.toFixed(2)} ${activeView.w.toFixed(2)} ${activeView.h.toFixed(2)}`}
          role="group"
          aria-label="Схематичная карта Урала со статьями словаря"
          className={dragging ? 'is-dragging' : undefined}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setSelected(null);
              syncUrl(null);
            }
          }}
        >
          <rect x={0} y={0} width={size.width} height={size.height} style={{ fill: 'var(--map-paper)' }} />

          <g aria-hidden>
            {graticule.map((line, index) => (
              <line
                key={index}
                className="map__graticule"
                vectorEffect="non-scaling-stroke"
                x1={line.x1}
                y1={line.y1}
                x2={line.x2}
                y2={line.y2}
              />
            ))}
          </g>

          <g aria-hidden>
            {regionShapes.map((region) => (
              <path
                key={region.slug}
                d={region.d}
                fillRule="evenodd"
                vectorEffect="non-scaling-stroke"
                className={region.alt ? 'map__region map__region--alt' : 'map__region'}
              />
            ))}
          </g>

          <g aria-hidden>
            {ridge && <path className="map__ridge" vectorEffect="non-scaling-stroke" d={ridge} />}
            {ridge && (
              <text
                className="map__ridge-label"
                x={ridgeLabel[0] + 14 * unit}
                y={ridgeLabel[1]}
                textAnchor="middle"
                style={{ fontSize: 11 * unit }}
                transform={`rotate(-78 ${ridgeLabel[0] + 14 * unit} ${ridgeLabel[1]})`}
              >
                Уральский хребет
              </text>
            )}
            {regionShapes.map((region) => (
              <text
                key={region.slug}
                className="map__region-label"
                x={region.label[0]}
                y={region.label[1]}
                textAnchor="middle"
                style={{ fontSize: 16 * unit }}
              >
                {region.name}
              </text>
            ))}
          </g>

          {visible.map((point) => {
            const isActive = point.slug === selected;
            const isHover = point.slug === hovered;
            const color = SECTION_COLORS[point.sectionTitle] ?? FALLBACK_COLOR;
            return (
              <g
                key={point.slug}
                className="map__marker"
                role="button"
                tabIndex={0}
                aria-label={`${point.title} — ${point.sectionTitle}`}
                onClick={(event) => {
                  event.stopPropagation();
                  select(point.slug);
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    select(point.slug);
                  }
                }}
                onMouseEnter={() => setHovered(point.slug)}
                onMouseLeave={() =>
                  setHovered((current) => (current === point.slug ? null : current))
                }
                onFocus={() => setHovered(point.slug)}
                onBlur={() => setHovered((current) => (current === point.slug ? null : current))}
              >
                <circle cx={point.x} cy={point.y} r={11 * unit} fill="transparent" />
                <circle
                  cx={point.x}
                  cy={point.y}
                  r={(isActive ? 9 : isHover ? 7 : 4) * unit}
                  fill={color}
                  fillOpacity={isActive || isHover ? 1 : 0.72}
                  stroke="#fdfbf6"
                  strokeWidth={1.5 * unit}
                />
                {isActive && (
                  <circle
                    cx={point.x}
                    cy={point.y}
                    r={14 * unit}
                    fill="none"
                    stroke={color}
                    strokeWidth={1.3 * unit}
                    strokeDasharray={`${3 * unit} ${3 * unit}`}
                  />
                )}
                {(isActive || isHover) && (
                  <text
                    className="map__marker-label"
                    x={point.x}
                    y={point.y - 20 * unit}
                    textAnchor="middle"
                    style={{ fontSize: 17 * unit, strokeWidth: 3.2 * unit }}
                  >
                    {point.title}
                  </text>
                )}
              </g>
            );
          })}

          <g
            aria-hidden
            transform={`translate(${activeView.x + activeView.w - 24 * unit} ${activeView.y + 34 * unit})`}
          >
            <path
              className="map__north-arrow"
              d={`M0 ${-12 * unit} L${7 * unit} ${6 * unit} L0 ${2 * unit} L${-7 * unit} ${6 * unit} Z`}
            />
            <text className="map__north" y={22 * unit} textAnchor="middle" style={{ fontSize: 11 * unit }}>
              С
            </text>
          </g>
        </svg>

        {!points && !failed && <div className="map__loading">Загрузка карты…</div>}

        <div className="map__zoom">
          <button type="button" onClick={() => zoomTo(zoom * ZOOM_STEP)} disabled={zoom >= ZOOM_MAX} aria-label="Приблизить карту">
            +
          </button>
          <button type="button" onClick={() => zoomTo(zoom / ZOOM_STEP)} disabled={zoom <= 1} aria-label="Отдалить карту">
            −
          </button>
          <button type="button" onClick={() => zoomTo(1)} disabled={!view} aria-label="Сбросить масштаб">
            ↺
          </button>
        </div>

        {selectedPoint && (
          <div className="map__card">
            <button
              type="button"
              className="map__card-close"
              onClick={() => {
                setSelected(null);
                syncUrl(null);
              }}
              aria-label="Закрыть карточку"
            >
              ×
            </button>
            <p className="map__card-badge">{selectedPoint.sectionTitle}</p>
            <p className="map__card-title">{selectedPoint.title}</p>
            {selectedPoint.subtitle && <p className="map__card-sub">{selectedPoint.subtitle}</p>}
            <Link className="map__card-link" href={`/${selectedPoint.slug}/`}>
              Открыть статью →
            </Link>
          </div>
        )}
      </div>

      <aside className="map__aside">
        <label className="map__search">
          <span className="visually-hidden">Найти статью на карте</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Найти слово на карте"
          />
        </label>

        {sectionTitles.length > 1 && (
          <div className="map__chips" role="group" aria-label="Фильтр по разделам">
            <button
              type="button"
              className={sectionFilter === '' ? 'map__chip map__chip--active' : 'map__chip'}
              onClick={() => setSectionFilter('')}
            >
              Все
            </button>
            {sectionTitles.map((title) => (
              <button
                key={title}
                type="button"
                className={sectionFilter === title ? 'map__chip map__chip--active' : 'map__chip'}
                onClick={() => setSectionFilter(sectionFilter === title ? '' : title)}
              >
                {title}
              </button>
            ))}
          </div>
        )}

        {failed ? (
          <p className="map__hint">Не удалось загрузить карту. Обновите страницу.</p>
        ) : !points ? (
          <p className="map__hint">Загрузка карты…</p>
        ) : (
          <p className="map__hint">
            {visible.length === points.length
              ? `На карте ${points.length} статей словаря.`
              : `Найдено статей: ${visible.length} из ${points.length}.`}
          </p>
        )}

        {!points && !failed && count > 0 && (
          <p className="map__hint">Всего статей на карте: {count}.</p>
        )}

        {unmarked && (
          <p className="map__hint">Эта статья не отмечена на карте: координат нет в словаре.</p>
        )}

        {points && q && visible.length === 0 && (
          <p className="map__hint">
            На карте нет статей с таким названием — искать по текстам всех статей можно в{' '}
            <Link href="/poisk/">поиске по словарю</Link>.
          </p>
        )}

        <ul className="map__list">
          {visible.slice(0, 100).map((point) => (
            <li key={point.slug}>
              <button
                type="button"
                className={point.slug === selected ? 'is-active' : undefined}
                onClick={() => select(point.slug)}
              >
                {point.title}
                <small>{point.sectionTitle}</small>
              </button>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
