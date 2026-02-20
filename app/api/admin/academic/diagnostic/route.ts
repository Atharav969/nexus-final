import { NextRequest } from "next/server";
import { getUserFromRequest, jsonError, jsonOk } from "@/lib/server/auth";
import { adminAcademicSetDiagnostic } from "@/lib/server/onboarding";

export async function PUT(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (user.role !== "admin") return jsonError("Forbidden", 403);
    const body = await req.json();
    const studentUid = String(body?.studentUid || "");
    const slot = String(body?.slot || "");
    if (!studentUid || !slot) return jsonError("Missing fields", 400);
    const academic = await adminAcademicSetDiagnostic(studentUid, slot);
    return jsonOk({ message: "Diagnostic slot updated", academic });
  } catch (error) {
    return jsonError((error as Error).message, 400);
  }
}

