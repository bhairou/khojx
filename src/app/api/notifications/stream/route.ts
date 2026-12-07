import { connectDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { notificationBus, type LiveNotificationDTO } from "@/lib/notifications";
import Notification from "@/models/Notification";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const userId = String(user._id);
  const encoder = new TextEncoder();

  await connectDB();
  const [initialDocs, initialUnread] = await Promise.all([
    Notification.find({ userId: user._id }).sort({ createdAt: -1 }).limit(50),
    Notification.countDocuments({ userId: user._id, isRead: false }),
  ]);

  const initialPayload = {
    notifications: initialDocs.map((n) => ({
      _id: String(n._id),
      title: n.title,
      message: n.message,
      type: n.type,
      link: n.link,
      isRead: n.isRead,
      createdAt: n.createdAt.toISOString(),
    })),
    unreadCount: initialUnread,
  };

  let cleanup: (() => void) | null = null;

  const stream = new ReadableStream({
    start(controller) {
      let closed = false;
      let cleanupStream: (() => void) | null = null;

      const abortHandler = () => cleanupStream?.();

      const sendEvent = (event: string, data: unknown) => {
        if (closed) return;
        try {
          controller.enqueue(
            encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
          );
        } catch {
          cleanupStream?.();
        }
      };

      const onNotify = (dto: LiveNotificationDTO) => {
        sendEvent("notification", dto);
      };

      const onSync = (payload: unknown) => {
        sendEvent("sync", payload);
      };

      notificationBus.on(`notify:${userId}`, onNotify);
      notificationBus.on(`sync:${userId}`, onSync);
      const heartbeat = setInterval(() => {
        sendEvent("ping", { ts: Date.now() });
      }, 20000);

      cleanupStream = () => {
        if (closed) return;
        closed = true;
        clearInterval(heartbeat);
        notificationBus.off(`notify:${userId}`, onNotify);
        notificationBus.off(`sync:${userId}`, onSync);
        request.signal.removeEventListener("abort", abortHandler);
        try {
          controller.close();
        } catch {
          // stream already closed
        }
      };
      cleanup = cleanupStream;
      request.signal.addEventListener("abort", abortHandler, { once: true });

      if (request.signal.aborted) {
        cleanupStream();
      } else {
        sendEvent("snapshot", initialPayload);
      }
    },
    cancel() {
      cleanup?.();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
