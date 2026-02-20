import { NextRequest } from "next/server";
import { getUserFromRequest, jsonError, jsonOk } from "@/lib/server/auth";
import { getTasks } from "@/lib/server/onboarding";

export async function GET(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (user.role !== "student") return jsonError("Forbidden", 403);
    return jsonOk({ tasks: await getTasks(user.uid, user.email) });
  } catch (error) {
    return jsonError((error as Error).message, 401);
  }
}
