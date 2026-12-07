import { EventEmitter } from "events";
import type { Types } from "mongoose";
import Notification from "@/models/Notification";

export interface LiveNotificationDTO {
  _id: string;
  title: string;
  message: string;
  type: "claim" | "match" | "handover" | "custody" | "system";
  link?: string;
  isRead: boolean;
  createdAt: string;
}

declare global {
  var _khojxNotificationBus: EventEmitter | undefined;
}

export const notificationBus: EventEmitter =
  global._khojxNotificationBus ??
  (() => {
    const emitter = new EventEmitter();
    emitter.setMaxListeners(200);
    global._khojxNotificationBus = emitter;
    return emitter;
  })();

export async function createAndEmitNotification(input: {
  userId: Types.ObjectId | string;
  title: string;
  message: string;
  type: "claim" | "match" | "handover" | "custody" | "system";
  link?: string;
}): Promise<LiveNotificationDTO> {
  const doc = await Notification.create({
    userId: input.userId,
    title: input.title,
    message: input.message,
    type: input.type,
    link: input.link,
  });

  const dto: LiveNotificationDTO = {
    _id: String(doc._id),
    title: doc.title,
    message: doc.message,
    type: doc.type,
    link: doc.link,
    isRead: doc.isRead,
    createdAt: doc.createdAt.toISOString(),
  };

  notificationBus.emit(`notify:${String(input.userId)}`, dto);
  return dto;
}

export function emitNotificationSync(
  userId: Types.ObjectId | string,
  payload: { unreadCount: number; markAll?: boolean; readId?: string; deletedId?: string }
) {
  notificationBus.emit(`sync:${String(userId)}`, payload);
}
