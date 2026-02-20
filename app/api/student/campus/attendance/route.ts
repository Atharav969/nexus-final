import { NextRequest } from "next/server";
import { getUserFromRequest, jsonError, jsonOk } from "@/lib/server/auth";
import { studentMarkCampusAttendance } from "@/lib/server/onboarding";

export async function PUT(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (user.role !== "student") return jsonError("Forbidden", 403);
    const body = await req.json();
    const sessionId = String(body?.sessionId || "");
    if (!sessionId) return jsonError("Missing sessionId", 400);
    const campus = await studentMarkCampusAttendance(user.uid, user.email, sessionId);
    return jsonOk({ message: "Attendance marked", campus });
  } catch (error) {
    return jsonError((error as Error).message, 400);
  }
}
