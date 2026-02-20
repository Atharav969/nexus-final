import { NextRequest } from "next/server";
import { getUserFromRequest, jsonError, jsonOk } from "@/lib/server/auth";
import { adminUpdateCampusSession } from "@/lib/server/onboarding";

export async function PUT(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (user.role !== "admin") return jsonError("Forbidden", 403);
    const body = await req.json();
    const studentUid = String(body?.studentUid || "");
    const sessionId = String(body?.sessionId || "");
    if (!studentUid || !sessionId) return jsonError("Missing studentUid/sessionId", 400);
    const campus = await adminUpdateCampusSession(studentUid, sessionId, {
      building: body?.building,
      block: body?.block,
      floor: body?.floor,
      room: body?.room,
      startTime: body?.startTime,
      endTime: body?.endTime,
      note: body?.note
    });
    return jsonOk({ message: "Campus session updated", campus });
  } catch (error) {
    return jsonError((error as Error).message, 400);
  }
}
