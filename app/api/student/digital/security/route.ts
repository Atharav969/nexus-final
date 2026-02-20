import { NextRequest } from "next/server";
import { getUserFromRequest, jsonError, jsonOk } from "@/lib/server/auth";
import { studentDigitalSecurity } from "@/lib/server/onboarding";

export async function PUT(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (user.role !== "student") return jsonError("Forbidden", 403);
    const body = await req.json();
    const digital = await studentDigitalSecurity(
      user.uid,
      user.email,
      Boolean(body?.mfaEnabled),
      Boolean(body?.recoveryConfigured)
    );
    return jsonOk({ message: "Security setup updated", digital });
  } catch (error) {
    return jsonError((error as Error).message, 400);
  }
}
