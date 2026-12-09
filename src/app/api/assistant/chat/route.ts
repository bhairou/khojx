import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { generateTextEmbedding } from "@/lib/ml/pipelines";
import { cosineSimilarity } from "@/lib/ml/matching";
import { serializePublicItem } from "@/lib/serializers";
import { CLAIM_STATUS_LABELS } from "@/lib/constants";
import Item from "@/models/Item";
import Claim from "@/models/Claim";
import Notification from "@/models/Notification";

export const runtime = "nodejs";

interface ActionLink {
  label: string;
  href: string;
}

interface GuideTopic {
  id: string;
  anchorText: string;
  keywords: string[];
  reply: string;
  steps: string[];
  actions: ActionLink[];
}

const ALLOWED_ROUTES: ActionLink[] = [
  { label: "Browse Items", href: "/items" },
  { label: "How It Works", href: "/how-it-works" },
  { label: "Sign In", href: "/login" },
  { label: "Create Account", href: "/register" },
  { label: "Reset Password", href: "/forgot-password" },
  { label: "Student Dashboard", href: "/dashboard" },
  { label: "Smart Matches", href: "/dashboard/smart-matches" },
  { label: "Report Lost Item", href: "/dashboard/report-lost" },
  { label: "Report Found Item", href: "/dashboard/report-found" },
  { label: "My Reports", href: "/dashboard/reports" },
  { label: "My Claims", href: "/dashboard/claims" },
  { label: "Custody History", href: "/dashboard/custody" },
  { label: "Supervised Handover", href: "/dashboard/handover" },
  { label: "Notifications", href: "/dashboard/notifications" },
  { label: "Profile", href: "/dashboard/profile" },
  { label: "Admin Console", href: "/admin" },
];

