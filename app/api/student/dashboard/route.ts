import { NextRequest } from "next/server";
import { getUserFromRequest, jsonError, jsonOk } from "@/lib/server/auth";
import { getDashboard } from "@/lib/server/onboarding";

export async function GET(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (user.role !== "student") return jsonError("Forbidden", 403);
    const data = await getDashboard(user.uid, user.email);
    return jsonOk(data);
  } catch (error) {
    return jsonError((error as Error).message, 401);
  }
}
