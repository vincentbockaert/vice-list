import React, { useRef, useState } from 'react';
import {
  Cpu,
  Database,
  Download,
  Loader2,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  WifiOff,
  X,
} from 'lucide-react';
import { useVice } from '../store/ViceContext';
import { LOCAL_LLM_MODELS, useLocalLlm } from '../utils/localLlm';

interface SettingsModalProps {
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ onClose }) => {
  const {
    state,
    storageMode,
    dbPath,
    toggleSound,
    toggleBondCooling,
    toggleAdminMode,
    exportJson,
    importJson,
    clearDemoData,
    resetSeedData,
  } = useVice();
  const llm = useLocalLlm();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  const handleExport = () => {
    const json = exportJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vice-list-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatus('Backup exported.');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = importJson(String(reader.result || ''));
      setStatus(
        result.ok
          ? 'Backup imported into database!'
          : result.error || 'Import failed.'
      );
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-[1100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#ff2e93]/40 bg-[#130c21] shadow-[0_24px_70px_rgba(0,0,0,0.85)]">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <h2 className="font-gta text-2xl tracking-wider text-white uppercase">
            Safehouse Settings
          </h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-[#9d8fb8] hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-4 p-5 text-sm">
          {/* Storage Status */}
          <div className="rounded-xl border border-white/10 bg-[#0b0714]/80 p-3.5">
            <div className="flex items-center justify-between">
              <p className="font-semibold text-white">Storage Engine</p>
              {storageMode === 'sqlite' ? (
                <span className="inline-flex items-center gap-1.5 rounded-md border border-[#22c55e]/45 bg-[#22c55e]/15 px-2 py-0.5 font-mono-hud text-[10px] font-bold text-[#4ade80]">
                  <Database className="h-3 w-3" /> SQLITE CONNECTED
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-md border border-[#ffb830]/45 bg-[#ffb830]/15 px-2 py-0.5 font-mono-hud text-[10px] font-bold text-[#ffb830]">
                  <WifiOff className="h-3 w-3" /> LOCAL FALLBACK
                </span>
              )}
            </div>
            <p className="mt-1 font-mono-hud text-[11px] text-[#8a7ca8] break-all">
              {storageMode === 'sqlite'
                ? dbPath || 'data/vice-list.db'
                : 'API server not detected — using browser localStorage'}
            </p>
          </div>

          {/* Audio */}
          <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0b0714]/80 p-3.5">
            <div>
              <p className="font-semibold text-white">GTA HUD Sound FX</p>
              <p className="text-xs text-[#9d8fb8]">
                Vice synth chord on Mission Passed &amp; appreciation chimes
              </p>
            </div>
            <button
              onClick={toggleSound}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${state.soundEnabled
                  ? 'bg-[#00f0ff]/20 text-[#00f0ff] border border-[#00f0ff]/40'
                  : 'bg-white/10 text-[#9d8fb8] border border-white/10'
                }`}
            >
              {state.soundEnabled ? (
                <>
                  <Volume2 className="h-3.5 w-3.5" /> ON
                </>
              ) : (
                <>
                  <VolumeX className="h-3.5 w-3.5" /> OFF
                </>
              )}
            </button>
          </div>

          {/* Local In-Browser LLM Brain */}
          <div className="space-y-2.5 rounded-xl border border-[#a855f7]/35 bg-[#0b0714]/85 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-[#a855f7]" />
                <p className="font-semibold text-white">Local AI Character Brain</p>
              </div>
              <span
                className={`font-mono-hud rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                  llm.status === 'ready' || llm.status === 'generating'
                    ? 'bg-[#22c55e]/20 text-[#4ade80] border border-[#22c55e]/40'
                    : llm.status === 'loading'
                    ? 'bg-[#00f0ff]/20 text-[#00f0ff] border border-[#00f0ff]/40'
                    : 'bg-white/10 text-[#9d8fb8]'
                }`}
              >
                {llm.status === 'ready'
                  ? `READY (${llm.device?.toUpperCase() || 'LOCAL'})`
                  : llm.status === 'generating'
                  ? 'THINKING...'
                  : llm.status === 'loading'
                  ? `${llm.progress}%`
                  : 'STANDBY'}
              </span>
            </div>
            <p className="text-xs text-[#9d8fb8]">
              Runs 100% locally in your browser via WebGPU/WASM so characters react with unique, phase-escalating personality.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={llm.modelId}
                onChange={(e) => llm.setSelectedModel(e.target.value)}
                disabled={llm.status === 'loading'}
                className="flex-1 rounded-lg border border-white/15 bg-[#130c21] px-2.5 py-1.5 text-xs text-white focus:border-[#a855f7] focus:outline-none"
              >
                {LOCAL_LLM_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label} ({m.sizeLabel})
                  </option>
                ))}
              </select>
              <button
                onClick={() => llm.loadModel(llm.modelId)}
                disabled={llm.status === 'loading' || llm.status === 'ready'}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#a855f7] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#b975f9] disabled:opacity-55"
              >
                {llm.status === 'loading' ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading
                  </>
                ) : llm.status === 'ready' ? (
                  <>
                    <Sparkles className="h-3.5 w-3.5" /> Loaded
                  </>
                ) : (
                  'Load Brain'
                )}
              </button>
            </div>
            {llm.status === 'loading' && (
              <div className="space-y-1">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full bg-leonida-gradient transition-all duration-300"
                    style={{ width: `${llm.progress}%` }}
                  />
                </div>
                <p className="font-mono-hud text-[10px] text-[#00f0ff] truncate">
                  {llm.statusText}
                </p>
              </div>
            )}
            {llm.error && (
              <p className="font-mono-hud text-[10px] text-[#ff6b8b]">{llm.error}</p>
            )}
          </div>

          {/* Admin / Cheat Mode Override */}
          <div className="flex items-center justify-between rounded-xl border border-[#f5c542]/30 bg-[#0b0714]/80 p-3.5">
            <div className="pr-2">
              <div className="flex items-center gap-1.5">
                <ShieldAlert className="h-3.5 w-3.5 text-[#f5c542]" />
                <p className="font-semibold text-white">Admin / Cheat Override</p>
              </div>
              <p className="text-xs text-[#9d8fb8]">
                Unlock 0–100% Trust slider, 1-click Phase 1–4 jumps &amp; reaction tester on Character Screens
              </p>
            </div>
            <button
              onClick={toggleAdminMode}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold shrink-0 ${
                state.adminMode
                  ? 'bg-[#f5c542]/20 text-[#f5c542] border border-[#f5c542]/50'
                  : 'bg-white/10 text-[#9d8fb8] border border-white/10'
              }`}
            >
              {state.adminMode ? 'ACTIVE' : 'OFF'}
            </button>
          </div>

          {/* Bond Cooling Toggle */}
          <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0b0714]/80 p-3.5">
            <div>
              <p className="font-semibold text-white">Bond Cooling (Decay)</p>
              <p className="text-xs text-[#9d8fb8]">
                Gently cool Trust if you neglect a contact for 7+ days
              </p>
            </div>
            <button
              onClick={toggleBondCooling}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                state.bondCoolingEnabled
                  ? 'bg-[#ff2e93]/20 text-[#ff9cc9] border border-[#ff2e93]/45'
                  : 'bg-white/10 text-[#9d8fb8] border border-white/10'
              }`}
            >
              {state.bondCoolingEnabled ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* Backup */}
          <div className="space-y-2 rounded-xl border border-white/10 bg-[#0b0714]/80 p-3.5">
            <p className="font-semibold text-white">Data Portability (JSON)</p>
            <p className="text-xs text-[#9d8fb8]">
              Export a snapshot or import an existing backup directly into SQLite.
            </p>
            <div className="flex gap-2 pt-1">
              <button
                onClick={handleExport}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#00f0ff]/40 bg-[#00f0ff]/10 px-3 py-2 text-xs font-semibold text-[#00f0ff] hover:bg-[#00f0ff]/20"
              >
                <Download className="h-3.5 w-3.5" /> Export JSON
              </button>
              <button
                onClick={() => fileRef.current?.click()}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white hover:bg-white/10"
              >
                <Upload className="h-3.5 w-3.5" /> Import JSON
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json"
                onChange={handleImportFile}
                className="hidden"
              />
            </div>
          </div>

          {/* Demo Data Actions */}
          <div className="space-y-2 rounded-xl border border-white/10 bg-[#0b0714]/80 p-3.5">
            <p className="font-semibold text-white">Mission Data</p>
            <div className="flex gap-2 pt-1">
              <button
                onClick={() => {
                  clearDemoData();
                  setStatus('Cleared all missions & reset respect.');
                }}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#ff2a55]/40 bg-[#ff2a55]/10 px-3 py-2 text-xs font-semibold text-[#ff6b8b] hover:bg-[#ff2a55]/20"
              >
                <Trash2 className="h-3.5 w-3.5" /> Clear All Tasks
              </button>
              <button
                onClick={() => {
                  resetSeedData();
                  setStatus('Restored Vice City starter missions.');
                }}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#ffb830]/40 bg-[#ffb830]/10 px-3 py-2 text-xs font-semibold text-[#ffb830] hover:bg-[#ffb830]/20"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Load Demo Pack
              </button>
            </div>
          </div>

          {status && (
            <p className="font-mono-hud rounded-lg bg-[#00f0ff]/10 px-3 py-2 text-xs text-[#00f0ff]">
              {status}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