const GUIDE_TOPICS: GuideTopic[] = [
  {
    id: "report_lost",
    anchorText:
      "How to report a lost item missing misplaced backpack phone laptop wallet",
    keywords: ["lost", "missing", "report lost", "misplaced"],
    reply:
      "Here is how to report a lost item on Khojx so AI matching starts watching for it right away:",
    steps: [
      "Sign in to your student account (or register in 30 seconds).",
      "Open Report Lost Item from the dashboard or top navigation.",
      "Enter the item title, category, campus zone or custom location, date lost, and a clear public description.",
      "Optionally upload a reference photo — AI will index it with CLIP and compare it with recognized item labels.",
      "Submit the report. Khojx logs it in the Custody Chain and alerts you on Smart Matches if a similar found item exists.",
    ],
    actions: [
      { label: "Report Lost Item", href: "/dashboard/report-lost" },
      { label: "Check Smart Matches", href: "/dashboard/smart-matches" },
    ],
  },
  {
    id: "report_found",
    anchorText:
      "How to report a found item discovered someone else belonging turn in security desk",
    keywords: ["found", "discovered", "report found", "turn in"],
    reply:
      "Thank you for helping return a found item! Follow these steps to log it securely:",
    steps: [
      "Sign in and go to Report Found Item.",
      "Upload a clear photo — CLIP image recognition suggests the item and category (which you can adjust anytime).",
      "Enter where you found it and select who currently holds custody (Campus Security Desk, Student Affairs, or Finder).",
      "Add 1–5 Private Challenge Questions with expected answers. Answers are hashed and never shown publicly.",
      "Submit the report. Only verified owners who pass your challenge can claim it.",
    ],
    actions: [
      { label: "Report Found Item", href: "/dashboard/report-found" },
      { label: "How Verification Works", href: "/how-it-works" },
    ],
  },
  {
    id: "claim_verify",
    anchorText:
      "How to claim an item and pass ownership verification challenge proof",
    keywords: ["claim", "verify", "verification", "ownership", "proof", "prove"],
    reply:
      "To claim an item safely and prove ownership, follow this verification workflow:",
    steps: [
      "Find your item via Browse Items or Smart Matches and open its Item Details page.",
      "Click 'Verify Ownership & Claim' (sign in first if prompted).",
      "Answer the private challenge questions set by the finder or campus desk.",
      "Write detailed additional proof (receipt info, serial digits, contents inside) and optionally attach an evidence photo.",
      "Submit your claim and track admin review progress in My Claims or Claim Status.",
    ],
    actions: [
      { label: "Browse Items", href: "/items" },
      { label: "My Claims", href: "/dashboard/claims" },
    ],
  },
  {
    id: "handover_custody",
    anchorText:
      "How supervised handover pickup code and custody chain ledger work",
    keywords: ["handover", "pickup", "code", "custody", "desk", "otp", "return"],
    reply:
      "Once your claim is verified, here is how Supervised Handover & Custody Chain work:",
    steps: [
      "After an admin approves your claim, Khojx generates a unique 6-character Handover Pickup Code.",
      "Check the Supervised Handover page or Claim Status for your scheduled desk location and time window.",
      "Visit the Campus Security / Student Affairs desk with your Campus ID card and your 6-character handover code.",
      "The supervisor verifies your code and completes sign-off, permanently recording the return in your Custody History ledger.",
    ],
    actions: [
      { label: "Supervised Handover", href: "/dashboard/handover" },
      { label: "Custody History", href: "/dashboard/custody" },
    ],
  },
  {
    id: "smart_matches",
    anchorText:
      "How AI smart matches semantic search CLIP image similarity and item recognition work",
    keywords: ["ai", "smart match", "semantic", "clip", "match", "search", "score", "ml"],
    reply:
      "Khojx uses three JavaScript ML models via Transformers.js to surface accurate matches:",
    steps: [
      "Semantic Text Search (all-MiniLM-L6-v2): On Browse Items, toggle 'AI Semantic Search On' to match by meaning even with different wording.",
      "CLIP Image Similarity (clip-vit-base-patch32): Uploaded photos are resized with Sharp and compared visually across lost & found reports.",
      "CLIP zero-shot image recognition (clip-vit-base-patch32): Compares photos with campus-item labels, including jewelry and chains, and suggests a category.",
      "Intelligent Match Ranking combines 35% Image + 30% Text + 20% Category/Object + 15% Zone/Time on your Smart Matches Dashboard.",
    ],
    actions: [
      { label: "Open Smart Matches", href: "/dashboard/smart-matches" },
      { label: "Try AI Semantic Search", href: "/items" },
    ],
  },
  {
    id: "account_auth",
    anchorText:
      "How to register sign in forgot password reset profile or campus staff portal",
    keywords: ["login", "register", "signup", "password", "forgot", "account", "staff", "admin", "profile"],
    reply:
      "Here is how to manage your Khojx campus account and portal access:",
    steps: [
      "On /register or /login, use the Student or Campus Staff tab depending on your role.",
      "Students sign up openly and are directed to /dashboard.",
      "Campus Staff / Admins require the Campus Staff Invite Code during registration and are directed to /admin.",
      "If you forgot your password, open /forgot-password to request an 8-character recovery code.",
    ],
    actions: [
      { label: "Create Account", href: "/register" },
      { label: "Sign In", href: "/login" },
      { label: "Reset Password", href: "/forgot-password" },
    ],
  },
];

let topicEmbeddingsPromise: Promise<Array<{ id: string; embedding: number[] }>> | null =
  null;

async function getTopicEmbeddings() {
  if (!topicEmbeddingsPromise) {
    topicEmbeddingsPromise = Promise.all(
      GUIDE_TOPICS.map(async (t) => {
        const { embedding } = await generateTextEmbedding(t.anchorText);
        return { id: t.id, embedding };
      })
    ).catch(() => {
      topicEmbeddingsPromise = null;
      return [];
    });
  }
  return topicEmbeddingsPromise;
}

function shouldSearchItems(text: string): boolean {
  const lower = text.toLowerCase();
  return (
    /(find|search|looking for|lost my|dropped|left my|backpack|phone|laptop|wallet|keys|bottle|headphones|watch|id card|bag|macbook|airpods)/i.test(
      lower
    ) && text.trim().split(/\s+/).length >= 3
  );
}

