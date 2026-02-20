import { NextRequest } from "next/server";
import { getUserFromRequest, jsonError, jsonOk } from "@/lib/server/auth";
import { studentAcademicReadiness } from "@/lib/server/onboarding";

export async function PUT(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (user.role !== "student") return jsonError("Forbidden", 403);
    const body = await req.json();
    const readiness: { lmsReady?: boolean; bridgeModulesDone?: boolean; materialsReady?: boolean } = {};
    if (typeof body?.lmsReady === "boolean") readiness.lmsReady = body.lmsReady;
    if (typeof body?.bridgeModulesDone === "boolean") readiness.bridgeModulesDone = body.bridgeModulesDone;
    if (typeof body?.materialsReady === "boolean") readiness.materialsReady = body.materialsReady;
    if (!Object.keys(readiness).length) return jsonError("No readiness fields provided", 400);
    const academic = await studentAcademicReadiness(user.uid, user.email, readiness);
    return jsonOk({ message: "Readiness updated", academic });
  } catch (error) {
    return jsonError((error as Error).message, 400);
  }
}
