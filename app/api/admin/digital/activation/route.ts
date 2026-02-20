import { NextRequest } from "next/server";
import { getUserFromRequest, jsonError, jsonOk } from "@/lib/server/auth";
import { adminDigitalActivation } from "@/lib/server/onboarding";

export async function PUT(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (user.role !== "admin") return jsonError("Forbidden", 403);
    const body = await req.json();
    const studentUid = String(body?.studentUid || "");
    const target = body?.target as "collegeEmail" | "erpLms";
    const enabled = Boolean(body?.enabled);
    if (!studentUid) return jsonError("Missing studentUid", 400);
    if (!["collegeEmail", "erpLms"].includes(target)) return jsonError("Invalid target", 400);
    const digital = await adminDigitalActivation(studentUid, target, enabled);
    return jsonOk({ message: "Digital activation updated", digital });
  } catch (error) {
    return jsonError((error as Error).message, 400);
  }
}
