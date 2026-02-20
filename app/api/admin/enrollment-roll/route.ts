import { NextRequest } from "next/server";
import { getUserFromRequest, jsonError, jsonOk } from "@/lib/server/auth";
import { assignEnrollmentRoll } from "@/lib/server/onboarding";

export async function PUT(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (user.role !== "admin") return jsonError("Forbidden", 403);

    const body = await req.json();
    const studentUid = String(body?.studentUid || "");
    const enrollmentNo = String(body?.enrollmentNo || "").trim();
    const rollNo = String(body?.rollNo || "").trim();

    if (!studentUid || !enrollmentNo || !rollNo) return jsonError("Missing required fields", 400);
    const administrative = await assignEnrollmentRoll(studentUid, enrollmentNo, rollNo);
    return jsonOk({ message: "Enrollment and roll number assigned", administrative });
  } catch (error) {
    return jsonError((error as Error).message, 400);
  }
}
