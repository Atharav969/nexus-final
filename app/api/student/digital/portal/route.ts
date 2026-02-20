import { NextRequest } from "next/server";
import { getUserFromRequest, jsonError, jsonOk } from "@/lib/server/auth";
import { studentDigitalPortalRequest } from "@/lib/server/onboarding";

export async function PUT(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (user.role !== "student") return jsonError("Forbidden", 403);
    const body = await req.json();
    const portal = body?.portal as "erp" | "lms" | "library" | "exam" | "hostel";
    if (!["erp", "lms", "library", "exam", "hostel"].includes(portal)) return jsonError("Invalid portal", 400);
    const digital = await studentDigitalPortalRequest(user.uid, user.email, portal);
    return jsonOk({ message: `${portal.toUpperCase()} access request submitted`, digital });
  } catch (error) {
    return jsonError((error as Error).message, 400);
  }
}
