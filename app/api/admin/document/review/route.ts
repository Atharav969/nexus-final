import { NextRequest } from "next/server";
import { getUserFromRequest, jsonError, jsonOk } from "@/lib/server/auth";
import { reviewDocument } from "@/lib/server/onboarding";

export async function PUT(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (user.role !== "admin") return jsonError("Forbidden", 403);

    const body = await req.json();
    const studentUid = String(body?.studentUid || "");
    const docId = String(body?.docId || "");
    const decision = body?.decision as "approved" | "rejected";
    if (!studentUid || !docId) return jsonError("Missing studentUid or docId", 400);
    if (!["approved", "rejected"].includes(decision)) return jsonError("Invalid decision", 400);

    const documents = await reviewDocument(studentUid, docId, decision);
    return jsonOk({ message: `Document ${decision}`, documents });
  } catch (error) {
    return jsonError((error as Error).message, 400);
  }
}
