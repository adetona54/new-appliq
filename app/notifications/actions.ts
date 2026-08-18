"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/current-user";
import { markAllNotificationsRead } from "@/lib/notification-service";

// In-app notifications (first slice): the only mutation is clearing the
// unread state. Rows themselves are owned by syncNotifications — a user can
// never write alert content, only acknowledge it.
export async function markAllRead() {
  const user = await getCurrentUser();
  await markAllNotificationsRead(user.id);
  // The bell count lives on the dashboard header; the feed panel reads
  // optimistically in the client, so only the header needs revalidating.
  revalidatePath("/dashboard");
}
