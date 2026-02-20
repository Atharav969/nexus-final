export type Role = "student" | "admin";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "";

async function request<T>(path: string, token: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(init?.headers || {})
    },
    cache: "no-store"
  });

  if (!res.ok) {
    const payload = await res.json().catch(() => ({}));
    throw new Error(payload.message || "Request failed");
  }

  return res.json();
}

async function uploadWithForm<T>(path: string, token: string, formData: FormData): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`
    },
    body: formData,
    cache: "no-store"
  });

  if (!res.ok) {
    const payload = await res.json().catch(() => ({}));
    throw new Error(payload.message || "Request failed");
  }

  return res.json();
}

export const api = {
  studentDashboard: (token: string) => request<any>("/api/student/dashboard", token),
  studentTasks: (token: string) => request<any>("/api/student/tasks", token),
  updateTask: (token: string, id: string, completed: boolean) =>
    request<any>(`/api/student/task/${id}`, token, {
      method: "PUT",
      body: JSON.stringify({ completed })
    }),
  uploadDocument: (token: string, documentId: string, file?: File) => {
    if (file) {
      const formData = new FormData();
      formData.append("file", file);
      return uploadWithForm<any>(`/api/student/document/${documentId}/upload`, token, formData);
    }
    return request<any>(`/api/student/document/${documentId}/upload`, token, {
      method: "PUT"
    });
  },
  saveProfile: (token: string, payload: { fullName: string; branch: string; phone: string }) =>
    request<any>("/api/student/profile", token, {
      method: "PUT",
      body: JSON.stringify(payload)
    }),
  payFee: (token: string, type: "tuition" | "hostel" | "exam") =>
    request<any>("/api/student/fees", token, {
      method: "PUT",
      body: JSON.stringify({ type })
    }),
  confirmAdmission: (token: string) =>
    request<any>("/api/student/admission/confirm", token, {
      method: "PUT"
    }),
  chat: (token: string, message: string) =>
    request<any>("/api/chatbot/query", token, {
      method: "POST",
      body: JSON.stringify({ message })
    }),
  adminAnalytics: (token: string) => request<any>("/api/admin/analytics", token),
  adminApprove: (token: string, studentUid: string) =>
    request<any>("/api/admin/approve", token, {
      method: "PUT",
      body: JSON.stringify({ studentUid })
    }),
  adminAssignFee: (token: string, studentUid: string, type: "tuition" | "hostel" | "exam", amount: number) =>
    request<any>("/api/admin/fees/assign", token, {
      method: "PUT",
      body: JSON.stringify({ studentUid, type, amount })
    }),
  adminReviewDocument: (token: string, studentUid: string, docId: string, decision: "approved" | "rejected") =>
    request<any>("/api/admin/document/review", token, {
      method: "PUT",
      body: JSON.stringify({ studentUid, docId, decision })
    }),
  adminAssignEnrollmentRoll: (token: string, studentUid: string, enrollmentNo: string, rollNo: string) =>
    request<any>("/api/admin/enrollment-roll", token, {
      method: "PUT",
      body: JSON.stringify({ studentUid, enrollmentNo, rollNo })
    }),
  adminSetCompliance: (token: string, studentUid: string, complianceVerified: boolean, undertakingsAccepted: boolean) =>
    request<any>("/api/admin/compliance", token, {
      method: "PUT",
      body: JSON.stringify({ studentUid, complianceVerified, undertakingsAccepted })
    }),
  adminDecision: (token: string, studentUid: string, decision: "approve" | "reject", reason?: string) =>
    request<any>("/api/admin/decision", token, {
      method: "PUT",
      body: JSON.stringify({ studentUid, decision, reason })
    }),
  adminResolveEscalation: (token: string, escalationId: string) =>
    request<any>("/api/admin/escalation/resolve", token, {
      method: "PUT",
      body: JSON.stringify({ escalationId })
    }),
  studentDigitalActivate: (token: string, target: "collegeEmail" | "erpLms") =>
    request<any>("/api/student/digital/activate", token, {
      method: "PUT",
      body: JSON.stringify({ target })
    }),
  studentDigitalSecurity: (token: string, mfaEnabled: boolean, recoveryConfigured: boolean) =>
    request<any>("/api/student/digital/security", token, {
      method: "PUT",
      body: JSON.stringify({ mfaEnabled, recoveryConfigured })
    }),
  studentDigitalPortal: (token: string, portal: "erp" | "lms" | "library" | "exam" | "hostel") =>
    request<any>("/api/student/digital/portal", token, {
      method: "PUT",
      body: JSON.stringify({ portal })
    }),
  studentDigitalHelpdesk: (token: string, message: string) =>
    request<any>("/api/student/digital/helpdesk", token, {
      method: "POST",
      body: JSON.stringify({ message })
    }),
  adminDigitalActivation: (token: string, studentUid: string, target: "collegeEmail" | "erpLms", enabled: boolean) =>
    request<any>("/api/admin/digital/activation", token, {
      method: "PUT",
      body: JSON.stringify({ studentUid, target, enabled })
    }),
  adminDigitalPortal: (token: string, studentUid: string, portal: "erp" | "lms" | "library" | "exam" | "hostel", status: "active" | "blocked") =>
    request<any>("/api/admin/digital/portal", token, {
      method: "PUT",
      body: JSON.stringify({ studentUid, portal, status })
    }),
  adminResolveDigitalTicket: (token: string, studentUid: string, ticketId: string, resolution: string) =>
    request<any>("/api/admin/digital/ticket/resolve", token, {
      method: "PUT",
      body: JSON.stringify({ studentUid, ticketId, resolution })
    }),
  studentCampusAttendance: (token: string, sessionId: string) =>
    request<any>("/api/student/campus/attendance", token, {
      method: "PUT",
      body: JSON.stringify({ sessionId })
    }),
  adminCampusSessionUpdate: (
    token: string,
    studentUid: string,
    sessionId: string,
    payload: { building?: string; block?: string; floor?: string; room?: string; startTime?: string; endTime?: string; note?: string }
  ) =>
    request<any>("/api/admin/campus/session", token, {
      method: "PUT",
      body: JSON.stringify({ studentUid, sessionId, ...payload })
    }),
  studentAcademicCourse: (token: string, courseId: string, selected: boolean) =>
    request<any>("/api/student/academic/course", token, {
      method: "PUT",
      body: JSON.stringify({ courseId, selected })
    }),
  studentAcademicMentorRequest: (token: string, note: string) =>
    request<any>("/api/student/academic/mentor", token, {
      method: "PUT",
      body: JSON.stringify({ note })
    }),
  studentAcademicReadiness: (
    token: string,
    payload: { lmsReady?: boolean; bridgeModulesDone?: boolean; materialsReady?: boolean }
  ) =>
    request<any>("/api/student/academic/readiness", token, {
      method: "PUT",
      body: JSON.stringify(payload)
    }),
  studentAcademicDiagnostic: (token: string, score: number) =>
    request<any>("/api/student/academic/diagnostic", token, {
      method: "PUT",
      body: JSON.stringify({ score })
    }),
  adminAcademicCourseDecision: (token: string, studentUid: string, courseId: string, approved: boolean) =>
    request<any>("/api/admin/academic/course", token, {
      method: "PUT",
      body: JSON.stringify({ studentUid, courseId, approved })
    }),
  adminAcademicAssignMentor: (token: string, studentUid: string, mentorName: string) =>
    request<any>("/api/admin/academic/mentor", token, {
      method: "PUT",
      body: JSON.stringify({ studentUid, mentorName })
    }),
  adminAcademicSetDiagnostic: (token: string, studentUid: string, slot: string) =>
    request<any>("/api/admin/academic/diagnostic", token, {
      method: "PUT",
      body: JSON.stringify({ studentUid, slot })
    }),
  adminAcademicSetAttendanceBaseline: (token: string, studentUid: string, attendanceBaseline: number) =>
    request<any>("/api/admin/academic/attendance", token, {
      method: "PUT",
      body: JSON.stringify({ studentUid, attendanceBaseline })
    })
};
