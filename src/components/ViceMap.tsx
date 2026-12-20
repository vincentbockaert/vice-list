import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  CheckCircle2,
  Crosshair,
  Edit3,
  Loader2,
  MapPin,
  Navigation,
  Route,
  Search,
} from 'lucide-react';
import type { Task, TaskLocation } from '../types/vice';
import { useVice } from '../store/ViceContext';
import {
  computeRouteDistanceKm,
  kmToMiles,
  searchAddress,
  type GeocodingResult,
} from '../utils/geo';
import { getTodayISO } from '../data/seedData';
import { WantedStars } from './WantedStars';
import { formatAppreciationMessage } from '../utils/reputation';

interface ViceMapProps {
  focusedTaskId?: string | null;
  onEditTask: (task: Task) => void;
  onCreateTaskAtLocation: (loc: TaskLocation) => void;
}

const BLIP_GLYPHS: Record<string, string> = {
  star: '★',
  dollar: '$',
  home: '⌂',
  briefcase: '▣',
  heart: '♥',
  car: '◈',
  target: '◎',
};

export const ViceMap: React.FC<ViceMapProps> = ({
  focusedTaskId,
  onEditTask,
  onCreateTaskAtLocation,
}) => {
  const { state, toggleTaskComplete } = useVice();
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);

  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(
    focusedTaskId || null
  );
  const [showGpsRoute, setShowGpsRoute] = useState(true);
  const [dropMode, setDropMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<GeocodingResult[]>([]);
  const [searching, setSearching] = useState(false);

  const dropModeRef = useRef(dropMode);
  dropModeRef.current = dropMode;

  const locatedTasks = useMemo(
    () =>
      state.tasks
        .filter((t) => !t.completed && Boolean(t.location))
        .sort((a, b) => a.priority - b.priority),
    [state.tasks]
  );

  const selectedTask = useMemo(
    () => state.tasks.find((t) => t.id === selectedTaskId) || null,
    [state.tasks, selectedTaskId]
  );

  const routeDistanceKm = useMemo(() => {
    const pts = locatedTasks
      .map((t) => t.location)
      .filter((l): l is TaskLocation => Boolean(l));
    return computeRouteDistanceKm(pts);
  }, [locatedTasks]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const firstLoc = locatedTasks[0]?.location;
    const center: [number, number] = firstLoc
      ? [firstLoc.lat, firstLoc.lng]
      : [25.7743, -80.1937];

    const map = L.map(mapContainerRef.current, {
      center,
      zoom: 12,
      zoomControl: false,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      className: 'vice-map-tiles',
      maxZoom: 19,
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    routeLayerRef.current = L.layerGroup().addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (!dropModeRef.current) return;
      const { lat, lng } = e.latlng;
      setDropMode(false);
      onCreateTaskAtLocation({
        name: `Waypoint (${lat.toFixed(3)}, ${lng.toFixed(3)})`,
        address: `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
        lat,
        lng,
        blipIcon: 'target',
      });
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
      routeLayerRef.current = null;
    };
  }, []);

  // Render mission blips & GPS polyline whenever tasks or toggle change
  useEffect(() => {
    const map = mapRef.current;
    const markersLayer = markersLayerRef.current;
    const routeLayer = routeLayerRef.current;
    if (!map || !markersLayer || !routeLayer) return;

    markersLayer.clearLayers();
    routeLayer.clearLayers();

    const today = getTodayISO();

    // Draw glowing neon GPS route line
    if (showGpsRoute && locatedTasks.length >= 2) {
      const coords = locatedTasks
        .map((t) => t.location)
        .filter((l): l is TaskLocation => Boolean(l))
        .map((l) => [l.lat, l.lng] as [number, number]);

      // Outer magenta glow
      L.polyline(coords, {
        color: '#ff2e93',
        weight: 8,
        opacity: 0.25,
        lineJoin: 'round',
      }).addTo(routeLayer);

      // Crisp animated-feel inner neon line
      L.polyline(coords, {
        color: '#ff2e93',
        weight: 3.5,
        opacity: 0.95,
        dashArray: '10 6',
        lineJoin: 'round',
      }).addTo(routeLayer);
    }

    // Draw custom GTA mission blips
    locatedTasks.forEach((task, idx) => {
      if (!task.location) return;
      const op = state.operations.find((o) => o.id === task.operationId);
      const color = op?.color || '#ff2e93';
      const isUrgent = task.priority === 1 || (task.dueDate && task.dueDate <= today);
      const isSelected = task.id === selectedTaskId;
      const glyph = BLIP_GLYPHS[task.location.blipIcon] || '★';

      const icon = L.divIcon({
        className: 'vice-custom-blip',
        iconSize: [38, 38],
        iconAnchor: [19, 19],
        html: `
          <div style="position:relative;width:38px;height:38px;display:flex;align-items:center;justify-content:center;cursor:pointer;">
            ${isUrgent || isSelected
            ? `<span class="animate-blip-pulse" style="position:absolute;inset:2px;border-radius:9999px;border:2px solid ${color};"></span>`
            : ''
          }
            <div style="
              width:${isSelected ? 34 : 30}px;
              height:${isSelected ? 34 : 30}px;
              border-radius:9999px;
              background:#0b0714;
              border:2.5px solid ${color};
              box-shadow:0 0 ${isSelected ? 20 : 12}px ${color};
              display:flex;
              align-items:center;
              justify-content:center;
              color:${color};
              font-weight:700;
              font-size:14px;
              transition:all 150ms ease;
            ">${glyph}</div>
            <span style="
              position:absolute;
              top:-4px;
              right:-4px;
              width:16px;
              height:16px;
              border-radius:9999px;
              background:#f5c542;
              color:#0b0714;
              font-family:'JetBrains Mono',monospace;
              font-size:10px;
              font-weight:800;
              display:flex;
              align-items:center;
              justify-content:center;
            ">${idx + 1}</span>
          </div>
        `,
      });

      const marker = L.marker([task.location.lat, task.location.lng], { icon });
      marker.on('click', () => {
        setSelectedTaskId(task.id);
        map.flyTo([task.location!.lat, task.location!.lng], Math.max(map.getZoom(), 14), {
          duration: 0.6,
        });
      });
      marker.addTo(markersLayer);
    });
  }, [locatedTasks, state.operations, showGpsRoute, selectedTaskId]);

  // Fly to focused task if navigated from TaskCard
  useEffect(() => {
    if (!focusedTaskId || !mapRef.current) return;
    const target = state.tasks.find((t) => t.id === focusedTaskId);
    if (target?.location) {
      setSelectedTaskId(target.id);
      mapRef.current.flyTo([target.location.lat, target.location.lng], 15, {
        duration: 0.7,
      });
    }
  }, [focusedTaskId, state.tasks]);

  const handleFitAll = () => {
    const map = mapRef.current;
    if (!map || locatedTasks.length === 0) return;
    const bounds = L.latLngBounds(
      locatedTasks
        .map((t) => t.location)
        .filter((l): l is TaskLocation => Boolean(l))
        .map((l) => [l.lat, l.lng] as [number, number])
    );
    map.fitBounds(bounds, { padding: [60, 60], maxZoom: 15 });
  };

  const handleMapSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearching(true);
    try {
      const res = await searchAddress(searchQuery);
      setSearchResults(res);
    } catch {
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const selectedContact = selectedTask?.contactId
    ? state.contacts.find((c) => c.id === selectedTask.contactId)
    : undefined;

  return (
    <div className="relative h-full w-full overflow-hidden">
      {/* Full-bleed Leaflet Map */}
      <div
        ref={mapContainerRef}
        className={`h-full w-full ${dropMode ? 'cursor-crosshair' : ''}`}
      />

      {/* Top-Left Tactical HUD Bar */}
      <div className="pointer-events-none absolute top-4 left-4 right-4 z-[500] flex flex-wrap items-start justify-between gap-3">
        {/* Search & Drop Controls */}
        <div className="pointer-events-auto flex flex-col gap-2 max-w-sm w-full">
          <form onSubmit={handleMapSearch} className="flex gap-1.5">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#00f0ff]" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Fly to any city or address..."
                className="w-full rounded-xl border border-[#00f0ff]/35 bg-[#0b0714]/90 py-2 pl-9 pr-3 text-xs text-white placeholder-[#8a7ca8] shadow-lg backdrop-blur-md focus:border-[#ff2e93] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={searching}
              className="rounded-xl border border-[#00f0ff]/40 bg-[#0b0714]/90 px-3 py-2 text-xs font-bold text-[#00f0ff] backdrop-blur-md hover:bg-[#00f0ff]/20"
            >
              {searching ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'GO'}
            </button>
          </form>

          {searchResults.length > 0 && (
            <div className="rounded-xl border border-[#ff2e93]/35 bg-[#130c21]/95 backdrop-blur-md divide-y divide-white/10 shadow-xl overflow-hidden">
              {searchResults.map((res, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-2 px-3 py-2 text-xs hover:bg-white/5"
                >
                  <button
                    onClick={() => {
                      mapRef.current?.flyTo([res.lat, res.lng], 14, { duration: 0.7 });
                      setSearchResults([]);
                    }}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="font-semibold text-white truncate">{res.shortName}</p>
                    <p className="text-[10px] text-[#8a7ca8] truncate">
                      {res.displayName}
                    </p>
                  </button>
                  <button
                    onClick={() => {
                      setSearchResults([]);
                      onCreateTaskAtLocation({
                        name: res.shortName,
                        address: res.displayName,
                        lat: res.lat,
                        lng: res.lng,
                        blipIcon: 'target',
                      });
                    }}
                    className="shrink-0 rounded bg-[#ff2e93] px-2 py-1 text-[10px] font-bold text-white"
                  >
                    + Mission
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right HUD Action Pills */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <button
            onClick={() => setDropMode((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold uppercase tracking-wider backdrop-blur-md transition-all ${dropMode
                ? 'border-[#ff2e93] bg-[#ff2e93] text-white shadow-[0_0_24px_rgba(255,46,147,0.6)]'
                : 'border-[#ff2e93]/40 bg-[#0b0714]/90 text-[#ff9cc9] hover:border-[#ff2e93]'
              }`}
          >
            <Crosshair className="h-3.5 w-3.5" />
            {dropMode ? 'Click Map to Drop Blip...' : 'Drop Mission Blip'}
          </button>

          <button
            onClick={() => setShowGpsRoute((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold uppercase tracking-wider backdrop-blur-md transition-all ${showGpsRoute
                ? 'border-[#00f0ff]/60 bg-[#00f0ff]/15 text-[#00f0ff]'
                : 'border-white/15 bg-[#0b0714]/90 text-[#9d8fb8]'
              }`}
          >
            <Route className="h-3.5 w-3.5" />
            GPS Route
          </button>

          <button
            onClick={handleFitAll}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#0b0714]/90 px-3 py-2 text-xs font-semibold text-white backdrop-blur-md hover:border-[#ffb830]/60"
            title="Fit all mission blips"
          >
            <Navigation className="h-3.5 w-3.5 text-[#ffb830]" />
            Fit Blips
          </button>
        </div>
      </div>

      {/* Bottom-Left GPS Telemetry & Mission Roster */}
      <div className="pointer-events-auto absolute bottom-5 left-4 z-[500] w-72 max-h-64 flex flex-col overflow-hidden rounded-xl border border-[#ff2e93]/35 bg-[#0d0818]/92 shadow-[0_14px_40px_rgba(0,0,0,0.8)] backdrop-blur-md">
        <div className="flex items-center justify-between border-b border-white/10 px-3.5 py-2.5">
          <span className="font-mono-hud text-[10px] font-bold uppercase tracking-[0.18em] text-[#00f0ff]">
            GPS WAYPOINTS ({locatedTasks.length})
          </span>
          {showGpsRoute && locatedTasks.length >= 2 && (
            <span className="font-mono-hud text-[10px] font-bold text-[#ffb830]">
              {routeDistanceKm.toFixed(1)} KM / {kmToMiles(routeDistanceKm).toFixed(1)} MI
            </span>
          )}
        </div>
        <div className="flex-1 overflow-y-auto divide-y divide-white/5">
          {locatedTasks.length === 0 ? (
            <p className="p-3.5 text-xs text-[#8a7ca8]">
              No active missions with locations. Click &ldquo;Drop Mission Blip&rdquo; to pin one!
            </p>
          ) : (
            locatedTasks.map((task, idx) => (
              <button
                key={task.id}
                onClick={() => {
                  setSelectedTaskId(task.id);
                  if (task.location) {
                    mapRef.current?.flyTo([task.location.lat, task.location.lng], 15, {
                      duration: 0.6,
                    });
                  }
                }}
                className={`flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs transition-colors ${selectedTaskId === task.id
                    ? 'bg-[#ff2e93]/20 text-white'
                    : 'text-[#d4c8eb] hover:bg-white/5'
                  }`}
              >
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#f5c542] font-mono-hud text-[10px] font-extrabold text-black">
                  {idx + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold truncate">{task.title}</p>
                  <p className="text-[10px] text-[#8a7ca8] truncate">
                    {task.location?.name}
                  </p>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Selected Mission Briefing Card (Bottom-Right above zoom) */}
      {selectedTask && selectedTask.location && (
        <div className="pointer-events-auto absolute bottom-5 right-14 z-[500] w-80 rounded-xl border border-[#ff2e93]/55 bg-[#130c21]/95 p-4 shadow-[0_18px_50px_rgba(0,0,0,0.85),0_0_24px_rgba(255,46,147,0.2)] backdrop-blur-md">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="font-mono-hud text-[10px] uppercase tracking-[0.2em] text-[#00f0ff]">
                MISSION BRIEFING
              </span>
              <h3 className="mt-0.5 font-gta text-2xl leading-tight tracking-wide text-white uppercase">
                {selectedTask.title}
              </h3>
            </div>
            <WantedStars priority={selectedTask.priority} size="sm" />
          </div>

          <div className="mt-2 flex items-center gap-1.5 text-xs text-[#00f0ff]">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{selectedTask.location.name}</span>
          </div>

          {selectedTask.notes && (
            <p className="mt-2 text-xs text-[#bfb4d6] line-clamp-2">
              {selectedTask.notes}
            </p>
          )}

          {selectedContact && (
            <p className="mt-2.5 rounded-lg border border-white/10 bg-[#0b0714]/80 px-2.5 py-1.5 text-xs font-medium text-[#f5c542]">
              ★{' '}
              {formatAppreciationMessage(
                selectedContact.name,
                selectedTask.customAppreciationText
              )}
            </p>
          )}

          <div className="mt-4 flex items-center gap-2">
            <button
              onClick={() => {
                toggleTaskComplete(selectedTask.id);
                setSelectedTaskId(null);
              }}
              className="bg-leonida-gradient flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold uppercase tracking-wider text-black"
            >
              <CheckCircle2 className="h-4 w-4 stroke-[2.5]" />
              Pass Mission
            </button>
            <button
              onClick={() => onEditTask(selectedTask)}
              className="rounded-lg border border-white/15 bg-white/5 p-2 text-[#d4c8eb] hover:text-white"
              title="Edit mission"
            >
              <Edit3 className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
