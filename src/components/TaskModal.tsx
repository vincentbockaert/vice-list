import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Briefcase,
  Car,
  Crosshair,
  DollarSign,
  GripVertical,
  Heart,
  Home,
  Loader2,
  MapPin,
  Plus,
  Repeat,
  Search,
  Star,
  Tag,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import type {
  BlipIconType,
  PriorityLevel,
  RecurrencePattern,
  Subtask,
  Task,
  TaskLocation,
} from '../types/vice';
import { useVice } from '../store/ViceContext';
import { WantedStars } from './WantedStars';
import { getOffsetDateISO, getTodayISO } from '../data/seedData';
import { searchAddress, type GeocodingResult } from '../utils/geo';
import { formatAppreciationMessage, STARTER_TAGS } from '../utils/reputation';
import { RECURRENCE_OPTIONS } from '../utils/recurrence';
import { soundEngine } from '../utils/soundEngine';
import { ViceAvatar } from './ViceAvatar';

interface TaskModalProps {
  existingTask?: Task | null;
  defaultOperationId?: string;
  initialLocation?: TaskLocation | null;
  onClose: () => void;
}

const BLIP_ICONS: { id: BlipIconType; label: string; Icon: React.FC<{ className?: string }> }[] = [
  { id: 'star', label: 'Star', Icon: Star },
  { id: 'briefcase', label: 'Work', Icon: Briefcase },
  { id: 'dollar', label: 'Hustle', Icon: DollarSign },
  { id: 'home', label: 'Home', Icon: Home },
  { id: 'heart', label: 'Life', Icon: Heart },
  { id: 'car', label: 'Ride', Icon: Car },
  { id: 'target', label: 'Target', Icon: Target },
];

