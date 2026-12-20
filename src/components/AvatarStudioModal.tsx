import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ImagePlus, Sparkles, Upload, X } from 'lucide-react';
import type { AvatarBackdrop } from '../types/vice';
import { AVATAR_BACKDROPS, AVATAR_PRESETS } from '../utils/reputation';
import { ViceAvatar } from './ViceAvatar';

export interface AvatarStudioResult {
  name: string;
  subtitle: string; // alias for player, role for contact
  initials: string;
  avatarUrl?: string;
  avatarBackdrop: AvatarBackdrop;
  avatarColor: string;
  artFilter: boolean;
}

interface AvatarStudioModalProps {
  title: string;
  subtitleLabel: string;
  initial: AvatarStudioResult;
  onSave: (result: AvatarStudioResult) => void;
  onClose: () => void;
}

const ACCENT_COLORS = [
  '#ff2e93',
  '#00f0ff',
  '#ffb830',
  '#ff6b35',
  '#a855f7',
  '#f5c542',
  '#ff2a55',
];

function computeInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return `${words[0][0]}${words[1][0]}`.toUpperCase();
  return (name.trim().slice(0, 2) || 'VL').toUpperCase();
}

/**
 * Compresses an uploaded image file client-side to a crisp 256x256 JPEG data URL
 * so it stores cleanly inside SQLite with tiny size (~18-30KB).
 */
function resizeImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas unavailable'));

        const minDim = Math.min(img.width, img.height);
        const sx = (img.width - minDim) / 2;
        const sy = (img.height - minDim) / 2;
        ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const AvatarStudioModal: React.FC<AvatarStudioModalProps> = ({
  title,
  subtitleLabel,
  initial,
  onSave,
  onClose,
}) => {
  const [tab, setTab] = useState<'gallery' | 'custom'>(
    initial.avatarUrl && !initial.avatarUrl.startsWith('/avatars/')
      ? 'custom'
      : 'gallery'
  );
  const [name, setName] = useState(initial.name);
  const [subtitle, setSubtitle] = useState(initial.subtitle);
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(initial.avatarUrl);
  const [backdrop, setBackdrop] = useState<AvatarBackdrop>(initial.avatarBackdrop);
  const [color, setColor] = useState(initial.avatarColor);
  const [artFilter, setArtFilter] = useState(initial.artFilter);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const initials = computeInitials(name || initial.name);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    try {
      const dataUrl = await resizeImageToDataUrl(file);
      setAvatarUrl(dataUrl);
      setArtFilter(true);
    } catch {
      setUploadError('Could not process that image. Try a PNG or JPG.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({
      name: name.trim(),
      subtitle: subtitle.trim(),
      initials,
      avatarUrl,
      avatarBackdrop: backdrop,
      avatarColor: color,
      artFilter,
    });
    onClose();
  };

  const activeBackdrop =
    AVATAR_BACKDROPS.find((b) => b.id === backdrop) || AVATAR_BACKDROPS[0];

  return createPortal(
    <div className="fixed inset-0 z-[1150] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#ff2e93]/45 bg-[#130c21] shadow-[0_24px_80px_rgba(0,0,0,0.9),0_0_36px_rgba(255,46,147,0.2)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 bg-[#180f2b] px-6 py-4">
          <div>
            <span className="font-mono-hud text-[10px] uppercase tracking-[0.22em] text-[#00f0ff]">
              GTA 6 CHARACTER STUDIO
            </span>
            <h2 className="font-gta text-2xl leading-none tracking-wider text-white uppercase">
              {title}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#9d8fb8] hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Live GTA 6 Character Card Preview */}
          <div
            className="relative overflow-hidden rounded-xl border border-white/15 p-4"
            style={{ background: activeBackdrop.gradient }}
          >
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0b0714]/85 via-[#0b0714]/55 to-transparent" />
            <div className="relative flex items-center gap-4">
              <ViceAvatar
                avatarUrl={avatarUrl}
                initials={initials}
                avatarColor={color}
                backdrop={backdrop}
                artFilter={artFilter}
                size="xl"
              />
              <div className="min-w-0">
                <span className="font-mono-hud text-[10px] uppercase tracking-[0.2em] text-[#00f0ff]">
                  LEONIDA DOSSIER PREVIEW
                </span>
                <p className="font-gta text-3xl leading-tight tracking-wider text-white uppercase truncate">
                  {name || 'Unnamed Character'}
                </p>
                <p className="text-xs text-[#e5ddf5] truncate">
                  {subtitle || 'Vice City Operative'}
                </p>
              </div>
            </div>
          </div>

          {/* Name & Subtitle Inputs */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-mono-hud text-[10px] uppercase tracking-[0.16em] text-[#9d8fb8]">
                Name
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-white/15 bg-[#0b0714] px-3 py-2 text-sm text-white focus:border-[#ff2e93] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block font-mono-hud text-[10px] uppercase tracking-[0.16em] text-[#9d8fb8]">
                {subtitleLabel}
              </label>
              <input
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                className="w-full rounded-lg border border-white/15 bg-[#0b0714] px-3 py-2 text-sm text-white focus:border-[#00f0ff] focus:outline-none"
              />
            </div>
          </div>

          {/* Tabs: Pre-generated Gallery vs Custom Upload / Monogram */}
          <div>
            <div className="mb-3 flex gap-2 border-b border-white/10 pb-2">
              <button
                type="button"
                onClick={() => setTab('gallery')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition-colors ${
                  tab === 'gallery'
                    ? 'bg-[#ff2e93] text-white'
                    : 'bg-white/5 text-[#9d8fb8] hover:text-white'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" /> Vice Gallery (8)
              </button>
              <button
                type="button"
                onClick={() => setTab('custom')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition-colors ${
                  tab === 'custom'
                    ? 'bg-[#00f0ff] text-black'
                    : 'bg-white/5 text-[#9d8fb8] hover:text-white'
                }`}
              >
                <ImagePlus className="h-3.5 w-3.5" /> Create / Upload Custom
              </button>
            </div>

            {tab === 'gallery' ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {AVATAR_PRESETS.map((preset) => {
                  const selected = avatarUrl === preset.url;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setAvatarUrl(preset.url);
                        setBackdrop(preset.defaultBackdrop);
                        setColor(preset.defaultColor);
                        setArtFilter(false);
                      }}
                      className={`group overflow-hidden rounded-xl border text-left transition-all ${
                        selected
                          ? 'border-[#00f0ff] ring-2 ring-[#00f0ff]/60 scale-[1.02]'
                          : 'border-white/10 hover:border-[#ff2e93]/60'
                      }`}
                    >
                      <div className="aspect-square w-full overflow-hidden bg-[#0b0714]">
                        <img
                          src={preset.url}
                          alt={preset.label}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>
                      <div className="bg-[#0b0714]/90 px-2.5 py-1.5">
                        <p className="font-gta text-sm leading-none tracking-wide text-white uppercase truncate">
                          {preset.label}
                        </p>
                        <p className="text-[10px] text-[#8a7ca8] truncate">
                          {preset.roleHint}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-xl border border-white/10 bg-[#0b0714]/80 p-4 space-y-4">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#00f0ff]/45 bg-[#00f0ff]/15 px-4 py-2 text-xs font-bold text-[#00f0ff] hover:bg-[#00f0ff]/25"
                  >
                    <Upload className="h-4 w-4" /> Upload Your Photo
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAvatarUrl(undefined);
                      setArtFilter(false);
                    }}
                    className="rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs text-[#bfb4d6] hover:text-white"
                  >
                    Use Stylized Monogram ({initials})
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    onChange={handleUpload}
                    className="hidden"
                  />
                </div>

                {avatarUrl && (
                  <label className="flex items-center gap-2.5 text-xs text-[#d4c8eb] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={artFilter}
                      onChange={(e) => setArtFilter(e.target.checked)}
                      className="accent-[#ff2e93]"
                    />
                    <span>
                      Apply <strong>GTA 6 Sunset Art Filter</strong> (high-contrast warm Vice grading)
                    </span>
                  </label>
                )}

                {uploadError && (
                  <p className="text-xs text-[#ff6b8b]">{uploadError}</p>
                )}
              </div>
            )}
          </div>

          {/* Leonida Backdrop & Frame Accent */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block font-mono-hud text-[10px] uppercase tracking-[0.16em] text-[#9d8fb8]">
                Leonida Background
              </label>
              <div className="flex flex-wrap gap-2">
                {AVATAR_BACKDROPS.map((bg) => (
                  <button
                    key={bg.id}
                    type="button"
                    onClick={() => setBackdrop(bg.id)}
                    className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-all ${
                      backdrop === bg.id
                        ? 'border-white text-white ring-1 ring-white/50'
                        : 'border-white/10 text-[#d4c8eb] opacity-80 hover:opacity-100'
                    }`}
                    style={{ background: bg.gradient }}
                  >
                    {bg.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block font-mono-hud text-[10px] uppercase tracking-[0.16em] text-[#9d8fb8]">
                Neon Frame Accent
              </label>
              <div className="flex items-center gap-2 pt-1">
                {ACCENT_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={`h-7 w-7 rounded-full transition-transform ${
                      color === c ? 'scale-120 ring-2 ring-white' : 'opacity-75'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Footer */}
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
              className="bg-leonida-gradient rounded-lg px-6 py-2 text-xs font-bold uppercase tracking-wider text-black shadow-[0_0_24px_rgba(255,46,147,0.45)]"
            >
              Save Character
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};
