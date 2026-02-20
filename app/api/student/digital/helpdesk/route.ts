import { NextRequest } from "next/server";
import { getUserFromRequest, jsonError, jsonOk } from "@/lib/server/auth";
import { studentDigitalHelpdesk } from "@/lib/server/onboarding";

export async function POST(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (user.role !== "student") return jsonError("Forbidden", 403);
    const body = await req.json();
    const message = String(body?.message || "").trim();
    if (!message) return jsonError("Message is required", 400);
    const ticket = await studentDigitalHelpdesk(user.uid, user.email, message);
    return jsonOk({ message: "Digital helpdesk ticket created", ticket });
  } catch (error) {
    return jsonError((error as Error).message, 400);
  }
}
