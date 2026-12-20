import { useEffect, useState } from 'react';
import {
  buildCharacterChatMessages,
  buildCharacterMessages,
  getFallbackChatReply,
  getInstantFallbackDialogue,
  parseProposedMission,
  type CharacterChatPromptInput,
  type CharacterPromptInput,
} from './characterPrompt';
import type { ProposedMission } from '../types/vice';

export interface LocalModelOption {
  id: string;
  label: string;
  sizeLabel: string;
  description: string;
}

export const LOCAL_LLM_MODELS: LocalModelOption[] = [
  {
    id: 'onnx-community/Qwen2.5-0.5B-Instruct',
    label: 'Qwen 2.5 0.5B (Recommended)',
    sizeLabel: '~350 MB',
    description: 'Sharp in-character roleplay, great at following custom bios & tone',
  },
  {
    id: 'HuggingFaceTB/SmolLM2-360M-Instruct',
    label: 'SmolLM2 360M (Lightweight)',
    sizeLabel: '~230 MB',
    description: 'Smaller download for slower connections',
  },
  {
    id: 'onnx-community/Qwen2.5-1.5B-Instruct',
    label: 'Qwen 2.5 1.5B (Best Roleplay)',
    sizeLabel: '~900 MB',
    description: 'Richest banter & personality (best with WebGPU)',
  },
];

export type LlmStatus = 'idle' | 'loading' | 'ready' | 'generating' | 'error';

export interface LocalLlmState {
  status: LlmStatus;
  progress: number;
  statusText: string;
  modelId: string;
  device: 'webgpu' | 'wasm' | null;
  error: string | null;
}

type Listener = (s: LocalLlmState) => void;

class LocalLlmClient {
  private worker: Worker | null = null;
  private listeners = new Set<Listener>();
  private pending = new Map<
    string,
    { resolve: (text: string) => void; reject: (err: Error) => void }
  >();

  private state: LocalLlmState = {
    status: 'idle',
    progress: 0,
    statusText: 'Not loaded (using instant phase dialogue)',
    modelId: LOCAL_LLM_MODELS[0].id,
    device: null,
    error: null,
  };

  private emit(): void {
    const snap = { ...this.state };
    this.listeners.forEach((fn) => fn(snap));
  }

  public getState(): LocalLlmState {
    return { ...this.state };
  }

