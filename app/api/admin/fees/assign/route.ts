import { NextRequest } from "next/server";
import { getUserFromRequest, jsonError, jsonOk } from "@/lib/server/auth";
import { assignFeeAmount } from "@/lib/server/onboarding";

export async function PUT(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (user.role !== "admin") return jsonError("Forbidden", 403);

    const body = await req.json();
    const studentUid = String(body?.studentUid || "");
    const type = String(body?.type || "") as "tuition" | "hostel" | "exam";
    const amount = Number(body?.amount);

    if (!studentUid) return jsonError("Missing studentUid", 400);
    if (!["tuition", "hostel", "exam"].includes(type)) return jsonError("Invalid fee type", 400);
    if (!Number.isFinite(amount) || amount <= 0) return jsonError("Invalid amount", 400);

    const fees = await assignFeeAmount(studentUid, type, amount);
    return jsonOk({ message: `${type} fee amount assigned`, fees });
  } catch (error) {
    return jsonError((error as Error).message, 400);
  }
}