export const TaskModal: React.FC<TaskModalProps> = ({
  existingTask,
  defaultOperationId = 'inbox',
  initialLocation = null,
  onClose,
}) => {
  const { state, addTask, updateTask } = useVice();

  const [title, setTitle] = useState(existingTask?.title || '');
  const [notes, setNotes] = useState(existingTask?.notes || '');
  const [dueDate, setDueDate] = useState(existingTask?.dueDate ?? getTodayISO());
  const [dueTime, setDueTime] = useState(existingTask?.dueTime || '');
  const [recurrence, setRecurrence] = useState<RecurrencePattern>(
    existingTask?.recurrence || 'none'
  );
  const [tags, setTags] = useState<string[]>(existingTask?.tags || []);
  const [customTag, setCustomTag] = useState('');
  const [dragSubtaskIdx, setDragSubtaskIdx] = useState<number | null>(null);
  const [priority, setPriority] = useState<PriorityLevel>(existingTask?.priority || 2);
  const [operationId, setOperationId] = useState(
    existingTask?.operationId || defaultOperationId
  );
  const [contactId, setContactId] = useState(existingTask?.contactId || '');
  const [customAppreciationText, setCustomAppreciationText] = useState(
    existingTask?.customAppreciationText || ''
  );
  const [subtasks, setSubtasks] = useState<Subtask[]>(existingTask?.subtasks || []);
  const [newSubtask, setNewSubtask] = useState('');

  // Location state
  const [location, setLocation] = useState<TaskLocation | undefined>(
    existingTask?.location || initialLocation || undefined
  );
  const [showLocationPicker, setShowLocationPicker] = useState(
    Boolean(existingTask?.location || initialLocation)
  );
  const [geoQuery, setGeoQuery] = useState('');
  const [geoResults, setGeoResults] = useState<GeocodingResult[]>([]);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  const miniMapContainerRef = useRef<HTMLDivElement | null>(null);
  const miniMapRef = useRef<L.Map | null>(null);
  const miniMarkerRef = useRef<L.CircleMarker | null>(null);

  // Initialize embedded mini-map when location picker is open
  useEffect(() => {
    if (!showLocationPicker || !miniMapContainerRef.current) return;
    if (miniMapRef.current) return;

    const initialCenter: [number, number] = location
      ? [location.lat, location.lng]
      : [25.7743, -80.1937]; // Miami / Vice City default

    const map = L.map(miniMapContainerRef.current, {
      center: initialCenter,
      zoom: 12,
      zoomControl: true,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      className: 'vice-map-tiles',
      maxZoom: 19,
    }).addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      const { lat, lng } = e.latlng;
      setLocation((prev) => ({
        name: prev?.name || `Pinned Drop (${lat.toFixed(3)}, ${lng.toFixed(3)})`,
        address: prev?.address || `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
        lat,
        lng,
        blipIcon: prev?.blipIcon || 'target',
      }));
    });

    miniMapRef.current = map;

    return () => {
      map.remove();
      miniMapRef.current = null;
      miniMarkerRef.current = null;
    };
  }, [showLocationPicker]);

  // Sync marker on mini-map
  useEffect(() => {
    const map = miniMapRef.current;
    if (!map) return;

    if (miniMarkerRef.current) {
      miniMarkerRef.current.remove();
      miniMarkerRef.current = null;
    }

    if (location) {
      const marker = L.circleMarker([location.lat, location.lng], {
        radius: 9,
        color: '#00f0ff',
        weight: 2.5,
        fillColor: '#ff2e93',
        fillOpacity: 0.9,
      }).addTo(map);
      miniMarkerRef.current = marker;
      map.panTo([location.lat, location.lng]);
    }
  }, [location?.lat, location?.lng, showLocationPicker]);

  const handleSearchAddress = async () => {
    if (!geoQuery.trim()) return;
    setGeoLoading(true);
    setGeoError(null);
    try {
      const results = await searchAddress(geoQuery);
      setGeoResults(results);
      if (results.length === 0) {
        setGeoError('No places found. You can click anywhere on the map to drop a blip.');
      }
    } catch {
      setGeoError('Address lookup unavailable right now — click directly on the map to drop a blip.');
    } finally {
      setGeoLoading(false);
    }
  };

  const handlePickGeoResult = (res: GeocodingResult) => {
    setLocation({
      name: res.shortName,
      address: res.displayName,
      lat: res.lat,
      lng: res.lng,
      blipIcon: location?.blipIcon || 'target',
    });
    setGeoResults([]);
    setGeoQuery(res.shortName);
    miniMapRef.current?.setView([res.lat, res.lng], 14);
  };

  const handleAddSubtask = () => {
    const trimmed = newSubtask.trim();
    if (!trimmed) return;
    setSubtasks((prev) => [
      ...prev,
      { id: `st-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, title: trimmed, done: false },
    ]);
    setNewSubtask('');
  };

  const selectedContact = state.contacts.find((c) => c.id === contactId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;

    const payload = {
      title: trimmed,
      notes: notes.trim() || undefined,
      dueDate: dueDate || undefined,
      dueTime: dueTime || undefined,
      recurrence,
      tags,
      priority,
      operationId,
      contactId: contactId || undefined,
      customAppreciationText: customAppreciationText.trim() || undefined,
      subtasks,
      location,
    };

    if (existingTask) {
      updateTask(existingTask.id, payload);
    } else {
      addTask(payload);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[1100] flex items-center justify-center bg-black/78 p-4 backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#ff2e93]/45 bg-[#130c21] shadow-[0_24px_80px_rgba(0,0,0,0.9),0_0_32px_rgba(255,46,147,0.18)]">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-white/10 bg-[#180f2b] px-6 py-4">
          <div>
            <span className="font-mono-hud text-[10px] uppercase tracking-[0.22em] text-[#00f0ff]">
              {existingTask ? 'EDIT MISSION BRIEFING' : 'NEW MISSION CONTRACT'}
            </span>
            <h2 className="font-gta text-2xl leading-none tracking-wider text-white uppercase">
              {existingTask ? 'Update Mission' : 'Launch New Mission'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#9d8fb8] hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Title & Notes */}
          <div className="space-y-3">
            <input
              autoFocus
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="What's the mission? (e.g. Finish slide deck, Pick up groceries...)"
              className="w-full rounded-xl border border-white/15 bg-[#0b0714] px-4 py-3 text-base font-semibold text-white placeholder-[#7c6e99] focus:border-[#ff2e93] focus:outline-none"
            />
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Mission briefing / notes (optional)..."
              className="w-full resize-none rounded-xl border border-white/10 bg-[#0b0714] px-4 py-2.5 text-xs text-[#d4c8eb] placeholder-[#7c6e99] focus:border-[#00f0ff]/60 focus:outline-none"
            />
          </div>

          {/* Priority (Wanted Stars) & Operation */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block font-mono-hud text-[10px] uppercase tracking-[0.18em] text-[#9d8fb8]">
                Wanted Level (Priority)
              </label>
              <WantedStars
                priority={priority}
                size="md"
                interactive
                onChange={(p) => {
                  setPriority(p);
                  soundEngine.playWantedTick(state.soundEnabled, 5 - p);
                }}
              />
            </div>

            <div>
              <label className="mb-1.5 block font-mono-hud text-[10px] uppercase tracking-[0.18em] text-[#9d8fb8]">
                Operation (Project)
              </label>
              <select
                value={operationId}
                onChange={(e) => setOperationId(e.target.value)}
                className="w-full rounded-lg border border-white/15 bg-[#0b0714] px-3 py-2 text-sm text-white focus:border-[#ff2e93] focus:outline-none"
              >
                <option value="inbox">Inbox</option>
                {state.operations.map((op) => (
                  <option key={op.id} value={op.id}>
                    {op.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Due Date & Quick Picks */}
          <div className="space-y-2">
            <label className="block font-mono-hud text-[10px] uppercase tracking-[0.18em] text-[#9d8fb8]">
              Deadline
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setDueDate(getTodayISO())}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                  dueDate === getTodayISO()
                    ? 'border-[#ff6b35] bg-[#ff6b35]/20 text-[#ffb830]'
                    : 'border-white/10 bg-[#0b0714] text-[#9d8fb8] hover:text-white'
                }`}
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setDueDate(getOffsetDateISO(1))}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                  dueDate === getOffsetDateISO(1)
                    ? 'border-[#ff6b35] bg-[#ff6b35]/20 text-[#ffb830]'
                    : 'border-white/10 bg-[#0b0714] text-[#9d8fb8] hover:text-white'
                }`}
              >
                Tomorrow
              </button>
              <button
                type="button"
                onClick={() => setDueDate('')}
                className="rounded-lg border border-white/10 bg-[#0b0714] px-2.5 py-1.5 text-xs text-[#9d8fb8] hover:text-white"
              >
                No Date
              </button>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="rounded-lg border border-white/15 bg-[#0b0714] px-2.5 py-1.5 text-xs text-white focus:border-[#00f0ff] focus:outline-none"
              />
              <input
                type="time"
                value={dueTime}
                onChange={(e) => setDueTime(e.target.value)}
                className="rounded-lg border border-white/15 bg-[#0b0714] px-2.5 py-1.5 text-xs text-white focus:border-[#00f0ff] focus:outline-none"
              />
              <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#a855f7]/35 bg-[#0b0714] px-2.5 py-1.5 text-xs text-[#d8b4fe]">
                <Repeat className="h-3.5 w-3.5 text-[#a855f7]" />
                <select
                  value={recurrence}
                  onChange={(e) =>
                    setRecurrence(e.target.value as RecurrencePattern)
                  }
                  className="bg-transparent text-xs text-white focus:outline-none cursor-pointer"
                >
                  {RECURRENCE_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id} className="bg-[#130c21]">
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Labels / Tags */}
          <div className="space-y-2">
            <label className="flex items-center gap-1.5 font-mono-hud text-[10px] uppercase tracking-[0.18em] text-[#9d8fb8]">
              <Tag className="h-3 w-3 text-[#ff2e93]" /> Labels / Tags
            </label>
            <div className="flex flex-wrap items-center gap-1.5">
              {Array.from(new Set([...STARTER_TAGS, ...tags])).map((tag) => {
                const active = tags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() =>
                      setTags((prev) =>
                        prev.includes(tag)
                          ? prev.filter((t) => t !== tag)
                          : [...prev, tag]
                      )
                    }
                    className={`rounded-md border px-2 py-1 font-mono-hud text-[11px] transition-colors ${
                      active
                        ? 'border-[#ff2e93] bg-[#ff2e93]/25 text-white'
                        : 'border-white/10 bg-[#0b0714] text-[#9d8fb8] hover:text-white'
                    }`}
                  >
                    #{tag}
                  </button>
                );
              })}
              <input
                value={customTag}
                onChange={(e) => setCustomTag(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    const cleaned = customTag
                      .trim()
                      .toLowerCase()
                      .replace(/^#/, '')
                      .replace(/\s+/g, '-');
                    if (cleaned && !tags.includes(cleaned)) {
                      setTags((prev) => [...prev, cleaned]);
                    }
                    setCustomTag('');
                  }
                }}
                placeholder="+ custom tag"
                className="w-28 rounded-md border border-white/10 bg-[#0b0714] px-2 py-1 font-mono-hud text-[11px] text-white placeholder-[#7c6e99] focus:border-[#00f0ff] focus:outline-none"
              />
            </div>
          </div>

          {/* "X will appreciate this" Contact Selector */}
          <div className="rounded-xl border border-[#ff2e93]/25 bg-[#180f2b]/70 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <label className="font-mono-hud text-[10px] font-bold uppercase tracking-[0.18em] text-[#ff2e93]">
                WHO WILL APPRECIATE THIS?
              </label>
              {selectedContact && (
                <span className="font-gta text-sm tracking-wider text-[#f5c542] uppercase">
                  &ldquo;
                  {formatAppreciationMessage(
                    selectedContact.name,
                    customAppreciationText
                  )}
                  &rdquo;
                </span>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setContactId('')}
                className={`rounded-lg border px-2.5 py-1.5 text-xs ${
                  !contactId
                    ? 'border-white/40 bg-white/15 text-white'
                    : 'border-white/10 bg-[#0b0714] text-[#9d8fb8]'
                }`}
              >
                Solo (None)
              </button>
              {state.contacts.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setContactId(c.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all ${
                    contactId === c.id
                      ? 'text-white shadow-md'
                      : 'border-white/10 bg-[#0b0714] text-[#bfb4d6] hover:border-white/30'
                  }`}
                  style={
                    contactId === c.id
                      ? {
                          borderColor: c.avatarColor,
                          backgroundColor: `${c.avatarColor}28`,
                        }
                      : undefined
                  }
                >
                  <ViceAvatar
                    avatarUrl={c.avatarUrl}
                    initials={c.initials}
                    avatarColor={c.avatarColor}
                    backdrop={c.avatarBackdrop}
                    artFilter={c.artFilter}
                    size="xs"
                  />
                  {c.name}
                </button>
              ))}
            </div>

            {contactId && (
              <input
                value={customAppreciationText}
                onChange={(e) => setCustomAppreciationText(e.target.value)}
                placeholder={`Optional custom HUD line (default: "${selectedContact?.name} will appreciate this.")`}
                className="w-full rounded-lg border border-white/10 bg-[#0b0714] px-3 py-1.5 text-xs text-white placeholder-[#7c6e99] focus:border-[#ff2e93] focus:outline-none"
              />
            )}
          </div>

          {/* Subtasks / Mission Objectives */}
          <div className="space-y-2">
            <label className="block font-mono-hud text-[10px] uppercase tracking-[0.18em] text-[#9d8fb8]">
              Mission Objectives (Subtasks)
            </label>
            <div className="flex gap-2">
              <input
                value={newSubtask}
                onChange={(e) => setNewSubtask(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSubtask();
                  }
                }}
                placeholder="Add an objective step..."
                className="flex-1 rounded-lg border border-white/10 bg-[#0b0714] px-3 py-1.5 text-xs text-white placeholder-[#7c6e99] focus:border-[#00f0ff] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddSubtask}
                className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-white hover:bg-white/10"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </div>
            {subtasks.length > 0 && (
              <div className="space-y-1.5 pt-1">
                {subtasks.map((st, idx) => (
                  <div
                    key={st.id}
                    draggable
                    onDragStart={() => setDragSubtaskIdx(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragSubtaskIdx === null || dragSubtaskIdx === idx) return;
                      setSubtasks((prev) => {
                        const copy = [...prev];
                        const [moved] = copy.splice(dragSubtaskIdx, 1);
                        copy.splice(idx, 0, moved);
                        return copy;
                      });
                      setDragSubtaskIdx(null);
                    }}
                    className="flex items-center justify-between rounded-lg border border-white/5 bg-[#0b0714]/70 px-3 py-1.5 text-xs text-[#d4c8eb]"
                  >
                    <span className="flex items-center gap-2">
                      <GripVertical className="h-3.5 w-3.5 cursor-grab text-[#6e608a]" />
                      {st.title}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setSubtasks((prev) => prev.filter((item) => item.id !== st.id))
                      }
                      className="text-[#8a7ca8] hover:text-[#ff2a55]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Location Blip Picker */}
          <div className="rounded-xl border border-[#00f0ff]/25 bg-[#0d0818] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[#00f0ff]" />
                <span className="font-mono-hud text-[11px] font-bold uppercase tracking-[0.16em] text-[#00f0ff]">
                  MAP LOCATION BLIP
                </span>
              </div>
              {showLocationPicker ? (
                <button
                  type="button"
                  onClick={() => {
                    setLocation(undefined);
                    setShowLocationPicker(false);
                  }}
                  className="text-xs text-[#ff6b8b] hover:underline"
                >
                  Remove Location
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowLocationPicker(true)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#00f0ff]/40 bg-[#00f0ff]/10 px-2.5 py-1 text-xs font-semibold text-[#00f0ff] hover:bg-[#00f0ff]/20"
                >
                  <Crosshair className="h-3.5 w-3.5" /> Pin on Map
                </button>
              )}
            </div>

            {showLocationPicker && (
              <div className="space-y-3">
                {/* Address Search */}
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#8a7ca8]" />
                    <input
                      value={geoQuery}
                      onChange={(e) => setGeoQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleSearchAddress();
                        }
                      }}
                      placeholder="Search any real-world address or place..."
                      className="w-full rounded-lg border border-white/15 bg-[#130c21] py-1.5 pl-8 pr-3 text-xs text-white placeholder-[#7c6e99] focus:border-[#00f0ff] focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleSearchAddress}
                    disabled={geoLoading}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#00f0ff] px-3 py-1.5 text-xs font-bold text-black hover:bg-[#5ef6ff] disabled:opacity-60"
                  >
                    {geoLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      'Search'
                    )}
                  </button>
                </div>

                {geoError && (
                  <p className="text-[11px] text-[#ffb830]">{geoError}</p>
                )}

                {geoResults.length > 0 && (
                  <div className="max-h-32 overflow-y-auto rounded-lg border border-white/10 bg-[#130c21] divide-y divide-white/5">
                    {geoResults.map((res, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handlePickGeoResult(res)}
                        className="block w-full px-3 py-2 text-left text-xs text-[#d4c8eb] hover:bg-[#ff2e93]/20 hover:text-white"
                      >
                        <span className="font-semibold text-white">{res.shortName}</span>
                        <span className="block truncate text-[10px] text-[#8a7ca8]">
                          {res.displayName}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {/* Embedded Mini-Map */}
                <div className="relative overflow-hidden rounded-lg border border-white/15">
                  <div ref={miniMapContainerRef} className="h-44 w-full" />
                  <div className="pointer-events-none absolute bottom-2 left-2 z-[400] rounded bg-[#0b0714]/85 px-2 py-1 font-mono-hud text-[10px] text-[#00f0ff]">
                    Click anywhere on map to drop blip
                  </div>
                </div>

                {/* Location Name + Blip Icon */}
                {location && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      value={location.name}
                      onChange={(e) =>
                        setLocation({ ...location, name: e.target.value })
                      }
                      placeholder="Location label..."
                      className="rounded-lg border border-white/15 bg-[#130c21] px-3 py-1.5 text-xs text-white focus:border-[#00f0ff] focus:outline-none"
                    />
                    <div className="flex items-center gap-1">
                      {BLIP_ICONS.map(({ id, label, Icon }) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setLocation({ ...location, blipIcon: id })}
                          title={label}
                          className={`rounded-md p-1.5 transition-colors ${
                            location.blipIcon === id
                              ? 'bg-[#ff2e93] text-white'
                              : 'bg-white/5 text-[#9d8fb8] hover:text-white'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-3 border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-white/15 px-4 py-2 text-xs font-semibold text-[#bfb4d6] hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="bg-leonida-gradient rounded-lg px-6 py-2 text-xs font-bold uppercase tracking-wider text-black shadow-[0_0_24px_rgba(255,46,147,0.45)] hover:brightness-110"
            >
              {existingTask ? 'Save Mission' : 'Launch Mission'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
