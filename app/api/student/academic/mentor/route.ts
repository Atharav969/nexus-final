import { NextRequest } from "next/server";
import { getUserFromRequest, jsonError, jsonOk } from "@/lib/server/auth";
import { studentAcademicMentorRequest } from "@/lib/server/onboarding";

export async function PUT(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (user.role !== "student") return jsonError("Forbidden", 403);
    const body = await req.json();
    const academic = await studentAcademicMentorRequest(user.uid, user.email, String(body?.note || ""));
    return jsonOk({ message: "Mentor request submitted", academic });
  } catch (error) {
    return jsonError((error as Error).message, 400);
  }
}
