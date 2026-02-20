import { NextRequest } from "next/server";
import { getUserFromRequest, jsonError, jsonOk } from "@/lib/server/auth";
import { uploadDocument } from "@/lib/server/onboarding";

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await getUserFromRequest(req);
    if (user.role !== "student") return jsonError("Forbidden", 403);

    let fileMeta: { name?: string; size?: number } | undefined;
    const contentType = req.headers.get("content-type") || "";
    if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();
      const file = form.get("file");
      if (file && typeof file !== "string") {
        fileMeta = { name: file.name, size: file.size };
      }
    }

    const documents = await uploadDocument(user.uid, user.email, params.id, fileMeta);
    return jsonOk({ message: "Document uploaded", documents });
  } catch (error) {
    return jsonError((error as Error).message, 400);
  }
}
