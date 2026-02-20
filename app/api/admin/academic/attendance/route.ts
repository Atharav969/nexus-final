import { NextRequest } from "next/server";
import { getUserFromRequest, jsonError, jsonOk } from "@/lib/server/auth";
import { adminAcademicSetAttendanceBaseline } from "@/lib/server/onboarding";

export async function PUT(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (user.role !== "admin") return jsonError("Forbidden", 403);
    const body = await req.json();
    const studentUid = String(body?.studentUid || "");
    const attendanceBaseline = Number(body?.attendanceBaseline ?? 0);
    if (!studentUid) return jsonError("Missing studentUid", 400);
    const academic = await adminAcademicSetAttendanceBaseline(studentUid, attendanceBaseline);
    return jsonOk({ message: "Attendance baseline updated", academic });
  } catch (error) {
    return jsonError((error as Error).message, 400);
  }
}

