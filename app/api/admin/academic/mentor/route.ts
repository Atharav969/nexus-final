import { NextRequest } from "next/server";
import { getUserFromRequest, jsonError, jsonOk } from "@/lib/server/auth";
import { adminAcademicAssignMentor } from "@/lib/server/onboarding";

export async function PUT(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (user.role !== "admin") return jsonError("Forbidden", 403);
    const body = await req.json();
    const studentUid = String(body?.studentUid || "");
    const mentorName = String(body?.mentorName || "");
    if (!studentUid || !mentorName) return jsonError("Missing fields", 400);
    const academic = await adminAcademicAssignMentor(studentUid, mentorName);
    return jsonOk({ message: "Mentor assigned", academic });
  } catch (error) {
    return jsonError((error as Error).message, 400);
  }
}

