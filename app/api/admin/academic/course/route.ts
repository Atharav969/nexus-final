import { NextRequest } from "next/server";
import { getUserFromRequest, jsonError, jsonOk } from "@/lib/server/auth";
import { adminAcademicCourseDecision } from "@/lib/server/onboarding";

export async function PUT(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (user.role !== "admin") return jsonError("Forbidden", 403);
    const body = await req.json();
    const studentUid = String(body?.studentUid || "");
    const courseId = String(body?.courseId || "");
    if (!studentUid || !courseId) return jsonError("Missing fields", 400);
    const academic = await adminAcademicCourseDecision(studentUid, courseId, Boolean(body?.approved));
    return jsonOk({ message: "Course review updated", academic });
  } catch (error) {
    return jsonError((error as Error).message, 400);
  }
}
