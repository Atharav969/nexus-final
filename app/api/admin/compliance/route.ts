import { NextRequest } from "next/server";
import { getUserFromRequest, jsonError, jsonOk } from "@/lib/server/auth";
import { setCompliance } from "@/lib/server/onboarding";

export async function PUT(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (user.role !== "admin") return jsonError("Forbidden", 403);

    const body = await req.json();
    const studentUid = String(body?.studentUid || "");
    if (!studentUid) return jsonError("Missing studentUid", 400);
    const administrative = await setCompliance(studentUid, Boolean(body?.complianceVerified), Boolean(body?.undertakingsAccepted));
    return jsonOk({ message: "Compliance updated", administrative });
  } catch (error) {
    return jsonError((error as Error).message, 400);
  }
}
