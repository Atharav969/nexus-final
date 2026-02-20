import { NextRequest } from "next/server";
import { getUserFromRequest, jsonError, jsonOk } from "@/lib/server/auth";
import { studentAcademicDiagnosticDone } from "@/lib/server/onboarding";

export async function PUT(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (user.role !== "student") return jsonError("Forbidden", 403);
    const body = await req.json();
    const academic = await studentAcademicDiagnosticDone(user.uid, user.email, Number(body?.score ?? 0));
    return jsonOk({ message: "Diagnostic recorded", academic });
  } catch (error) {
    return jsonError((error as Error).message, 400);
  }
}
