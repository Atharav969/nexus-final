import { NextRequest } from "next/server";
import { getUserFromRequest, jsonError, jsonOk } from "@/lib/server/auth";
import { payFee } from "@/lib/server/onboarding";

export async function PUT(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (user.role !== "student") return jsonError("Forbidden", 403);
    const body = await req.json();
    const type = body?.type;
    if (!["tuition", "hostel", "exam"].includes(type)) return jsonError("Invalid fee type", 400);
    const fees = await payFee(user.uid, user.email, type);
    return jsonOk({ message: `${type} fee paid`, fees });
  } catch (error) {
    return jsonError((error as Error).message, 400);
  }
}
