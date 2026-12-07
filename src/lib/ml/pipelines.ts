import os from "os";
import path from "path";
import { readFile } from "fs/promises";
import sharp, { type Metadata } from "sharp";
import { formatDetectedLabel, mapLabelToCategory } from "@/lib/ml/categoryMap";

export const TEXT_EMBEDDING_MODEL = "Xenova/all-MiniLM-L6-v2";
export const CLIP_IMAGE_MODEL = "Xenova/clip-vit-base-patch32";
const IMAGE_RECOGNITION_THRESHOLD = 0.3;
const CLIP_ITEM_LABELS = [
  { label: "backpack", prompt: "a backpack" },
  { label: "handbag", prompt: "a handbag" },
  { label: "suitcase", prompt: "a suitcase" },
  { label: "umbrella", prompt: "an umbrella" },
  { label: "cell phone", prompt: "a mobile phone" },
  { label: "laptop", prompt: "a laptop" },
  { label: "keyboard", prompt: "a computer keyboard" },
  { label: "mouse", prompt: "a computer mouse" },
  { label: "remote", prompt: "a TV remote control" },
  { label: "tv", prompt: "a television" },
  { label: "clock", prompt: "a clock" },
  { label: "headphones", prompt: "headphones" },
  { label: "book", prompt: "a book" },
  { label: "scissors", prompt: "a pair of scissors" },
  { label: "bottle", prompt: "a water bottle" },
  { label: "cup", prompt: "a cup" },
  { label: "sports ball", prompt: "a sports ball" },
  { label: "tennis racket", prompt: "a tennis racket" },
  { label: "baseball bat", prompt: "a baseball bat" },
  { label: "skateboard", prompt: "a skateboard" },
  { label: "bicycle", prompt: "a bicycle" },
  { label: "tie", prompt: "a tie" },
  { label: "hat", prompt: "a hat" },
  { label: "shoe", prompt: "a shoe" },
  { label: "wallet", prompt: "a wallet" },
  { label: "keys", prompt: "a set of keys" },
  { label: "silver chain necklace", prompt: "a silver chain necklace" },
  { label: "silver jewelry", prompt: "silver jewelry" },
  { label: "gold chain", prompt: "a gold chain" },
  { label: "necklace", prompt: "a necklace" },
  { label: "bracelet", prompt: "a bracelet" },
  { label: "ring", prompt: "a ring" },
  { label: "watch", prompt: "a wristwatch" },
  { label: "jewelry", prompt: "jewelry" },
  { label: "id card", prompt: "an ID card" },
  { label: "glasses", prompt: "a pair of glasses" },
  { label: "calculator", prompt: "a calculator" },
  { label: "charger", prompt: "a phone charger" },
  { label: "camera", prompt: "a camera" },
  { label: "jacket", prompt: "a jacket" },
  { label: "notebook", prompt: "a notebook" },
  { label: "pencil case", prompt: "a pencil case" },
  { label: "earbuds", prompt: "wireless earbuds" },
  { label: "keychain", prompt: "a keychain" },
  { label: "other lost item", prompt: "another lost item" },
] as const;

type TextExtractor = (
  text: string,
  options: { pooling: "mean"; normalize: boolean }
) => Promise<{ data: Float32Array | number[] }>;

type ClipTensor = { data: Float32Array | number[] };

interface ClipBundle {
  processor: (image: unknown) => Promise<Record<string, unknown>>;
  tokenizer: (
    texts: string[],
    options: { padding: true; truncation: true }
  ) => Record<string, unknown>;
  model: (inputs: Record<string, unknown>) => Promise<{
    image_embeds?: { data: Float32Array | number[] };
    logits_per_image?: ClipTensor;
  }>;
}

declare global {
  var _khojxTextPipeline: Promise<TextExtractor> | undefined;
  var _khojxClipRecognitionBundle: Promise<ClipBundle> | undefined;
}

function l2Normalize(vec: number[]): number[] {
  let norm = 0;
  for (let i = 0; i < vec.length; i++) {
    norm += vec[i] * vec[i];
  }
  const mag = Math.sqrt(norm);
  if (!mag || !Number.isFinite(mag)) return vec;
  return vec.map((v) => v / mag);
}

async function getTransformers() {
  const tf = await import("@huggingface/transformers");
  tf.env.cacheDir = path.join(os.tmpdir(), "khojx-hf-cache");
  tf.env.allowLocalModels = true;
  return tf;
}

async function getTextExtractor(): Promise<TextExtractor> {
  if (!global._khojxTextPipeline) {
    global._khojxTextPipeline = (async () => {
      const tf = await getTransformers();
      const extractor = await tf.pipeline("feature-extraction", TEXT_EMBEDDING_MODEL, {
        dtype: "q8",
      });
      return extractor as unknown as TextExtractor;
    })().catch((err) => {
      global._khojxTextPipeline = undefined;
      throw err;
    });
  }
  return global._khojxTextPipeline;
}

async function getClipBundle(): Promise<ClipBundle> {
  if (!global._khojxClipRecognitionBundle) {
    global._khojxClipRecognitionBundle = (async () => {
      const tf = await getTransformers();
      const [processor, tokenizer, model] = await Promise.all([
        tf.AutoProcessor.from_pretrained(CLIP_IMAGE_MODEL),
        tf.AutoTokenizer.from_pretrained(CLIP_IMAGE_MODEL),
        tf.CLIPModel.from_pretrained(CLIP_IMAGE_MODEL, {
          dtype: "q8",
        }),
      ]);
      return {
        processor: processor as unknown as ClipBundle["processor"],
        tokenizer: tokenizer as unknown as ClipBundle["tokenizer"],
        model: model as unknown as ClipBundle["model"],
      };
    })().catch((err) => {
      global._khojxClipRecognitionBundle = undefined;
      throw err;
    });
  }
  return global._khojxClipRecognitionBundle;
}

