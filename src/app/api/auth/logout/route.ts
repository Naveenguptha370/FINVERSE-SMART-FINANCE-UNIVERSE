import { NextRequest, NextResponse } from "next/server";
import { destroySession, getCurrentUser } from "@/lib/auth";
import { enforceSameOrigin, getClientIp } from "@/lib/rate-limit";
import { logAudit } from "@/lib/audit";
import { handleApiError } from "@/lib/errors";

export async function POST(request: NextRequest) {
  try {
    enforceSameOrigin(request);
    const user = await getCurrentUser();
    await destroySession();

    if (user) {
      await logAudit({
        userId: user.id,
        action: "AUTH_LOGOUT",
        entity: "Session",
        entityId: user.sessionId,
        ipAddress: getClientIp(request),
        userAgent: request.headers.get("user-agent"),
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
