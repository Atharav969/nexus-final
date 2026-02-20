import { NextRequest } from "next/server";
import { getUserFromRequest, jsonError, jsonOk } from "@/lib/server/auth";
import { adminDigitalPortalDecision } from "@/lib/server/onboarding";

export async function PUT(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (user.role !== "admin") return jsonError("Forbidden", 403);
    const body = await req.json();
    const studentUid = String(body?.studentUid || "");
    const portal = body?.portal as "erp" | "lms" | "library" | "exam" | "hostel";
    const status = body?.status as "active" | "blocked";
    if (!studentUid) return jsonError("Missing studentUid", 400);
    if (!["erp", "lms", "library", "exam", "hostel"].includes(portal)) return jsonError("Invalid portal", 400);
    if (!["active", "blocked"].includes(status)) return jsonError("Invalid status", 400);
    const digital = await adminDigitalPortalDecision(studentUid, portal, status);
    return jsonOk({ message: "Portal access updated", digital });
  } catch (error) {
    return jsonError((error as Error).message, 400);
  }
}
