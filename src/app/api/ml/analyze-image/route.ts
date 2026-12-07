import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { analyzeItemImage } from "@/lib/ml/pipelines";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const auth = await requireUser();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const contentType = request.headers.get("content-type") || "";
    let input: Buffer | string;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file");
      if (!file || !(file instanceof File)) {
        return NextResponse.json(
          { error: "No image file provided." },
          { status: 400 }
        );
      }
      if (file.size > 5 * 1024 * 1024) {
        return NextResponse.json(
          { error: "Image must be smaller than 5 MB." },
          { status: 400 }
        );
      }
      input = Buffer.from(await file.arrayBuffer());
    } else {
      const body = await request.json();
      const imageUrl = String(body.imageUrl ?? "").trim();
      if (!imageUrl) {
        return NextResponse.json(
          { error: "Image URL is required." },
          { status: 400 }
        );
      }
      input = imageUrl;
    }

    const analysis = await analyzeItemImage(input);

    return NextResponse.json({
      detectedObjects: analysis.detectedObjects.map((o) => ({
        label: o.label,
        confidence: o.confidence,
      })),
      suggestedCategory: analysis.suggestedCategory,
      topConfidence: analysis.topConfidence,
      dimensions: analysis.dimensions,
      embeddingDimensions: analysis.imageEmbedding.length,
      latencyMs: analysis.latencyMs,
    });
  } catch (error) {
    const msg =
      error instanceof Error ? error.message : "Failed to analyze image.";
    const isClientError =
      msg.includes("Unsupported") ||
      msg.includes("corrupted") ||
      msg.includes("Invalid") ||
      msg.includes("Empty");

    return NextResponse.json(
      { error: msg },
      { status: isClientError ? 400 : 500 }
    );
  }
}
