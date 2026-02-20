import { NextRequest } from "next/server";
import { getUserFromRequest, jsonError, jsonOk } from "@/lib/server/auth";
import { resolveEscalation } from "@/lib/server/onboarding";

export async function PUT(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (user.role !== "admin") return jsonError("Forbidden", 403);
    const body = await req.json();
    const escalationId = String(body?.escalationId || "");
    if (!escalationId) return jsonError("Missing escalationId", 400);
    return jsonOk({ message: "Escalation resolved", escalation: await resolveEscalation(escalationId) });
  } catch (error) {
    return jsonError((error as Error).message, 400);
  }
}
