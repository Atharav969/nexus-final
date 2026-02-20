import { NextRequest } from "next/server";
import { getUserFromRequest, jsonError, jsonOk } from "@/lib/server/auth";
import { adminDecision } from "@/lib/server/onboarding";

export async function PUT(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (user.role !== "admin") return jsonError("Forbidden", 403);

    const body = await req.json();
    const studentUid = String(body?.studentUid || "");
    const decision = body?.decision as "approve" | "reject";
    const reason = body?.reason ? String(body.reason) : undefined;
    if (!studentUid) return jsonError("Missing studentUid", 400);
    if (!["approve", "reject"].includes(decision)) return jsonError("Invalid decision", 400);

    const student = await adminDecision(studentUid, decision, reason);
    return jsonOk({ message: decision === "approve" ? "Student approved" : "Student rejected", student });
  } catch (error) {
    return jsonError((error as Error).message, 400);
  }
}
