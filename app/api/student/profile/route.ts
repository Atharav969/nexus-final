import { NextRequest } from "next/server";
import { getUserFromRequest, jsonError, jsonOk } from "@/lib/server/auth";
import { savePersonalInfo } from "@/lib/server/onboarding";

export async function PUT(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (user.role !== "student") return jsonError("Forbidden", 403);
    const body = await req.json();
    const personalInfo = await savePersonalInfo(user.uid, user.email, body || {});
    return jsonOk({ message: "Personal information verified", personalInfo });
  } catch (error) {
    return jsonError((error as Error).message, 400);
  }
}
