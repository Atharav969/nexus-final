"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { CheckCircle2, XCircle } from "lucide-react";
import { useFirebaseSession } from "@/hooks/useFirebaseSession";
import { api } from "@/services/api";
import { DashboardHeader } from "@/components/dashboard-header";
import { Panel } from "@/components/ui/panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

type StageName = "Administrative" | "Digital" | "Campus" | "Academic";
type FeeType = "tuition" | "hostel" | "exam";
type Portal = "erp" | "lms" | "library" | "exam" | "hostel";

type AdminData = {
  summary: { totalStudents: number; highRisk: number; inReview: number; completionRate: number };
  progressByStage: { stage: StageName; completed: number; total: number; progress: number }[];
  reviewPanel: {
    studentUid: string | null;
    studentName: string | null;
    studentEmail: string | null;
    documents: { id: string; name: string; status: "pending" | "submitted" | "approved" | "rejected" }[];
    fees: {
      tuition: { status: string; amountDue: number | null };
      hostel: { status: string; amountDue: number | null };
      exam: { status: string; amountDue: number | null };
    } | null;
    digital: {
      collegeEmailActivated: boolean;
      erpLmsActivated: boolean;
      mfaEnabled: boolean;
      recoveryConfigured: boolean;
      portals: Record<Portal, "inactive" | "pending" | "active" | "blocked">;
      tickets: { id: string; message: string; status: "open" | "resolved"; resolution?: string }[];
    };
    campus: {
      sessions: {
        id: string;
        subject: string;
        kind: "Lecture" | "Practical";
        faculty: string;
        day: string;
        startTime: string;
        endTime: string;
        building: string;
        block: string;
        floor: string;
        room: string;
        batch?: string;
        labAssistant?: string;
        attended: boolean;
        status: "scheduled" | "rescheduled";
        note?: string;
      }[];
    };
    academic: {
      courses: { id: string; name: string; type: "Core" | "Elective"; selected: boolean; approved: boolean }[];
      mentorAssigned: boolean;
      mentorName: string;
      mentorMeetingStatus: "none" | "requested" | "scheduled";
      mentorRequestNote?: string;
      readiness: { lmsReady: boolean; bridgeModulesDone: boolean; materialsReady: boolean };
      diagnostic: { slot: string | null; completed: boolean; score: number | null };
      attendanceBaseline: number;
      riskFlag: boolean;
    };
    admissionConfirmed: boolean;
    pendingRequests: { type: string; body: string }[];
    escalations: { id: string; type: string; body: string; status: string }[];
    administrative: {
      enrollmentNo?: string;
      rollNo?: string;
      complianceVerified: boolean;
      undertakingsAccepted: boolean;
      decision: "pending" | "approved" | "rejected";
      rejectionReason?: string;
    };
    completionCheck: {
      documentsReviewed: boolean;
      enrollmentRollGenerated: boolean;
      complianceDone: boolean;
      studentAdminFlowComplete: boolean;
    };
  };
};

const stageOrder: StageName[] = ["Administrative", "Digital", "Campus", "Academic"];

