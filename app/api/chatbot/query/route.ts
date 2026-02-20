import { NextRequest } from "next/server";
import { getUserFromRequest, jsonError, jsonOk } from "@/lib/server/auth";
import { chat } from "@/lib/server/onboarding";

export async function POST(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (user.role !== "student") return jsonError("Forbidden", 403);

    const body = await req.json();
    return jsonOk(await chat(user.uid, user.email, body.message));
  } catch (error) {
    return jsonError((error as Error).message, 400);
  }
}
