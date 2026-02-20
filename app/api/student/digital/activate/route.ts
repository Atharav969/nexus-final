import { NextRequest } from "next/server";
import { getUserFromRequest, jsonError, jsonOk } from "@/lib/server/auth";
import { studentDigitalActivate } from "@/lib/server/onboarding";

export async function PUT(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (user.role !== "student") return jsonError("Forbidden", 403);
    const body = await req.json();
    const target = body?.target as "collegeEmail" | "erpLms";
    if (!["collegeEmail", "erpLms"].includes(target)) return jsonError("Invalid target", 400);
    const digital = await studentDigitalActivate(user.uid, user.email, target);
    return jsonOk({ message: `${target} activated`, digital });
  } catch (error) {
    return jsonError((error as Error).message, 400);
  }
}
