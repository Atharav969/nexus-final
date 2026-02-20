import { NextRequest } from "next/server";
import { getUserFromRequest, jsonError, jsonOk } from "@/lib/server/auth";
import { adminResolveDigitalTicket } from "@/lib/server/onboarding";

export async function PUT(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (user.role !== "admin") return jsonError("Forbidden", 403);
    const body = await req.json();
    const studentUid = String(body?.studentUid || "");
    const ticketId = String(body?.ticketId || "");
    const resolution = String(body?.resolution || "Resolved by admin");
    if (!studentUid || !ticketId) return jsonError("Missing fields", 400);
    const digital = await adminResolveDigitalTicket(studentUid, ticketId, resolution);
    return jsonOk({ message: "Digital ticket resolved", digital });
  } catch (error) {
    return jsonError((error as Error).message, 400);
  }
}