export default function AdminDashboard() {
  const router = useRouter();
  const { session, loading, logout: firebaseLogout } = useFirebaseSession();
  const [data, setData] = useState<AdminData | null>(null);
  const [selectedStage, setSelectedStage] = useState<StageName>("Administrative");
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [feeDraft, setFeeDraft] = useState({ tuition: "0", hostel: "0", exam: "0" });
  const [enrollmentNo, setEnrollmentNo] = useState("");
  const [rollNo, setRollNo] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [selectedCampusSessionId, setSelectedCampusSessionId] = useState("");
  const [campusEdit, setCampusEdit] = useState({ building: "", block: "", floor: "", room: "", startTime: "", endTime: "", note: "" });
  const [mentorDraft, setMentorDraft] = useState("");
  const [diagnosticSlot, setDiagnosticSlot] = useState("");
  const [attendanceBaseline, setAttendanceBaseline] = useState("75");

  const load = async () => {
    if (!session?.token) return;
    const analytics = await api.adminAnalytics(session.token);
    setData(analytics);
    if (analytics?.reviewPanel?.administrative?.enrollmentNo) setEnrollmentNo(analytics.reviewPanel.administrative.enrollmentNo);
    if (analytics?.reviewPanel?.administrative?.rollNo) setRollNo(analytics.reviewPanel.administrative.rollNo);
  };

  useEffect(() => {
    if (loading) return;
    if (!session || session.role !== "admin") {
      router.push("/login");
      return;
    }
    load();
  }, [loading, session]);

  const handleLogout = async () => {
    await firebaseLogout();
    router.push("/login");
  };

  const orderedProgress = useMemo(() => {
    if (!data) return [];
    return [...data.progressByStage].sort((a, b) => stageOrder.indexOf(a.stage) - stageOrder.indexOf(b.stage));
  }, [data]);

  if (loading) return <main className="p-6">Loading admin panel...</main>;
  if (!data) return <main className="p-6">Loading admin panel...</main>;

  const studentUid = data.reviewPanel.studentUid;
  const canAct = Boolean(session?.token && studentUid);
  const selectedCampusSession = data.reviewPanel.campus?.sessions?.find((s) => s.id === selectedCampusSessionId) || null;
  const academic = data.reviewPanel.academic;
  const feeRows: { key: FeeType; label: string }[] = [
    { key: "tuition", label: "Tuition Fee" },
    { key: "hostel", label: "Hostel Fee" },
    { key: "exam", label: "Exam Fee" }
  ];

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-5 px-4 py-5 md:px-8">
      <DashboardHeader
        title="Admin Command Center"
        subtitle="Use stage buttons to open section controls on the right."
        role="admin"
        onLogout={handleLogout}
      />

      <section className="grid gap-5 lg:grid-cols-[1.05fr_0.95fr]">
        <motion.div className="grid gap-5" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <Panel>
            <p className="text-xs uppercase tracking-wider text-slate-400">Admin Overview</p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              <div className="rounded-xl border border-white/10 bg-white/5 p-3"><p className="text-xs text-slate-400">Students</p><p className="text-xl font-semibold">{data.summary.totalStudents}</p></div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-3"><p className="text-xs text-slate-400">High Risk</p><p className="text-xl font-semibold">{data.summary.highRisk}</p></div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-3"><p className="text-xs text-slate-400">In Review</p><p className="text-xl font-semibold">{data.summary.inReview}</p></div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-3"><p className="text-xs text-slate-400">Completion</p><p className="text-xl font-semibold">{data.summary.completionRate}%</p></div>
            </div>
          </Panel>

          <Panel>
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-indigo-200">Stage-wise Completion</h3>
            <div className="space-y-3">
              {orderedProgress.map((row) => (
                <div key={row.stage} className="rounded-xl border border-white/10 bg-white/5 p-3">
                  <div className="mb-1 flex items-center justify-between text-xs text-slate-300">
                    <span>{row.stage}</span>
                    <span>{row.completed}/{row.total} ({row.progress}%)</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10">
                    <div className="h-2 rounded-full bg-gradient-to-r from-indigo-500 to-cyan-400" style={{ width: `${row.progress}%` }} />
                  </div>
                  <Button className="mt-2 w-full" variant={selectedStage === row.stage ? "primary" : "outline"} onClick={() => setSelectedStage(row.stage)}>
                    Open {row.stage}
                  </Button>
                </div>
              ))}
            </div>
          </Panel>
        </motion.div>

        <motion.div className="grid gap-5" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          {selectedStage === "Administrative" ? (
            <>
              <Panel>
                <h3 className="mb-2 text-sm font-semibold uppercase tracking-wider text-indigo-200">Administrative: Document Verification</h3>
                <div className="space-y-2">
                  {data.reviewPanel.documents.map((doc) => (
                    <div key={doc.id} className="rounded-xl border border-white/10 bg-white/5 p-3">
                      <div className="mb-2 flex items-center justify-between"><p className="text-sm">{doc.name}</p><Badge>{doc.status}</Badge></div>
                      <div className="flex gap-2">
                        <Button variant="outline" disabled={!canAct || busy === `doc-a-${doc.id}`} onClick={async () => {
                          if (!session?.token || !studentUid) return;
                          setBusy(`doc-a-${doc.id}`); const r = await api.adminReviewDocument(session.token, studentUid, doc.id, "approved"); setActionMsg(r.message); await load(); setBusy(null);
                        }}>Approve</Button>
                        <Button variant="outline" disabled={!canAct || busy === `doc-r-${doc.id}`} onClick={async () => {
                          if (!session?.token || !studentUid) return;
                          setBusy(`doc-r-${doc.id}`); const r = await api.adminReviewDocument(session.token, studentUid, doc.id, "rejected"); setActionMsg(r.message); await load(); setBusy(null);
                        }}>Reject</Button>
                      </div>
                    </div>
                  ))}
                </div>
              </Panel>

              <Panel>
                <h3 className="mb-2 text-sm font-semibold uppercase tracking-wider text-cyan-200">Administrative: Enrollment & Roll</h3>
                <div className="grid gap-2">
                  <input value={enrollmentNo} onChange={(e) => setEnrollmentNo(e.target.value)} placeholder="Enrollment number" className="rounded-xl border border-white/20 bg-white/5 px-3 py-2 text-sm" />
                  <input value={rollNo} onChange={(e) => setRollNo(e.target.value)} placeholder="Roll number" className="rounded-xl border border-white/20 bg-white/5 px-3 py-2 text-sm" />
                  <Button disabled={!canAct || busy === "enroll"} onClick={async () => {
                    if (!session?.token || !studentUid) return;
                    setBusy("enroll"); const r = await api.adminAssignEnrollmentRoll(session.token, studentUid, enrollmentNo, rollNo); setActionMsg(r.message); await load(); setBusy(null);
                  }}>Generate & Assign</Button>
                </div>
              </Panel>

              <Panel>
                <h3 className="mb-2 text-sm font-semibold uppercase tracking-wider text-cyan-200">Administrative: Compliance & Undertakings</h3>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={Boolean(data.reviewPanel.administrative?.complianceVerified)} onChange={async (e) => {
                  if (!session?.token || !studentUid) return;
                  const r = await api.adminSetCompliance(session.token, studentUid, e.target.checked, Boolean(data.reviewPanel.administrative?.undertakingsAccepted)); setActionMsg(r.message); await load();
                }} /> Compliance Verified</label>
                <label className="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={Boolean(data.reviewPanel.administrative?.undertakingsAccepted)} onChange={async (e) => {
                  if (!session?.token || !studentUid) return;
                  const r = await api.adminSetCompliance(session.token, studentUid, Boolean(data.reviewPanel.administrative?.complianceVerified), e.target.checked); setActionMsg(r.message); await load();
                }} /> Undertakings Accepted</label>
              </Panel>

              <Panel>
                <h3 className="mb-2 text-sm font-semibold uppercase tracking-wider text-cyan-200">Administrative: Fee Assignment Control</h3>
                <div className="space-y-2">
                  {feeRows.map((row) => (
                    <div key={row.key} className="rounded-xl border border-white/10 bg-white/5 p-3">
                      <div className="mb-2 flex items-center justify-between">
                        <p className="text-sm">{row.label}</p>
                        <Badge>
                          {data.reviewPanel.fees?.[row.key]?.amountDue !== null ? `INR ${data.reviewPanel.fees?.[row.key]?.amountDue}` : "Not assigned"}
                        </Badge>
                      </div>
                      <div className="flex gap-2">
                        <input
                          value={feeDraft[row.key]}
                          onChange={(e) => setFeeDraft((p) => ({ ...p, [row.key]: e.target.value }))}
                          placeholder={`Enter ${row.label.toLowerCase()} amount`}
                          className="w-full rounded-xl border border-white/20 bg-white/5 px-3 py-2 text-sm"
                        />
                        <Button
                          disabled={!canAct || busy === `fee-${row.key}`}
                          onClick={async () => {
                            if (!session?.token || !studentUid) return;
                            const amount = Number(feeDraft[row.key]);
                            if (!Number.isFinite(amount) || amount <= 0) {
                              setActionMsg("Enter a valid fee amount");
                              return;
                            }
                            setBusy(`fee-${row.key}`);
                            const r = await api.adminAssignFee(session.token, studentUid, row.key, amount);
                            setActionMsg(`${row.label} assigned successfully`);
                            await load();
                            setBusy(null);
                            return r;
                          }}
                        >
                          Assign
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </Panel>

              <Panel>
                <h3 className="mb-2 text-sm font-semibold uppercase tracking-wider text-indigo-200">Administrative Completion Check</h3>
                {[
                  { label: "Documents Reviewed", ok: data.reviewPanel.completionCheck.documentsReviewed },
                  { label: "Enrollment & Roll Generated", ok: data.reviewPanel.completionCheck.enrollmentRollGenerated },
                  { label: "Compliance Done", ok: data.reviewPanel.completionCheck.complianceDone },
                  { label: "Student Flow Complete", ok: data.reviewPanel.completionCheck.studentAdminFlowComplete }
                ].map((row) => (
                  <div key={row.label} className="mb-2 flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm">
                    <span>{row.label}</span><Badge className={row.ok ? "border-emerald-300/30 bg-emerald-400/20" : ""}>{row.ok ? "Done" : "Pending"}</Badge>
                  </div>
                ))}
                <div className="mt-2 grid gap-2">
                  <Button disabled={!canAct || busy === "approve"} onClick={async () => {
                    if (!session?.token || !studentUid) return;
                    setBusy("approve"); const r = await api.adminDecision(session.token, studentUid, "approve"); setActionMsg(r.message); await load(); setBusy(null);
                  }}><CheckCircle2 className="mr-2 h-4 w-4" />Approve Student</Button>
                  <input value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} placeholder="Rejection reason" className="rounded-xl border border-white/20 bg-white/5 px-3 py-2 text-sm" />
                  <Button variant="outline" disabled={!canAct || busy === "reject"} onClick={async () => {
                    if (!session?.token || !studentUid) return;
                    setBusy("reject"); const r = await api.adminDecision(session.token, studentUid, "reject", rejectReason); setActionMsg(r.message); await load(); setBusy(null);
                  }}><XCircle className="mr-2 h-4 w-4" />Reject Student</Button>
                </div>
              </Panel>
            </>
          ) : null}

          {selectedStage === "Digital" ? (
            <>
              <Panel>
                <h3 className="mb-2 text-sm font-semibold uppercase tracking-wider text-indigo-200">Digital: Account Activation Control</h3>
                <div className="flex gap-2">
                  <Button disabled={!canAct || busy === "email-on"} onClick={async () => {
                    if (!session?.token || !studentUid) return;
                    setBusy("email-on"); const r = await api.adminDigitalActivation(session.token, studentUid, "collegeEmail", true); setActionMsg(r.message); await load(); setBusy(null);
                  }}>Activate Email</Button>
                  <Button variant="outline" disabled={!canAct || busy === "erp-on"} onClick={async () => {
                    if (!session?.token || !studentUid) return;
                    setBusy("erp-on"); const r = await api.adminDigitalActivation(session.token, studentUid, "erpLms", true); setActionMsg(r.message); await load(); setBusy(null);
                  }}>Activate ERP/LMS</Button>
                </div>
                <p className="mt-2 text-xs text-slate-400">Email: {data.reviewPanel.digital?.collegeEmailActivated ? "Active" : "Pending"} | ERP/LMS: {data.reviewPanel.digital?.erpLmsActivated ? "Active" : "Pending"}</p>
              </Panel>

              <Panel>
                <h3 className="mb-2 text-sm font-semibold uppercase tracking-wider text-cyan-200">Digital: Security Oversight</h3>
                <p className="text-sm">MFA: {data.reviewPanel.digital?.mfaEnabled ? "Enabled" : "Not enabled"}</p>
                <p className="text-sm">Recovery: {data.reviewPanel.digital?.recoveryConfigured ? "Configured" : "Missing"}</p>
              </Panel>

              <Panel>
                <h3 className="mb-2 text-sm font-semibold uppercase tracking-wider text-cyan-200">Digital: Portal Access Matrix</h3>
                <div className="space-y-2">
                  {(Object.keys(data.reviewPanel.digital?.portals || {}) as Portal[]).map((portal) => (
                    <div key={portal} className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm">
                      <span>{portal.toUpperCase()}</span>
                      <div className="flex items-center gap-2">
                        <Badge>{data.reviewPanel.digital.portals[portal]}</Badge>
                        <Button variant="outline" disabled={!canAct || busy === `portal-a-${portal}`} onClick={async () => {
                          if (!session?.token || !studentUid) return;
                          setBusy(`portal-a-${portal}`); const r = await api.adminDigitalPortal(session.token, studentUid, portal, "active"); setActionMsg(r.message); await load(); setBusy(null);
                        }}>Grant</Button>
                        <Button variant="outline" disabled={!canAct || busy === `portal-b-${portal}`} onClick={async () => {
                          if (!session?.token || !studentUid) return;
                          setBusy(`portal-b-${portal}`); const r = await api.adminDigitalPortal(session.token, studentUid, portal, "blocked"); setActionMsg(r.message); await load(); setBusy(null);
                        }}>Block</Button>
                      </div>
                    </div>
                  ))}
                </div>
              </Panel>

              <Panel>
                <h3 className="mb-2 text-sm font-semibold uppercase tracking-wider text-indigo-200">Digital: Ticket Desk</h3>
                <div className="space-y-2">
                  {(data.reviewPanel.digital?.tickets || []).length ? data.reviewPanel.digital.tickets.map((t) => (
                    <div key={t.id} className="rounded-xl border border-white/10 bg-white/5 p-3">
                      <p className="text-sm">{t.message}</p>
                      <p className="text-xs text-slate-400">{t.status}{t.resolution ? ` - ${t.resolution}` : ""}</p>
                      {t.status !== "resolved" ? (
                        <Button className="mt-2" variant="outline" disabled={!canAct || busy === `ticket-${t.id}`} onClick={async () => {
                          if (!session?.token || !studentUid) return;
                          setBusy(`ticket-${t.id}`); const r = await api.adminResolveDigitalTicket(session.token, studentUid, t.id, "Resolved by admin"); setActionMsg(r.message); await load(); setBusy(null);
                        }}>Resolve</Button>
                      ) : null}
                    </div>
                  )) : <p className="text-sm text-slate-300">No digital tickets.</p>}
                </div>
              </Panel>
            </>
          ) : null}

          {selectedStage === "Campus" ? (
            <>
              <Panel>
                <h3 className="mb-2 text-sm font-semibold uppercase tracking-wider text-indigo-200">1. Campus Session Grid</h3>
                <div className="space-y-2">
                  {data.reviewPanel.campus?.sessions?.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => {
                        setSelectedCampusSessionId(s.id);
                        setCampusEdit({
                          building: s.building,
                          block: s.block,
                          floor: s.floor,
                          room: s.room,
                          startTime: s.startTime,
                          endTime: s.endTime,
                          note: s.note || ""
                        });
                      }}
                      className={`w-full rounded-xl border bg-white/5 p-3 text-left ${selectedCampusSessionId === s.id ? "border-cyan-300/40" : "border-white/10"}`}
                    >
                      <div className="flex items-center justify-between">
                        <p className="text-sm">{s.subject} ({s.kind})</p>
                        <Badge>{s.status}</Badge>
                      </div>
                      <p className="mt-1 text-xs text-slate-300">{s.day} {s.startTime}-{s.endTime} | {s.building}-{s.block}-{s.room}</p>
                    </button>
                  ))}
                </div>
              </Panel>

              <Panel>
                <h3 className="mb-2 text-sm font-semibold uppercase tracking-wider text-cyan-200">2. Classroom/Lab Update</h3>
                {selectedCampusSession ? (
                  <div className="grid gap-2">
                    <input value={campusEdit.building} onChange={(e) => setCampusEdit((x) => ({ ...x, building: e.target.value }))} placeholder="Building" className="rounded-xl border border-white/20 bg-white/5 px-3 py-2 text-sm" />
                    <input value={campusEdit.block} onChange={(e) => setCampusEdit((x) => ({ ...x, block: e.target.value }))} placeholder="Block" className="rounded-xl border border-white/20 bg-white/5 px-3 py-2 text-sm" />
                    <input value={campusEdit.floor} onChange={(e) => setCampusEdit((x) => ({ ...x, floor: e.target.value }))} placeholder="Floor" className="rounded-xl border border-white/20 bg-white/5 px-3 py-2 text-sm" />
                    <input value={campusEdit.room} onChange={(e) => setCampusEdit((x) => ({ ...x, room: e.target.value }))} placeholder="Room/Lab" className="rounded-xl border border-white/20 bg-white/5 px-3 py-2 text-sm" />
                    <div className="grid grid-cols-2 gap-2">
                      <input value={campusEdit.startTime} onChange={(e) => setCampusEdit((x) => ({ ...x, startTime: e.target.value }))} placeholder="Start time" className="rounded-xl border border-white/20 bg-white/5 px-3 py-2 text-sm" />
                      <input value={campusEdit.endTime} onChange={(e) => setCampusEdit((x) => ({ ...x, endTime: e.target.value }))} placeholder="End time" className="rounded-xl border border-white/20 bg-white/5 px-3 py-2 text-sm" />
                    </div>
                    <input value={campusEdit.note} onChange={(e) => setCampusEdit((x) => ({ ...x, note: e.target.value }))} placeholder="Update note" className="rounded-xl border border-white/20 bg-white/5 px-3 py-2 text-sm" />
                    <Button disabled={!canAct || busy === "campus-update"} onClick={async () => {
                      if (!session?.token || !studentUid || !selectedCampusSessionId) return;
                      setBusy("campus-update");
                      const r = await api.adminCampusSessionUpdate(session.token, studentUid, selectedCampusSessionId, campusEdit);
                      setActionMsg(r.message);
                      await load();
                      setBusy(null);
                    }}>
                      {busy === "campus-update" ? "Updating..." : "Publish Classroom/Lab Update"}
                    </Button>
                  </div>
                ) : <p className="text-sm text-slate-300">Select a session above to edit building/block/room/time.</p>}
              </Panel>

              <Panel>
                <h3 className="mb-2 text-sm font-semibold uppercase tracking-wider text-cyan-200">3. Attendance Monitor</h3>
                <div className="space-y-2">
                  {data.reviewPanel.campus?.sessions?.map((s) => (
                    <div key={s.id} className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm">
                      <span>{s.subject}</span>
                      <Badge className={s.attended ? "border-emerald-300/30 bg-emerald-400/20" : ""}>{s.attended ? "Marked" : "Pending"}</Badge>
                    </div>
                  ))}
                </div>
              </Panel>

              <Panel>
                <h3 className="mb-2 text-sm font-semibold uppercase tracking-wider text-indigo-200">4. Lab/Room Intelligence</h3>
                <div className="space-y-2">
                  {data.reviewPanel.campus?.sessions?.filter((s) => s.kind === "Practical").map((s) => (
                    <div key={s.id} className="rounded-xl border border-white/10 bg-white/5 p-3 text-sm">
                      <p>{s.subject} | {s.room}</p>
                      <p className="text-xs text-slate-300">Batch: {s.batch || "N/A"} | Assistant: {s.labAssistant || "N/A"}</p>
                    </div>
                  ))}
                </div>
              </Panel>
            </>
          ) : null}

          {selectedStage === "Academic" ? (
            <>
              <Panel>
                <h3 className="mb-2 text-sm font-semibold uppercase tracking-wider text-indigo-200">1. Course Registration Review</h3>
                <div className="space-y-2">
                  {academic.courses.map((course) => (
                    <div key={course.id} className="rounded-xl border border-white/10 bg-white/5 p-3">
                      <div className="flex items-center justify-between">
                        <p className="text-sm">{course.name}</p>
                        <Badge className={course.approved ? "border-emerald-300/30 bg-emerald-400/20" : ""}>
                          {course.approved ? "Approved" : course.selected ? "Selected" : "Not Selected"}
                        </Badge>
                      </div>
                      <div className="mt-2 flex gap-2">
                        <Button
                          variant="outline"
                          disabled={!canAct || busy === `ac-appr-${course.id}`}
                          onClick={async () => {
                            if (!session?.token || !studentUid) return;
                            setBusy(`ac-appr-${course.id}`);
                            const r = await api.adminAcademicCourseDecision(session.token, studentUid, course.id, true);
                            setActionMsg(r.message);
                            await load();
                            setBusy(null);
                          }}
                        >
                          Approve
                        </Button>
                        <Button
                          variant="outline"
                          disabled={!canAct || busy === `ac-rej-${course.id}`}
                          onClick={async () => {
                            if (!session?.token || !studentUid) return;
                            setBusy(`ac-rej-${course.id}`);
                            const r = await api.adminAcademicCourseDecision(session.token, studentUid, course.id, false);
                            setActionMsg(r.message);
                            await load();
                            setBusy(null);
                          }}
                        >
                          Reject
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </Panel>

              <Panel>
                <h3 className="mb-2 text-sm font-semibold uppercase tracking-wider text-cyan-200">2. Mentor Assignment</h3>
                <p className="text-sm">Current mentor: {academic.mentorAssigned ? academic.mentorName : "Not assigned"}</p>
                {academic.mentorRequestNote ? <p className="mt-1 text-xs text-slate-300">Student note: {academic.mentorRequestNote}</p> : null}
                <div className="mt-2 flex gap-2">
                  <input
                    value={mentorDraft}
                    onChange={(e) => setMentorDraft(e.target.value)}
                    placeholder="Mentor name"
                    className="w-full rounded-xl border border-white/20 bg-white/5 px-3 py-2 text-sm"
                  />
                  <Button
                    disabled={!canAct || busy === "mentor-assign"}
                    onClick={async () => {
                      if (!session?.token || !studentUid) return;
                      setBusy("mentor-assign");
                      const r = await api.adminAcademicAssignMentor(session.token, studentUid, mentorDraft.trim() || "Dr. Maya Shah");
                      setActionMsg(r.message);
                      setMentorDraft("");
                      await load();
                      setBusy(null);
                    }}
                  >
                    Assign
                  </Button>
                </div>
              </Panel>

              <Panel>
                <h3 className="mb-2 text-sm font-semibold uppercase tracking-wider text-cyan-200">3. Diagnostic Slot Planner</h3>
                <p className="text-sm">Current slot: {academic.diagnostic.slot || "Not scheduled"}</p>
                <p className="mt-1 text-sm">Diagnostic result: {academic.diagnostic.completed ? `${academic.diagnostic.score ?? 0}%` : "Awaiting student completion"}</p>
                <div className="mt-2 flex gap-2">
                  <input
                    value={diagnosticSlot}
                    onChange={(e) => setDiagnosticSlot(e.target.value)}
                    placeholder="e.g. 2026-02-22 10:00 AM"
                    className="w-full rounded-xl border border-white/20 bg-white/5 px-3 py-2 text-sm"
                  />
                  <Button
                    disabled={!canAct || busy === "diag-slot"}
                    onClick={async () => {
                      if (!session?.token || !studentUid) return;
                      setBusy("diag-slot");
                      const r = await api.adminAcademicSetDiagnostic(session.token, studentUid, diagnosticSlot.trim());
                      setActionMsg(r.message);
                      await load();
                      setBusy(null);
                    }}
                  >
                    Set Slot
                  </Button>
                </div>
              </Panel>

              <Panel>
                <h3 className="mb-2 text-sm font-semibold uppercase tracking-wider text-indigo-200">4. Attendance Baseline & Risk</h3>
                <p className="text-sm">Current baseline: {academic.attendanceBaseline}%</p>
                <p className={`mt-1 text-sm ${academic.riskFlag ? "text-rose-300" : "text-emerald-300"}`}>
                  Risk: {academic.riskFlag ? "At Risk" : "Stable"}
                </p>
                <div className="mt-2 flex gap-2">
                  <input
                    value={attendanceBaseline}
                    onChange={(e) => setAttendanceBaseline(e.target.value)}
                    placeholder="Attendance baseline"
                    className="w-full rounded-xl border border-white/20 bg-white/5 px-3 py-2 text-sm"
                  />
                  <Button
                    disabled={!canAct || busy === "attendance-baseline"}
                    onClick={async () => {
                      if (!session?.token || !studentUid) return;
                      setBusy("attendance-baseline");
                      const baseline = Number(attendanceBaseline);
                      const r = await api.adminAcademicSetAttendanceBaseline(session.token, studentUid, Number.isFinite(baseline) ? baseline : 0);
                      setActionMsg(r.message);
                      await load();
                      setBusy(null);
                    }}
                  >
                    Update
                  </Button>
                </div>
              </Panel>
            </>
          ) : null}

          {actionMsg ? <Panel><p className="text-sm text-cyan-200">{actionMsg}</p></Panel> : null}
        </motion.div>
      </section>
    </main>
  );
}