  public subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    fn(this.getState());
    return () => {
      this.listeners.delete(fn);
    };
  }

  public setSelectedModel(modelId: string): void {
    if (this.state.modelId === modelId) return;
    this.state = {
      ...this.state,
      modelId,
      status: this.state.status === 'ready' ? 'idle' : this.state.status,
      progress: 0,
      statusText: 'Model changed — click Load to initialize',
    };
    this.emit();
  }

  private ensureWorker(): Worker {
    if (!this.worker) {
      this.worker = new Worker(
        new URL('../workers/llmWorker.ts', import.meta.url),
        { type: 'module' }
      );
      this.worker.addEventListener('message', (event: MessageEvent) => {
        const msg = event.data as {
          type: string;
          progress?: number;
          status?: string;
          modelId?: string;
          device?: 'webgpu' | 'wasm';
          error?: string;
          requestId?: string;
          text?: string;
        };

        if (msg.type === 'progress') {
          this.state = {
            ...this.state,
            status: 'loading',
            progress: msg.progress ?? this.state.progress,
            statusText: msg.status || 'Downloading model...',
          };
          this.emit();
        } else if (msg.type === 'ready') {
          this.state = {
            ...this.state,
            status: 'ready',
            progress: 100,
            device: msg.device || 'wasm',
            statusText: `Ready (${(msg.device || 'wasm').toUpperCase()})`,
            error: null,
          };
          this.emit();
        } else if (msg.type === 'error') {
          this.state = {
            ...this.state,
            status: 'error',
            error: msg.error || 'Local LLM error',
            statusText: 'Load failed',
          };
          this.emit();
        } else if (msg.type === 'result' && msg.requestId) {
          const entry = this.pending.get(msg.requestId);
          this.pending.delete(msg.requestId);
          this.state = {
            ...this.state,
            status: this.pending.size > 0 ? 'generating' : 'ready',
          };
          this.emit();
          if (entry) {
            if (msg.error || !msg.text) {
              entry.reject(new Error(msg.error || 'Empty reply'));
            } else {
              entry.resolve(msg.text);
            }
          }
        }
      });
    }
    return this.worker;
  }

  public loadModel(modelId: string = this.state.modelId): void {
    const worker = this.ensureWorker();
    this.state = {
      ...this.state,
      modelId,
      status: 'loading',
      progress: 2,
      error: null,
      statusText: 'Starting local model download...',
    };
    this.emit();
    worker.postMessage({ type: 'load', modelId });
  }

  public isReady(): boolean {
    return this.state.status === 'ready' || this.state.status === 'generating';
  }

  public async generateReaction(input: CharacterPromptInput): Promise<{
    text: string;
    fromAi: boolean;
  }> {
    if (!this.isReady() || !this.worker) {
      return { text: getInstantFallbackDialogue(input), fromAi: false };
    }

    const requestId = `req-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const messages = buildCharacterMessages(input);

    this.state = { ...this.state, status: 'generating' };
    this.emit();

    try {
      const text = await new Promise<string>((resolve, reject) => {
        const timer = window.setTimeout(() => {
          this.pending.delete(requestId);
          reject(new Error('Generation timed out'));
        }, 60000);

        this.pending.set(requestId, {
          resolve: (t) => {
            window.clearTimeout(timer);
            resolve(t);
          },
          reject: (e) => {
            window.clearTimeout(timer);
            reject(e);
          },
        });

        this.worker!.postMessage({ type: 'generate', requestId, messages });
      });

      return { text, fromAi: true };
    } catch {
      return { text: getInstantFallbackDialogue(input), fromAi: false };
    }
  }

  public async generateChatReply(input: CharacterChatPromptInput): Promise<{
    content: string;
    proposedMission?: ProposedMission;
    fromAi: boolean;
  }> {
    if (!this.isReady() || !this.worker) {
      const fb = getFallbackChatReply(input);
      return { ...fb, fromAi: false };
    }

    const requestId = `chat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const messages = buildCharacterChatMessages(input);

    this.state = { ...this.state, status: 'generating' };
    this.emit();

    try {
      const rawText = await new Promise<string>((resolve, reject) => {
        const timer = window.setTimeout(() => {
          this.pending.delete(requestId);
          reject(new Error('Chat generation timed out'));
        }, 60000);

        this.pending.set(requestId, {
          resolve: (t) => {
            window.clearTimeout(timer);
            resolve(t);
          },
          reject: (e) => {
            window.clearTimeout(timer);
            reject(e);
          },
        });

        this.worker!.postMessage({
          type: 'generate',
          requestId,
          messages,
          maxNewTokens: 96,
          preserveMissionTag: true,
        });
      });

      const parsed = parseProposedMission(rawText);
      // If user explicitly asked for a mission and the small model forgot the tag, attach a fitting proposal
      if (input.askForMission && !parsed.proposedMission) {
        const fb = getFallbackChatReply(input);
        return {
          content: parsed.content || fb.content,
          proposedMission: fb.proposedMission,
          fromAi: true,
        };
      }
      return { ...parsed, fromAi: true };
    } catch (err) {
      console.warn('[LocalLLM] Chat fallback triggered:', err);
      this.state = {
        ...this.state,
        error: err instanceof Error ? err.message : 'Generation failed',
      };
      this.emit();
      const fb = getFallbackChatReply(input);
      return { ...fb, fromAi: false };
    }
  }
}

export const localLlm = new LocalLlmClient();

export function useLocalLlm(): LocalLlmState & {
  loadModel: (modelId?: string) => void;
  setSelectedModel: (modelId: string) => void;
} {
  const [snap, setSnap] = useState<LocalLlmState>(() => localLlm.getState());

  useEffect(() => localLlm.subscribe(setSnap), []);

  return {
    ...snap,
    loadModel: (id) => localLlm.loadModel(id),
    setSelectedModel: (id) => localLlm.setSelectedModel(id),
  };
}
