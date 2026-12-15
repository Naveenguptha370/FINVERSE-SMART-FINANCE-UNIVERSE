import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/app-shell";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  let unreadCount = 0;
  try {
    unreadCount = await prisma.notification.count({
      where: { userId: user.id, isRead: false },
    });
  } catch {
    unreadCount = 0;
  }

  return (
    <AppShell
      user={{
        id: user.id,
        name: user.name,
        email: user.email,
        baseCurrency: user.baseCurrency,
      }}
      unreadNotifications={unreadCount}
    >
      {children}
    </AppShell>
  );
}
