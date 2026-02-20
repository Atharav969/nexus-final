import { NextRequest } from "next/server";
import { getUserFromRequest, jsonError, jsonOk } from "@/lib/server/auth";
import { confirmAdmission } from "@/lib/server/onboarding";

export async function PUT(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (user.role !== "student") return jsonError("Forbidden", 403);
    const result = await confirmAdmission(user.uid, user.email);
    return jsonOk({ message: "Admission confirmed successfully", ...result });
  } catch (error) {
    return jsonError((error as Error).message, 400);
  }
}
