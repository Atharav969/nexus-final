import { NextRequest } from "next/server";
import { getUserFromRequest, jsonError, jsonOk } from "@/lib/server/auth";
import { studentAcademicToggleCourse } from "@/lib/server/onboarding";

export async function PUT(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (user.role !== "student") return jsonError("Forbidden", 403);
    const body = await req.json();
    const courseId = String(body?.courseId || "");
    if (!courseId) return jsonError("Missing courseId", 400);
    const academic = await studentAcademicToggleCourse(user.uid, user.email, courseId, Boolean(body?.selected));
    return jsonOk({ message: "Course selection updated", academic });
  } catch (error) {
    return jsonError((error as Error).message, 400);
  }
}
