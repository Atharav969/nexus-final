import { NextRequest } from "next/server";
import { getUserFromRequest, jsonError, jsonOk } from "@/lib/server/auth";
import { approve } from "@/lib/server/onboarding";

export async function PUT(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (user.role !== "admin") return jsonError("Forbidden", 403);

    const body = await req.json();
    return jsonOk({ message: "Onboarding approved", student: await approve(body.studentUid) });
  } catch (error) {
    return jsonError((error as Error).message, 400);
  }
}
