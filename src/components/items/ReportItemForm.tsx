"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, LockKeyhole, Plus, ScanSearch, Sparkles, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { ImageUploader } from "@/components/items/ImageUploader";
import { useToast } from "@/components/ui/ToastProvider";
import { CAMPUS_LOCATIONS, ITEM_CATEGORIES } from "@/lib/constants";

interface QuestionDraft {
  question: string;
  expectedAnswer: string;
  hint: string;
}

export function ReportItemForm({ type }: { type: "lost" | "found" }) {
  const router = useRouter();
  const { toast } = useToast();

  const [title, setTitle] = React.useState("");
  const [category, setCategory] = React.useState<string>(ITEM_CATEGORIES[0]);
  const [location, setLocation] = React.useState<string>("");
  const [building, setBuilding] = React.useState("");
  const [incidentDate, setIncidentDate] = React.useState(
    new Date().toISOString().slice(0, 10)
  );
  const [description, setDescription] = React.useState("");
  const [color, setColor] = React.useState("");
  const [brand, setBrand] = React.useState("");
  const [serialLast4, setSerialLast4] = React.useState("");
  const [imageUrl, setImageUrl] = React.useState("");
  const [custodyHolder, setCustodyHolder] = React.useState<
    "reporter" | "campus_security" | "student_affairs"
  >(type === "found" ? "campus_security" : "reporter");
  const [privateNotes, setPrivateNotes] = React.useState("");

  const [questions, setQuestions] = React.useState<QuestionDraft[]>(
    type === "found"
      ? [
          {
            question: "What distinctive sticker, engraving, or mark is on the item?",
            expectedAnswer: "",
            hint: "Visible only after close inspection",
          },
        ]
      : []
  );

  const [submitting, setSubmitting] = React.useState(false);
  const [analyzingImage, setAnalyzingImage] = React.useState(false);
  const [aiError, setAiError] = React.useState<string | null>(null);
  const [detectedObjects, setDetectedObjects] = React.useState<
    Array<{ label: string; confidence: number }>
  >([]);
  const [suggestedCategory, setSuggestedCategory] = React.useState<string | null>(
    null
  );

  React.useEffect(() => {
    if (!imageUrl.trim()) {
      setDetectedObjects([]);
      setSuggestedCategory(null);
      setAiError(null);
      return;
    }

    let cancelled = false;
    setAnalyzingImage(true);
    setAiError(null);

    fetch("/api/ml/analyze-image", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ imageUrl }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Image analysis failed");
        if (cancelled) return;
        setDetectedObjects(data.detectedObjects ?? []);
        if (data.suggestedCategory) {
          setSuggestedCategory(data.suggestedCategory);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setDetectedObjects([]);
        setSuggestedCategory(null);
        setAiError(
          err instanceof Error ? err.message : "Could not analyze image."
        );
      })
      .finally(() => {
        if (!cancelled) setAnalyzingImage(false);
      });

    return () => {
      cancelled = true;
    };
  }, [imageUrl]);

  const addQuestion = () => {
    if (questions.length >= 5) return;
    setQuestions((prev) => [...prev, { question: "", expectedAnswer: "", hint: "" }]);
  };

  const updateQuestion = (idx: number, field: keyof QuestionDraft, val: string) => {
    setQuestions((prev) =>
      prev.map((q, i) => (i === idx ? { ...q, [field]: val } : q))
    );
  };

  const removeQuestion = (idx: number) => {
    setQuestions((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (title.trim().length < 3) {
      toast({
        type: "error",
        title: "Title too short",
        description: "Please enter a descriptive item title.",
      });
      return;
    }

    if (description.trim().length < 10) {
      toast({
        type: "error",
        title: "Description needed",
        description: "Please provide at least 10 characters describing the item.",
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          title,
          category,
          location,
          building,
          incidentDate,
          description,
          color,
          brand,
          serialLast4,
          imageUrl,
          custodyHolder,
          privateIdentifyingNotes: privateNotes,
          verificationQuestions: questions.filter((q) => q.question.trim()),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to publish report");
      }

      toast({
        type: "success",
        title: `${type === "lost" ? "Lost" : "Found"} item reported`,
        description: "Your report is live and logged in the custody chain.",
      });
      router.push(`/items/${data.item._id}`);
    } catch (err) {
      toast({
        type: "error",
        title: "Submission failed",
        description: err instanceof Error ? err.message : "Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <Card>
          <h2 className="font-display text-lg font-semibold text-ink">
            Item Details
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            {type === "lost"
              ? "Provide accurate details so finders and campus security can match your item."
              : "Share general details publicly while keeping unique ownership markers private."}
          </p>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Input
                label="Item Title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  type === "lost"
                    ? "e.g., Space Gray MacBook Pro 14-inch in dark sleeve"
                    : "e.g., Blue Hydro Flask bottle with campus stickers"
                }
              />
            </div>

            <Select
              label="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {ITEM_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </Select>

            <Input
              label={type === "lost" ? "Date Lost" : "Date Found"}
              type="date"
              required
              value={incidentDate}
              onChange={(e) => setIncidentDate(e.target.value)}
            />

            <div>
              <Input
                label="Campus Zone / Location"
                required
                list="khojx-campus-zones"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Type any location (e.g., Hostel Block 2, Main Gate)"
                hint="Type your own location or pick a suggestion"
              />
              <datalist id="khojx-campus-zones">
                {CAMPUS_LOCATIONS.map((loc) => (
                  <option key={loc} value={loc} />
                ))}
              </datalist>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {CAMPUS_LOCATIONS.slice(0, 4).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setLocation(preset)}
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                      location === preset
                        ? "border-royal bg-royal-50 text-royal-700"
                        : "border-line bg-canvas text-ink-muted hover:text-ink"
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <Input
              label="Room / Exact Spot"
              value={building}
              onChange={(e) => setBuilding(e.target.value)}
              placeholder="e.g., 2nd Floor Quiet Reading Room"
            />

            <Input
              label="Brand / Make"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              placeholder="e.g., Apple, Herschel, Casio"
            />

            <Input
              label="Primary Color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              placeholder="e.g., Midnight Navy, Matte Black"
            />

            <div className="sm:col-span-2">
              <Textarea
                label="Public Description"
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe size, condition, or where it was last seen. Avoid posting secret identifiers like serial numbers or PINs publicly."
              />
            </div>
          </div>
        </Card>

        {type === "found" && (
          <Card>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-royal-50 px-2.5 py-0.5 text-xs font-medium text-royal-700">
                  <LockKeyhole className="h-3.5 w-3.5" />
                  Ownership Verification
                </div>
                <h2 className="mt-2 font-display text-lg font-semibold text-ink">
                  Private Challenge Questions
                </h2>
                <p className="mt-1 text-sm text-ink-muted">
                  Expected answers are hashed on the server and never exposed publicly.
                  Claimants must answer these to prove ownership.
                </p>
              </div>
              {questions.length < 5 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={addQuestion}
                  leftIcon={<Plus className="h-3.5 w-3.5" />}
                >
                  Add Question
                </Button>
              )}
            </div>

            <div className="mt-5 space-y-4">
              {questions.map((q, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-line bg-canvas/60 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                      Challenge #{idx + 1}
                    </span>
                    {questions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeQuestion(idx)}
                        className="text-xs font-medium text-rose-600 hover:underline inline-flex items-center gap-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    )}
                  </div>
                  <Input
                    label="Question Prompt"
                    value={q.question}
                    onChange={(e) => updateQuestion(idx, "question", e.target.value)}
                    placeholder="e.g., What wallpaper or lockscreen is on the device?"
                  />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input
                      label="Expected Answer (Private)"
                      value={q.expectedAnswer}
                      onChange={(e) =>
                        updateQuestion(idx, "expectedAnswer", e.target.value)
                      }
                      placeholder="Stored securely as a hash"
                    />
                    <Input
                      label="Optional Hint"
                      value={q.hint}
                      onChange={(e) => updateQuestion(idx, "hint", e.target.value)}
                      placeholder="e.g., Mention the color or text"
                    />
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>

      <div className="space-y-6">
        <Card className="space-y-4">
          <ImageUploader
            value={imageUrl}
            onChange={setImageUrl}
            label={type === "found" ? "Found Item Photo" : "Reference Photo (Optional)"}
          />

          {analyzingImage && (
            <div className="flex items-center gap-2 rounded-xl border border-royal-100 bg-royal-50/70 px-3.5 py-2.5 text-xs font-medium text-royal-700">
              <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
              <span>Running CLIP image recognition &amp; visual indexing...</span>
            </div>
          )}

          {aiError && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
              {aiError}
            </div>
          )}

          {!analyzingImage && (detectedObjects.length > 0 || suggestedCategory) && (
            <div className="rounded-xl border border-royal-100 bg-royal-50/50 p-3.5 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-royal-700">
                <ScanSearch className="h-3.5 w-3.5" />
                <span>AI Image Recognition</span>
              </div>

              {detectedObjects.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {detectedObjects.map((obj) => (
                    <span
                      key={obj.label}
                      className="inline-flex items-center gap-1 rounded-full border border-royal-200 bg-surface px-2.5 py-0.5 text-[11px] font-medium text-ink"
                    >
                      {obj.label}
                      <span className="font-mono text-royal-700">
                        {obj.confidence}%
                      </span>
                    </span>
                  ))}
                </div>
              )}

              {suggestedCategory && (
                <div className="flex items-center justify-between gap-2 pt-1 border-t border-royal-100">
                  <span className="text-xs text-ink-muted">
                    Suggested: <strong className="text-ink">{suggestedCategory}</strong>
                  </span>
                  {category !== suggestedCategory ? (
                    <button
                      type="button"
                      onClick={() => setCategory(suggestedCategory)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-royal hover:underline"
                    >
                      <Sparkles className="h-3 w-3" />
                      Apply category
                    </button>
                  ) : (
                    <span className="text-[11px] font-medium text-emerald-700">
                      Applied
                    </span>
                  )}
                </div>
              )}
            </div>
          )}
        </Card>

        <Card className="space-y-4">
          <h3 className="font-display text-base font-semibold text-ink">
            Custody &amp; Private Metadata
          </h3>

          {type === "found" && (
            <Select
              label="Current Custody Holder"
              value={custodyHolder}
              onChange={(e) =>
                setCustodyHolder(
                  e.target.value as "reporter" | "campus_security" | "student_affairs"
                )
              }
            >
              <option value="campus_security">Campus Security Desk</option>
              <option value="student_affairs">Student Affairs Custody Desk</option>
              <option value="reporter">With Finder (Me)</option>
            </Select>
          )}

          <Input
            label="Last 4 of Serial / ID (Private)"
            value={serialLast4}
            onChange={(e) => setSerialLast4(e.target.value)}
            placeholder="Never shown publicly"
          />

          <Textarea
            label="Private Admin Notes (Optional)"
            value={privateNotes}
            onChange={(e) => setPrivateNotes(e.target.value)}
            placeholder="Any confidential notes for verification reviewers..."
          />

          <Button
            type="submit"
            variant="primary"
            size="lg"
            isLoading={submitting}
            className="w-full"
          >
            {type === "lost" ? "Publish Lost Item Report" : "Log Found Item & Custody"}
          </Button>
        </Card>
      </div>
    </form>
  );
}