async function askGroqAssistant(params: {
  message: string;
  history: Array<{ role: "user" | "assistant"; text: string }>;
  userContext: string;
  matchedItemsContext: string;
}): Promise<{ reply: string; steps: string[]; actions: ActionLink[] } | null> {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) {
    console.error("GROQ API KEY is missing");
    return null;
  }

  const systemPrompt = `You are Khojx AI Guide, a helpful, concise, English-only campus Lost & Found support assistant for Khojx ("Report it. Find it. Claim it with proof. Hand it over on the record.").
Always respond strictly in clear English.
Explain everything step by step whenever the user asks how to do something or needs guidance.
Never invent fake items, fake claim statuses, or fake handover codes — only cite user/item data provided in Context.
Never reveal private verification answers.

Available app routes (only pick from these exact hrefs for actions):
${ALLOWED_ROUTES.map((r) => `- ${r.label}: ${r.href}`).join("\n")}

Current User & Live DB Context:
${params.userContext}

Live Semantic Item Matches Found for This Query:
${params.matchedItemsContext}

Return ONLY valid JSON with this exact schema:
{
  "reply": "Short helpful 1-2 sentence answer in English",
  "steps": ["Clear step 1", "Clear step 2", "..."],
  "actions": [{"label": "Button Label", "href": "/exact-route"}]
}
Keep steps between 2 and 5 concise items, and actions between 1 and 3 relevant routes.`;

  const messages = [
    { role: "system", content: systemPrompt },
    ...params.history.slice(-6).map((m) => ({
      role: m.role,
      content: m.text,
    })),
    { role: "user", content: params.message },
  ];

  const candidateModels = Array.from(
    new Set(
      [
        process.env.GROQ_MODEL?.trim(),
        "openai/gpt-oss-20b",
        "openai/gpt-oss-120b",
        "qwen/qwen3.8-27b",
      ].filter(Boolean) as string[]
    )
  );

  for (const model of candidateModels) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);

    try {
      const res = await fetch(
        "https://api.groq.com/openai/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model,
            temperature: 0.3,
            max_tokens: 1100,
            response_format: { type: "json_object" },
            messages,
          }),
          signal: controller.signal,
        }
      );

      if (!res.ok) {
        const errorText = await res.text();

        console.error("GROQ API ERROR:", {
          status: res.status,
          model,
          error: errorText,
        });

        continue;
      }

      const data = await res.json();
      const rawContent = data?.choices?.[0]?.message?.content;
      if (!rawContent) continue;

      const cleaned = String(rawContent)
        .replace(/^```json\s*/i, "")
        .replace(/```$/i, "")
        .trim();

      const parsed = JSON.parse(cleaned) as {
        reply?: string;
        steps?: unknown[];
        actions?: Array<{ label?: string; href?: string }>;
      };

      if (!parsed.reply) continue;

      const validHrefSet = new Set(ALLOWED_ROUTES.map((r) => r.href));
      const safeActions = Array.isArray(parsed.actions)
        ? parsed.actions
            .filter(
              (a) =>
                typeof a?.label === "string" &&
                typeof a?.href === "string" &&
                validHrefSet.has(a.href)
            )
            .slice(0, 3)
            .map((a) => ({ label: String(a.label), href: String(a.href) }))
        : [];

      const safeSteps = Array.isArray(parsed.steps)
        ? parsed.steps.map((s) => String(s)).filter(Boolean).slice(0, 6)
        : [];

      return {
        reply: String(parsed.reply),
        steps: safeSteps,
        actions: safeActions,
      };
    } catch (error) {
      console.error("GROQ FETCH ERROR:", error);
      continue;
    } finally {
      clearTimeout(timeout);
    }
  }

  return null;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const message = String(body.message ?? "").trim();
    const history = Array.isArray(body.history)
      ? body.history
          .filter(
            (h: { role?: string; text?: string }) =>
              (h?.role === "user" || h?.role === "assistant") &&
              typeof h?.text === "string"
          )
          .map((h: { role: "user" | "assistant"; text: string }) => ({
            role: h.role,
            text: h.text,
          }))
      : [];

    if (!message) {
      return NextResponse.json(
        { error: "Please type a question for the Khojx assistant." },
        { status: 400 }
      );
    }

    const lower = message.toLowerCase();

    await connectDB();
    const user = await getCurrentUser();

    let userContext = "Guest visitor (not signed in).";
    let personalSteps: string[] | null = null;

    if (user) {
      const [myReports, myClaims, unreadCount] = await Promise.all([
        Item.countDocuments({ reportedBy: user._id }),
        Claim.find({ claimantId: user._id })
          .sort({ createdAt: -1 })
          .limit(3)
          .populate("itemId", "title"),
        Notification.countDocuments({ userId: user._id, isRead: false }),
      ]);

      const claimSummaries = myClaims.map((c) => {
        const title =
          c.itemId && typeof c.itemId === "object"
            ? (c.itemId as unknown as { title?: string }).title || "Item"
            : "Item";

        const statusLabel = CLAIM_STATUS_LABELS[c.status] || c.status;

        return c.handoverCode
          ? `${title}: ${statusLabel} (Pickup Code: ${c.handoverCode})`
          : `${title}: ${statusLabel}`;
      });

      userContext = `Signed in as ${user.name} (role: ${user.role}). Reports submitted: ${myReports}. Unread notifications: ${unreadCount}. Recent claims: ${
        claimSummaries.length > 0 ? claimSummaries.join("; ") : "None"
      }.`;

      personalSteps = [
        `Total reports submitted: ${myReports}`,
        `Unread notifications: ${unreadCount}`,
        ...(claimSummaries.length > 0
          ? claimSummaries
          : ["You have no active claims right now."]),
      ];
    }

    let msgEmbedding: number[] | null = null;

    try {
      const embRes = await generateTextEmbedding(message);
      msgEmbedding = embRes.embedding;
    } catch (error) {
      console.error("MESSAGE EMBEDDING ERROR:", error);
      msgEmbedding = null;
    }

    let matchedItems: Array<
      ReturnType<typeof serializePublicItem> & { semanticScore: number }
    > = [];

    if (shouldSearchItems(message) && msgEmbedding) {
      const candidates = await Item.find({ isPublished: true })
        .select("+textEmbedding")
        .sort({ createdAt: -1 })
        .limit(60)
        .populate("reportedBy", "name department");

      matchedItems = candidates
        .map((item) => ({
          item,
          score: cosineSimilarity(msgEmbedding!, item.textEmbedding),
        }))
        .filter((r) => r.score >= 0.32)
        .sort((a, b) => b.score - a.score)
        .slice(0, 3)
        .map((r) => ({
          ...serializePublicItem(r.item),
          semanticScore: Math.round(r.score * 100),
        }));
    }

    const matchedItemsContext =
      matchedItems.length > 0
        ? matchedItems
            .map(
              (m) =>
                `- [${m.type.toUpperCase()}] "${m.title}" at ${m.location} (${m.semanticScore}% semantic match, href: /items/${m._id})`
            )
            .join("\n")
        : "None matched for this query.";

    const groqResult = await askGroqAssistant({
      message,
      history,
      userContext,
      matchedItemsContext,
    });

    if (groqResult) {
      return NextResponse.json({
        reply: groqResult.reply,
        steps: groqResult.steps,
        actions: groqResult.actions,
        matchedItems,
        provider: "groq",
      });
    }

    const asksPersonalStatus =
      /(my claim|my report|my status|unread|notification|handover code|active claim)/i.test(
        lower
      );

    if (asksPersonalStatus) {
      if (!user) {
        return NextResponse.json({
          reply:
            "Please sign in first so I can check your personal reports, active claims, and handover codes:",
          steps: [
            "Click 'Sign In' below and log in with your campus account.",
            "Return here or open your Student Dashboard to view live status and handover codes.",
          ],
          actions: [
            { label: "Sign In", href: "/login" },
            { label: "Create Account", href: "/register" },
          ],
          matchedItems: [],
          provider: "local",
        });
      }

      return NextResponse.json({
        reply: `Here is your live account summary, ${user.name}:`,
        steps: personalSteps ?? [],
        actions: [
          { label: "Student Dashboard", href: "/dashboard" },
          { label: "My Claims", href: "/dashboard/claims" },
          { label: "My Reports", href: "/dashboard/reports" },
        ],
        matchedItems: [],
        provider: "local",
      });
    }

    let bestTopic = GUIDE_TOPICS[0];
    let bestScore = -1;
    const topicEmbeds = await getTopicEmbeddings();

    for (const topic of GUIDE_TOPICS) {
      let score = 0;

      for (const kw of topic.keywords) {
        if (lower.includes(kw)) score += 0.35;
      }

      if (msgEmbedding && topicEmbeds.length > 0) {
        const found = topicEmbeds.find((t) => t.id === topic.id);

        if (found) {
          score += cosineSimilarity(msgEmbedding, found.embedding);
        }
      }

      if (score > bestScore) {
        bestScore = score;
        bestTopic = topic;
      }
    }

    return NextResponse.json({
      reply:
        matchedItems.length > 0
          ? `I found ${matchedItems.length} matching campus listing(s) from our AI semantic index, plus step-by-step guidance:`
          : bestTopic.reply,
      steps: bestTopic.steps,
      actions: bestTopic.actions,
      matchedItems,
      topicId: bestTopic.id,
      provider: "local",
    });
  } catch (error) {
    console.error("POST /api/assistant/chat error:", error);

    return NextResponse.json(
      { error: "Assistant is temporarily unavailable. Please try again." },
      { status: 500 }
    );
  }
}