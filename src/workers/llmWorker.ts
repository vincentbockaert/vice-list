import { pipeline, env } from '@huggingface/transformers';

// Always fetch quantized models from Hugging Face Hub and cache in browser Cache API
env.allowLocalModels = false;
env.useBrowserCache = true;

type GeneratorFn = (
  messages: Array<{ role: string; content: string }>,
  opts: Record<string, unknown>
) => Promise<unknown>;

let generator: GeneratorFn | null = null;
let loadedModelId: string | null = null;
let loadedDevice: 'webgpu' | 'wasm' = 'wasm';

interface LoadMsg {
  type: 'load';
  modelId: string;
  preferWebGpu?: boolean;
}

interface GenerateMsg {
  type: 'generate';
  requestId: string;
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>;
  maxNewTokens?: number;
  preserveMissionTag?: boolean;
}

type IncomingMsg = LoadMsg | GenerateMsg;

async function detectDevice(): Promise<'webgpu' | 'wasm'> {
  try {
    const nav = navigator as unknown as {
      gpu?: { requestAdapter: () => Promise<unknown | null> };
    };
    if (nav.gpu) {
      const adapter = await nav.gpu.requestAdapter();
      if (adapter) return 'webgpu';
    }
  } catch {
    // fall back to wasm
  }
  return 'wasm';
}

function isDegenerateOutput(text: string): boolean {
  const stripped = text.replace(/^["'\s]+|["'\s]+$/g, '');
  if (stripped.length < 3) return true;
  // Detect repeated single character loops (e.g. "3333333333..." from WebGPU fp16 overflow)
  if (/(.)\1{7,}/.test(stripped)) return true;
  // Must contain at least 2 alphabetic letters
  const letters = stripped.match(/[a-zA-Z]/g);
  if (!letters || letters.length < 2) return true;
  return false;
}

function cleanGeneratedReply(raw: string, preserveMissionTag = false): string {
  const trimmed = raw.replace(/^["'\s]+|["'\s]+$/g, '').trim();
  if (!trimmed || isDegenerateOutput(trimmed)) return '';
  if (preserveMissionTag) {
    return trimmed;
  }
  const singleLine = trimmed.replace(/\n+/g, ' ').trim();
  const sentences = singleLine.match(/[^.!?]+[.!?]+/g);
  const concise = sentences ? sentences.slice(0, 2).join(' ').trim() : singleLine;
  return `"${concise}"`;
}

async function initPipeline(
  modelId: string,
  device: 'webgpu' | 'wasm'
): Promise<GeneratorFn> {
  const createPipeline = pipeline as unknown as (
    task: string,
    model: string,
    opts: Record<string, unknown>
  ) => Promise<GeneratorFn>;

  // WebGPU requires q4f16 for Qwen2.5/SmolLM2 ONNX weights to avoid fp16 logit overflow ("333333...")
  const dtype = device === 'webgpu' ? 'q4f16' : 'q4';

  return createPipeline('text-generation', modelId, {
    dtype,
    device,
    progress_callback: (info: {
      status?: string;
      progress?: number;
      file?: string;
    }) => {
      if (typeof info.progress === 'number') {
        self.postMessage({
          type: 'progress',
          progress: Math.round(info.progress),
          status: info.file
            ? `Caching ${info.file}...`
            : info.status || 'Loading...',
        });
      }
    },
  });
}

self.addEventListener('message', async (event: MessageEvent<IncomingMsg>) => {
  const msg = event.data;

  if (msg.type === 'load') {
    try {
      if (generator && loadedModelId === msg.modelId) {
        self.postMessage({
          type: 'ready',
          modelId: msg.modelId,
          device: loadedDevice,
        });
        return;
      }

      // Default to WASM q4 for rock-solid Windows compatibility (WebGPU fp16 can overflow logits on some GPUs)
      const preferredDevice: 'webgpu' | 'wasm' = msg.preferWebGpu
        ? await detectDevice()
        : 'wasm';
      self.postMessage({
        type: 'progress',
        progress: 5,
        status: `Initializing (${preferredDevice.toUpperCase()})...`,
      });

      try {
        generator = await initPipeline(msg.modelId, preferredDevice);
        loadedDevice = preferredDevice;
      } catch {
        self.postMessage({
          type: 'progress',
          progress: 10,
          status: 'Switching to WASM CPU backend...',
        });
        generator = await initPipeline(msg.modelId, 'wasm');
        loadedDevice = 'wasm';
      }

      loadedModelId = msg.modelId;
      self.postMessage({
        type: 'ready',
        modelId: msg.modelId,
        device: loadedDevice,
      });
    } catch (err) {
      self.postMessage({
        type: 'error',
        error: err instanceof Error ? err.message : 'Failed to load local model',
      });
    }
    return;
  }

  if (msg.type === 'generate') {
    if (!generator) {
      self.postMessage({
        type: 'result',
        requestId: msg.requestId,
        error: 'Model not loaded',
      });
      return;
    }

    try {
      const output = await generator(msg.messages, {
        max_new_tokens: msg.maxNewTokens ?? 56,
        temperature: 0.72,
        top_p: 0.9,
        repetition_penalty: 1.15,
        do_sample: true,
        return_full_text: false,
      });

      const first = Array.isArray(output) ? output[0] : output;
      const generated = (first as { generated_text?: unknown })?.generated_text;

      let text = '';
      if (typeof generated === 'string') {
        text = generated;
      } else if (Array.isArray(generated)) {
        const last = generated[generated.length - 1] as { content?: string } | undefined;
        text = last?.content || '';
      }

      const cleaned = cleanGeneratedReply(text, Boolean(msg.preserveMissionTag));
      if (!cleaned) {
        self.postMessage({
          type: 'result',
          requestId: msg.requestId,
          error: `Filtered degenerate output: "${text.slice(0, 40)}"`,
        });
        return;
      }

      self.postMessage({
        type: 'result',
        requestId: msg.requestId,
        text: cleaned,
      });
    } catch (err) {
      self.postMessage({
        type: 'result',
        requestId: msg.requestId,
        error: err instanceof Error ? err.message : 'Generation failed',
      });
    }
  }
});
