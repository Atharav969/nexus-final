import { NextRequest } from "next/server";
import { getUserFromRequest, jsonError, jsonOk } from "@/lib/server/auth";
import { analytics } from "@/lib/server/onboarding";

export async function GET(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (user.role !== "admin") return jsonError("Forbidden", 403);

    return jsonOk(await analytics());
  } catch (error) {
    return jsonError((error as Error).message, 400);
  }
}