export async function resolveImageBuffer(input: Buffer | string): Promise<Buffer> {
  if (Buffer.isBuffer(input)) {
    return input;
  }

  const trimmed = input.trim();
  if (!trimmed) {
    throw new Error("Empty image source.");
  }

  if (trimmed.startsWith("/uploads/")) {
    const safeName = path.basename(trimmed);
    const localPath = path.join(process.cwd(), "public", "uploads", safeName);
    return readFile(localPath);
  }

  if (trimmed.startsWith("data:image/")) {
    const base64Part = trimmed.split(",")[1];
    if (!base64Part) throw new Error("Invalid data URL image.");
    return Buffer.from(base64Part, "base64");
  }

  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(trimmed, { signal: controller.signal });
      if (!res.ok) throw new Error(`Image fetch failed (${res.status}).`);
      const arr = await res.arrayBuffer();
      return Buffer.from(arr);
    } finally {
      clearTimeout(timer);
    }
  }

  throw new Error("Unsupported image URL format.");
}

export async function preprocessImageWithSharp(input: Buffer | string) {
  const rawBuffer = await resolveImageBuffer(input);

  let metadata: Metadata;
  try {
    metadata = await sharp(rawBuffer).metadata();
  } catch {
    throw new Error("Unsupported or corrupted image file.");
  }

  const allowedFormats = new Set(["jpeg", "jpg", "png", "webp", "gif", "avif", "tiff"]);
  if (!metadata.format || !allowedFormats.has(metadata.format.toLowerCase())) {
    throw new Error(`Unsupported image format: ${metadata.format || "unknown"}`);
  }

  const tf = await getTransformers();

  // Keep the full item visible; the CLIP processor handles model resizing.
  const clipRes = await sharp(rawBuffer)
    .rotate()
    .resize(640, 640, { fit: "inside", withoutEnlargement: true })
    .removeAlpha()
    .toColorspace("srgb")
    .raw()
    .toBuffer({ resolveWithObject: true });

  const clipImage = new tf.RawImage(
    new Uint8Array(clipRes.data),
    clipRes.info.width,
    clipRes.info.height,
    3
  );

  return {
    clipImage,
    width: metadata.width ?? clipRes.info.width,
    height: metadata.height ?? clipRes.info.height,
    format: metadata.format,
  };
}

export async function generateTextEmbedding(text: string): Promise<{
  embedding: number[];
  latencyMs: number;
}> {
  const start = Date.now();
  const clean = text.trim();
  if (!clean) {
    throw new Error("Text is empty for embedding.");
  }
  const extractor = await getTextExtractor();
  const output = await extractor(clean, { pooling: "mean", normalize: true });
  return {
    embedding: l2Normalize(Array.from(output.data)),
    latencyMs: Date.now() - start,
  };
}

export async function analyzeItemImage(input: Buffer | string): Promise<{
  imageEmbedding: number[];
  detectedObjects: Array<{ label: string; rawLabel: string; confidence: number }>;
  suggestedCategory: string;
  topConfidence: number;
  dimensions: { width: number; height: number; format: string };
  latencyMs: number;
}> {
  const start = Date.now();
  const processed = await preprocessImageWithSharp(input);
  const clipBundle = await getClipBundle();
  const prompts = CLIP_ITEM_LABELS.map(
    ({ prompt }) => `This is a photo of ${prompt}`
  );
  const [imageInputs, textInputs] = await Promise.all([
    clipBundle.processor(processed.clipImage),
    Promise.resolve(
      clipBundle.tokenizer(prompts, { padding: true, truncation: true })
    ),
  ]);
  const clipOut = await clipBundle.model({ ...textInputs, ...imageInputs });

  const rawEmbed = clipOut.image_embeds?.data
    ? Array.from(clipOut.image_embeds.data)
    : [];
  const imageEmbedding = l2Normalize(rawEmbed);
  const logits = clipOut.logits_per_image?.data
    ? Array.from(clipOut.logits_per_image.data)
    : [];
  const maxLogit = logits.length ? Math.max(...logits) : 0;
  const expScores = logits.map((logit) => Math.exp(logit - maxLogit));
  const scoreTotal = expScores.reduce((total, score) => total + score, 0);
  const bestIndex = expScores.indexOf(Math.max(...expScores));
  const bestScore = scoreTotal ? expScores[bestIndex] / scoreTotal : 0;
  const bestLabel = CLIP_ITEM_LABELS[bestIndex];
  const hasConfidentLabel =
    bestLabel &&
    bestLabel.label !== "other lost item" &&
    bestScore >= IMAGE_RECOGNITION_THRESHOLD;
  const detectedObjects = hasConfidentLabel
    ? [
        {
          label: formatDetectedLabel(bestLabel.label),
          rawLabel: bestLabel.label,
          confidence: Number((bestScore * 100).toFixed(1)),
        },
      ]
    : [];
  const topObj = detectedObjects[0];
  const suggestedCategory = topObj
    ? mapLabelToCategory(topObj.rawLabel)
    : "Other";

  return {
    imageEmbedding,
    detectedObjects,
    suggestedCategory,
    topConfidence: topObj?.confidence ?? 0,
    dimensions: {
      width: processed.width,
      height: processed.height,
      format: processed.format,
    },
    latencyMs: Date.now() - start,
  };
}
