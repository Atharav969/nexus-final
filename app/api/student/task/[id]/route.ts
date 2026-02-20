import { NextRequest } from "next/server";
import { getUserFromRequest, jsonError, jsonOk } from "@/lib/server/auth";
import { updateTask } from "@/lib/server/onboarding";

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await getUserFromRequest(req);
    if (user.role !== "student") return jsonError("Forbidden", 403);

    const body = await req.json();
    const dashboard = await updateTask(user.uid, user.email, params.id, Boolean(body.completed));
    return jsonOk({ message: "Task updated", dashboard });
  } catch (error) {
    return jsonError((error as Error).message, 400);
  }
}
