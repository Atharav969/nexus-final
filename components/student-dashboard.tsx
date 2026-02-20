"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { CheckCircle2, MessageSquare, UploadCloud } from "lucide-react";
import { useFirebaseSession } from "@/hooks/useFirebaseSession";
import { api } from "@/services/api";
import { DashboardHeader } from "@/components/dashboard-header";
import { Panel } from "@/components/ui/panel";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ChatPanel } from "@/components/chat-panel";

type StageName = "Administrative" | "Digital" | "Campus" | "Academic";
type FeeType = "tuition" | "hostel" | "exam";
type Portal = "erp" | "lms" | "library" | "exam" | "hostel";

type PersonalInfo = { fullName: string; branch: string; phone: string; verified: boolean };
type FeeEntry = { status: "pending" | "partial" | "paid"; amountDue: number | null; currency: "INR"; assignedAt?: string; paidAt?: string };
type DocItem = { id: string; name: string; status: "pending" | "submitted" | "approved" | "rejected"; fileName?: string; fileSizeKb?: number; uploadedAt?: string };
type Msg = { id: string; role: "assistant" | "student"; text: string; escalated?: boolean };
type DigitalState = {
  collegeEmailActivated: boolean;
  erpLmsActivated: boolean;
  mfaEnabled: boolean;
  recoveryConfigured: boolean;
  portals: Record<Portal, "inactive" | "pending" | "active" | "blocked">;
  tickets: { id: string; message: string; status: "open" | "resolved"; resolution?: string; createdAt: string }[];
};
type CampusSession = {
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
};
type AcademicCourse = { id: string; name: string; type: "Core" | "Elective"; selected: boolean; approved: boolean };
type AcademicState = {
  courses: AcademicCourse[];
  mentorAssigned: boolean;
  mentorName: string;
  mentorMeetingStatus: "none" | "requested" | "scheduled";
  mentorRequestNote?: string;
  readiness: { lmsReady: boolean; bridgeModulesDone: boolean; materialsReady: boolean };
  diagnostic: { slot: string | null; completed: boolean; score: number | null };
  attendanceBaseline: number;
  riskFlag: boolean;
};
type MapSpot = {
  key: string;
  name: string;
  x: string;
  y: string;
  type: "Academic" | "Lab" | "Facility";
  rooms: string[];
  note: string;
};
type CampusMapSpot = {
  key: string;
  name: string;
  x: string;
  y: string;
  rooms: string[];
  note: string;
};

  type Dashboard = {
  student: {
    id?: string;
    name: string;
    mentor: string;
    progress: number;
    onboardingStatus?: string;
    editingLocked?: boolean;
    reminders: { id: string; text: string; dueAt: string; done: boolean }[];
    notifications: { id: string; title: string; body: string; priority: string }[];
    personalInfo?: PersonalInfo;
    documents: DocItem[];
    fees: { tuition: FeeEntry; hostel: FeeEntry; exam: FeeEntry };
    admissionConfirmed: boolean;
    digital?: DigitalState;
    campus?: { sessions: CampusSession[] };
    academic?: AcademicState;
  };
  stageProgress: { stage: StageName; completed: number; total: number; progress: number }[];
  tasksByStage: { stage: StageName; tasks: { id: string; title: string; completed: boolean; dueAt: string }[] }[];
  chat: Msg[];
};

const stageOrder: StageName[] = ["Administrative", "Digital", "Campus", "Academic"];
const defaultDigital: DigitalState = {
  collegeEmailActivated: false,
  erpLmsActivated: false,
  mfaEnabled: false,
  recoveryConfigured: false,
  portals: { erp: "inactive", lms: "inactive", library: "inactive", exam: "inactive", hostel: "inactive" },
  tickets: []
};
const defaultAcademic: AcademicState = {
  courses: [],
  mentorAssigned: false,
  mentorName: "",
  mentorMeetingStatus: "none",
  readiness: { lmsReady: false, bridgeModulesDone: false, materialsReady: false },
  diagnostic: { slot: null, completed: false, score: null },
  attendanceBaseline: 0,
  riskFlag: false
};
const academicMapSpots: MapSpot[] = [
  { key: "block-a", name: "Block A", x: "18%", y: "24%", type: "Academic", rooms: ["A-101", "A-102", "A-201", "A-204"], note: "Core theory classrooms" },
  { key: "block-b", name: "Block B", x: "41%", y: "18%", type: "Academic", rooms: ["B-101", "B-102", "B-201", "B-202"], note: "First-year lecture rooms" },
  { key: "lab-building", name: "Lab Building", x: "67%", y: "24%", type: "Lab", rooms: ["CL-01", "CL-02", "PHY-LAB-2", "EE-LAB-1"], note: "Programming and science labs" },
  { key: "library", name: "Library", x: "77%", y: "47%", type: "Facility", rooms: ["LIB-GF", "LIB-REF", "LIB-DIGITAL"], note: "Digital and reference resources" },
  { key: "auditorium", name: "Auditorium", x: "53%", y: "49%", type: "Facility", rooms: ["AUD-01"], note: "Seminars and orientation events" },
  { key: "playground", name: "Playground", x: "24%", y: "63%", type: "Facility", rooms: ["PG-TRACK", "PG-COURT"], note: "Sports and activity area" },
  { key: "admin-block", name: "Admin Block", x: "46%", y: "68%", type: "Facility", rooms: ["ADM-01", "ADM-HELPDESK"], note: "Admissions and approvals" },
  { key: "parking", name: "Parking", x: "73%", y: "72%", type: "Facility", rooms: ["P1", "P2", "Visitor Bay"], note: "Student and visitor parking" }
];
const campusMapSpots: CampusMapSpot[] = [
  { key: "block-a", name: "Block A", x: "18%", y: "24%", rooms: ["A-101", "A-102", "A-201", "A-204"], note: "Usually used for core first-year lectures" },
  { key: "block-b", name: "Block B", x: "40%", y: "20%", rooms: ["B-101", "B-102", "B-201", "B-203"], note: "Mathematics and physics classrooms" },
  { key: "lab-building", name: "Lab Building", x: "66%", y: "24%", rooms: ["CL-01", "CL-02", "PHY-LAB-2", "EE-LAB-1"], note: "Programming and practical sessions" },
  { key: "library", name: "Library", x: "79%", y: "46%", rooms: ["LIB-GF", "LIB-REF", "LIB-DIGITAL"], note: "Study resources and digital stack" },
  { key: "auditorium", name: "Auditorium", x: "52%", y: "48%", rooms: ["AUD-01"], note: "Orientation and events" },
  { key: "playground", name: "Playground", x: "23%", y: "64%", rooms: ["PG-TRACK", "PG-COURT"], note: "Sports and physical activities" },
  { key: "admin-block", name: "Admin Block", x: "46%", y: "68%", rooms: ["ADM-01", "ADM-HELPDESK"], note: "Admin approvals and desk" },
  { key: "parking", name: "Parking", x: "73%", y: "72%", rooms: ["P1", "P2", "Visitor Bay"], note: "Two-wheeler and visitor parking" }
];

export default function StudentDashboard() {
  const router = useRouter();
  const { session, loading, logout: firebaseLogout } = useFirebaseSession();
  const [data, setData] = useState<Dashboard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedStage, setSelectedStage] = useState<StageName>("Administrative");
  const [showChat, setShowChat] = useState(false);
  const [showIdCard, setShowIdCard] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [payingFee, setPayingFee] = useState<FeeType | null>(null);
  const [selectedFee, setSelectedFee] = useState<FeeType | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [uploadingDocId, setUploadingDocId] = useState<string | null>(null);
  const [helpdeskMsg, setHelpdeskMsg] = useState("");
  const [mentorNote, setMentorNote] = useState("");
  const [diagnosticScore, setDiagnosticScore] = useState("0");
  const [selectedMapSpot, setSelectedMapSpot] = useState<MapSpot>(academicMapSpots[0]);
  const [showCampusMap, setShowCampusMap] = useState(false);
  const [selectedCampusSpot, setSelectedCampusSpot] = useState<CampusMapSpot>(campusMapSpots[0]);
  const [profileForm, setProfileForm] = useState<PersonalInfo>({ fullName: "", branch: "Computer Science", phone: "", verified: false });
  const [security, setSecurity] = useState({ mfaEnabled: false, recoveryConfigured: false });
  const inputRefs = { "doc-1": useRef<HTMLInputElement | null>(null), "doc-2": useRef<HTMLInputElement | null>(null), "doc-3": useRef<HTMLInputElement | null>(null) };

  const fetchDashboard = async () => {
    if (!session?.token) return;
    try {
      const dashboard = await api.studentDashboard(session.token);
      setData(dashboard);
      setProfileForm({
        fullName: dashboard.student.personalInfo?.fullName || "",
        branch: dashboard.student.personalInfo?.branch || "Computer Science",
        phone: dashboard.student.personalInfo?.phone || "",
        verified: Boolean(dashboard.student.personalInfo?.verified)
      });
      const d = dashboard.student.digital || defaultDigital;
      setSecurity({ mfaEnabled: d.mfaEnabled, recoveryConfigured: d.recoveryConfigured });
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const runAction = async <T,>(action: () => Promise<T>, onDone?: (result: T) => Promise<void> | void) => {
    try {
      const result = await action();
      await onDone?.(result);
    } catch (err) {
      setToast((err as Error).message || "Action failed");
    }
  };

  const downloadTextFile = (name: string, content: string) => {
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.click();
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    if (loading) return;
    if (!session || session.role !== "student") {
      router.push("/login");
      return;
    }
    fetchDashboard();
  }, [loading, session]);

  const orderedStages = useMemo(() => {
    if (!data) return [];
    return [...data.stageProgress].sort((a, b) => stageOrder.indexOf(a.stage) - stageOrder.indexOf(b.stage));
  }, [data]);

  const onboardingInsights = useMemo(() => {
    if (!data) {
      return { total: 0, done: 0, pending: 0, currentStage: "Administrative", nextTask: "No task", upcoming: [] as string[] };
    }
    const all = data.tasksByStage.flatMap((s) => s.tasks);
    const done = all.filter((t) => t.completed).length;
    const pending = Math.max(0, all.length - done);
    const currentStage = data.stageProgress.find((s) => s.progress < 100)?.stage || "Academic";
    const nextTask = all.find((t) => !t.completed)?.title || "All tasks completed";
    const upcoming = all.filter((t) => !t.completed).slice(0, 3).map((t) => `${t.title} (${t.dueAt})`);
    return { total: all.length, done, pending, currentStage, nextTask, upcoming };
  }, [data]);

  const adminTasks = useMemo(() => data?.tasksByStage.find((s) => s.stage === "Administrative")?.tasks || [], [data]);
  const digital = data?.student.digital || defaultDigital;
  const campusSessions = data?.student.campus?.sessions || [];
  const academic = data?.student.academic || defaultAcademic;
  const todayName = new Date().toLocaleDateString("en-US", { weekday: "long" });
  const todaysSessions = campusSessions.filter((s) => s.day === todayName);
  const upcomingSession = campusSessions.find((s) => !s.attended) || null;
  const weeklyDays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const idCardStatus = data?.student?.onboardingStatus === "Active" ? "Allotted" : "Pending";
  const simulatedIdNumber = `NX-${(data?.student?.id || session?.uid || "0000").slice(0, 6).toUpperCase()}`;
  const isLocked = Boolean(data?.student?.editingLocked);

  const pickCampusSpotFromSession = (sessionItem: CampusSession | null): CampusMapSpot => {
    if (!sessionItem) return campusMapSpots[0];
    const building = sessionItem.building.toLowerCase();
    if (building.includes("lab")) return campusMapSpots.find((s) => s.key === "lab-building") || campusMapSpots[0];
    if (building.includes("library")) return campusMapSpots.find((s) => s.key === "library") || campusMapSpots[0];
    if (building.includes("academic") && sessionItem.block.toLowerCase() === "a") return campusMapSpots.find((s) => s.key === "block-a") || campusMapSpots[0];
    if (building.includes("academic") && sessionItem.block.toLowerCase() === "b") return campusMapSpots.find((s) => s.key === "block-b") || campusMapSpots[0];
    return campusMapSpots[0];
  };

  const handleLogout = async () => {
    await firebaseLogout();
    router.push("/login");
  };

  if (loading) return <main className="p-6">Loading dashboard...</main>;
  if (!data) return <main className="p-6">{error || "Loading dashboard..."}</main>;

  const feeEntries: { key: FeeType; label: string }[] = [
    { key: "tuition", label: "Tuition Fee" },
    { key: "hostel", label: "Hostel Fee" },
    { key: "exam", label: "Exam Fee" }
  ];

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-5 px-4 py-5 md:px-8">
      <DashboardHeader
        title={`Welcome back, ${data.student.name}`}
        subtitle="Choose a stage below to open its functional section on the right."
        role="student"
        onLogout={handleLogout}
      />

      <section className="grid gap-5 lg:grid-cols-[1.05fr_0.95fr]">
        <motion.div className="grid gap-5" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <Panel>
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs uppercase tracking-wider text-slate-400">Overall Onboarding Progress</p>
              <Badge>{data.student.progress}%</Badge>
            </div>
            <div className="h-2 rounded-full bg-white/10">
              <div className="h-2 rounded-full bg-gradient-to-r from-indigo-500 to-cyan-400" style={{ width: `${data.student.progress}%` }} />
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                <p className="text-xs uppercase tracking-wide text-slate-400">Completed</p>
                <p className="mt-1 text-lg font-semibold">{onboardingInsights.done}/{onboardingInsights.total}</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                <p className="text-xs uppercase tracking-wide text-slate-400">Pending</p>
                <p className="mt-1 text-lg font-semibold">{onboardingInsights.pending}</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                <p className="text-xs uppercase tracking-wide text-slate-400">Current Stage</p>
                <p className="mt-1 text-sm text-slate-200">{onboardingInsights.currentStage}</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                <p className="text-xs uppercase tracking-wide text-slate-400">Next Task</p>
                <p className="mt-1 text-sm text-slate-200">{onboardingInsights.nextTask}</p>
              </div>
            </div>
            <div className="mt-3 rounded-xl border border-white/10 bg-white/5 p-3">
              <p className="text-xs uppercase tracking-wide text-slate-400">Upcoming Deadlines</p>
              <div className="mt-2 space-y-1">
                {onboardingInsights.upcoming.length ? onboardingInsights.upcoming.map((item) => (
                  <p key={item} className="text-xs text-slate-300">{item}</p>
                )) : <p className="text-xs text-slate-300">No pending deadlines.</p>}
              </div>
            </div>
          </Panel>

          <Panel>
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-indigo-200">Stage-wise Completion</h3>
            <div className="space-y-3">
              {orderedStages.map((row) => (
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

        <motion.div className="grid gap-5" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          {selectedStage === "Administrative" ? (
            <>
              <Panel>
                <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-indigo-200">Administrative Section</h3>
                <div className="space-y-2">
                  {adminTasks.map((task) => (
                    <div key={task.id} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm flex items-center justify-between">
                      <span>{task.title}</span>
                      <Badge className={task.completed ? "border-emerald-300/30 bg-emerald-400/20" : ""}>{task.completed ? "Completed" : "Pending"}</Badge>
                    </div>
                  ))}
                </div>
              </Panel>

              <Panel>
                <h4 className="mb-3 text-sm font-semibold text-cyan-200">1. Personal Information Verification</h4>
                <div className="grid gap-2">
                  <input value={profileForm.fullName} onChange={(e) => setProfileForm((s) => ({ ...s, fullName: e.target.value }))} placeholder="Full name" className="rounded-xl border border-white/20 bg-white/5 px-3 py-2 text-sm" />
                  <input value={profileForm.branch} onChange={(e) => setProfileForm((s) => ({ ...s, branch: e.target.value }))} placeholder="Branch" className="rounded-xl border border-white/20 bg-white/5 px-3 py-2 text-sm" />
                  <input value={profileForm.phone} onChange={(e) => setProfileForm((s) => ({ ...s, phone: e.target.value }))} placeholder="Phone number" className="rounded-xl border border-white/20 bg-white/5 px-3 py-2 text-sm" />
                  <Button disabled={savingProfile} onClick={async () => {
                    if (!session?.token) return;
                    setSavingProfile(true);
                    await runAction(
                      () => api.saveProfile(session.token, { fullName: profileForm.fullName, branch: profileForm.branch, phone: profileForm.phone }),
                      async (result: any) => {
                        setToast(result.message);
                        await fetchDashboard();
                      }
                    );
                    setSavingProfile(false);
                  }}>{savingProfile ? "Saving..." : "Verify Personal Information"}</Button>
                </div>
              </Panel>

              <Panel>
                <h4 className="mb-3 text-sm font-semibold text-cyan-200">2. Academic Document Upload (AI‑OCR)</h4>
                <div className="space-y-2">
                  {data.student.documents.map((doc) => (
                    <div key={doc.id} className="rounded-xl border border-white/10 bg-white/5 p-3">
                      <div className="flex items-center justify-between"><p className="text-sm">{doc.name}</p><Badge className={doc.status === "approved" ? "border-emerald-300/30 bg-emerald-400/20" : ""}>{doc.status}</Badge></div>
                      {doc.fileName ? <p className="mt-1 text-xs text-slate-400">{doc.fileName} ({doc.fileSizeKb} KB)</p> : null}
                      <input ref={inputRefs[doc.id as "doc-1" | "doc-2" | "doc-3"]} type="file" className="hidden" onChange={async (e) => {
                        const file = e.target.files?.[0]; if (!file || !session?.token) return;
                        setUploadingDocId(doc.id);
                        await runAction(
                          () => api.uploadDocument(session.token, doc.id, file),
                          async () => {
                            setToast(`${doc.name} uploaded successfully.`);
                            await fetchDashboard();
                          }
                        );
                        setUploadingDocId(null);
                      }} />
                      <Button variant="outline" className="mt-2 gap-2" disabled={uploadingDocId === doc.id} onClick={() => inputRefs[doc.id as "doc-1" | "doc-2" | "doc-3"].current?.click()}>
                        <UploadCloud className="h-4 w-4" />{uploadingDocId === doc.id ? "Uploading..." : "Choose File & Upload"}
                      </Button>
                    </div>
                  ))}
                </div>
              </Panel>

              <Panel>
                <h4 className="mb-3 text-sm font-semibold text-cyan-200">3. Fee Payment Module</h4>
                <div className="space-y-2">
                  {feeEntries.map((fee) => (
                    <button key={fee.key} onClick={() => setSelectedFee(fee.key)} className={`w-full rounded-xl border bg-white/5 p-3 text-left text-sm ${selectedFee === fee.key ? "border-cyan-300/40" : "border-white/10"}`}>
                      <div className="flex items-center justify-between">
                        <div><p>{fee.label}</p><p className="text-xs text-slate-400">Status: {data.student.fees[fee.key].status} | {data.student.fees[fee.key].amountDue !== null ? `INR ${data.student.fees[fee.key].amountDue}` : "Awaiting admin amount"}</p></div>
                        <Badge>{selectedFee === fee.key ? "Opened" : "Open"}</Badge>
                      </div>
                    </button>
                  ))}
                </div>
                {selectedFee ? (
                  <div className="mt-3 rounded-xl border border-white/10 bg-white/5 p-3">
                    {data.student.fees[selectedFee].amountDue === null ? <p className="text-xs text-slate-400">Admin has not assigned amount yet.</p> : <>
                      <p className="text-xs text-slate-300">Amount due: INR {data.student.fees[selectedFee].amountDue}</p>
                      <div className="mt-2 flex gap-2">
                        <Button disabled={data.student.fees[selectedFee].status === "paid" || payingFee === selectedFee} onClick={async () => {
                          if (!session?.token) return;
                          setPayingFee(selectedFee);
                          await runAction(
                            () => api.payFee(session.token, selectedFee),
                            async (result: any) => {
                              setToast(result.message);
                              await fetchDashboard();
                            }
                          );
                          setPayingFee(null);
                        }}>{data.student.fees[selectedFee].status === "paid" ? "Paid" : payingFee === selectedFee ? "Processing..." : "Pay Now"}</Button>
                        <Button
                          variant="outline"
                          onClick={() => {
                            const fee = data.student.fees[selectedFee];
                            downloadTextFile(
                              `nexus-${selectedFee}-challan.txt`,
                              `NEXUS Fee Challan\nType: ${selectedFee}\nAmount: INR ${fee.amountDue ?? 0}\nStatus: ${fee.status}\nStudent: ${data.student.name}`
                            );
                            setToast(`Challan downloaded for ${selectedFee}`);
                          }}
                        >
                          Download Challan
                        </Button>
                      </div>
                    </>}
                  </div>
                ) : null}
              </Panel>

              <Panel>
                <h4 className="mb-3 text-sm font-semibold text-cyan-200">4. Admission Confirmation</h4>
                <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                  <div className="mb-3 flex items-center justify-between"><p className="text-sm">Admission status</p><Badge className={data.student.admissionConfirmed ? "border-emerald-300/30 bg-emerald-400/20" : ""}>{data.student.admissionConfirmed ? "Confirmed" : "Pending"}</Badge></div>
                  <Button disabled={confirming || data.student.admissionConfirmed} onClick={async () => {
                    if (!session?.token) return;
                    setConfirming(true); try { const result = await api.confirmAdmission(session.token); setToast(result.message); await fetchDashboard(); } catch (err) { setToast((err as Error).message); } finally { setConfirming(false); }
                  }}>{data.student.admissionConfirmed ? "Admission Confirmed" : confirming ? "Confirming..." : "Confirm Admission"}</Button>
                </div>
                <div className="mt-3 rounded-xl border border-white/10 bg-white/5 p-3">
                  <div className="mb-2 flex items-center justify-between"><p className="text-sm">Student ID Card</p><Badge className={idCardStatus === "Allotted" ? "border-emerald-300/30 bg-emerald-400/20" : ""}>{idCardStatus}</Badge></div>
                  {idCardStatus === "Allotted" ? <><p className="text-xs text-slate-300">ID Card Number: {simulatedIdNumber}</p><div className="mt-2 flex gap-2"><Button variant="outline" onClick={() => {
                    setShowIdCard(true);
                    setToast(`ID card ${simulatedIdNumber} opened.`);
                  }}>View ID Card</Button><Button onClick={() => {
                    downloadTextFile(`nexus-id-${simulatedIdNumber}.txt`, `NEXUS Student ID\nName: ${data.student.name}\nID: ${simulatedIdNumber}\nStatus: Active`);
                    setToast(`ID card ${simulatedIdNumber} downloaded.`);
                  }}>Download ID</Button></div></> : <p className="text-xs text-slate-400">ID card will be allotted after admin approval.</p>}
                </div>
              </Panel>
            </>
          ) : null}

          {selectedStage === "Digital" ? (
            <>
              <Panel>
                <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-indigo-200">Digital Section</h3>
                <p className="text-xs text-slate-400">4 linked subsections with admin-relatable actions.</p>
              </Panel>

              <Panel>
                <h4 className="mb-3 text-sm font-semibold text-cyan-200">1. Account Activation</h4>
                <div className="grid gap-2">
                  <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 p-3 text-sm"><span>College Email</span><Badge>{digital.collegeEmailActivated ? "Active" : "Pending"}</Badge></div>
                  <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 p-3 text-sm"><span>ERP/LMS</span><Badge>{digital.erpLmsActivated ? "Active" : "Pending"}</Badge></div>
                  <div className="flex gap-2">
                    <Button
                      disabled={digital.collegeEmailActivated}
                      onClick={async () => {
                        if (!session?.token) return;
                        await runAction(
                          () => api.studentDigitalActivate(session.token, "collegeEmail"),
                          async (r: any) => {
                            setToast(r.message);
                            await fetchDashboard();
                          }
                        );
                      }}
                    >
                      Activate Email
                    </Button>
                    <Button
                      disabled={digital.erpLmsActivated}
                      variant="outline"
                      onClick={async () => {
                        if (!session?.token) return;
                        await runAction(
                          () => api.studentDigitalActivate(session.token, "erpLms"),
                          async (r: any) => {
                            setToast(r.message);
                            await fetchDashboard();
                          }
                        );
                      }}
                    >
                      Activate ERP/LMS
                    </Button>
                  </div>
                </div>
              </Panel>

              <Panel>
                <h4 className="mb-3 text-sm font-semibold text-cyan-200">2. Security Setup</h4>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={security.mfaEnabled} onChange={(e) => setSecurity((s) => ({ ...s, mfaEnabled: e.target.checked }))} /> Enable MFA</label>
                <label className="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={security.recoveryConfigured} onChange={(e) => setSecurity((s) => ({ ...s, recoveryConfigured: e.target.checked }))} /> Configure Recovery</label>
                <Button
                  className="mt-3"
                  onClick={async () => {
                    if (!session?.token) return;
                    await runAction(
                      () => api.studentDigitalSecurity(session.token, security.mfaEnabled, security.recoveryConfigured),
                      async (r: any) => {
                        setToast(r.message);
                        await fetchDashboard();
                      }
                    );
                  }}
                >
                  Save Security Setup
                </Button>
              </Panel>

              <Panel>
                <h4 className="mb-3 text-sm font-semibold text-cyan-200">3. Portal Access Matrix</h4>
                <div className="space-y-2">
                  {(Object.keys(digital.portals) as Portal[]).map((portal) => (
                    <div key={portal} className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 p-3 text-sm">
                      <span>{portal.toUpperCase()} Portal</span>
                      <div className="flex items-center gap-2">
                        <Badge>{digital.portals[portal]}</Badge>
                        <Button
                          variant="outline"
                          disabled={digital.portals[portal] === "active"}
                          onClick={async () => {
                            if (!session?.token) return;
                            await runAction(
                              () => api.studentDigitalPortal(session.token, portal),
                              async (r: any) => {
                                setToast(r.message);
                                await fetchDashboard();
                              }
                            );
                          }}
                        >
                          Request Access
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </Panel>

              <Panel>
                <h4 className="mb-3 text-sm font-semibold text-cyan-200">4. Digital Helpdesk</h4>
                <textarea value={helpdeskMsg} onChange={(e) => setHelpdeskMsg(e.target.value)} placeholder="Describe your digital issue..." className="w-full rounded-xl border border-white/20 bg-white/5 px-3 py-2 text-sm" />
                <Button
                  className="mt-2"
                  onClick={async () => {
                    if (!session?.token) return;
                    if (!helpdeskMsg.trim()) {
                      setToast("Please enter your issue before raising a ticket.");
                      return;
                    }
                    await runAction(
                      () => api.studentDigitalHelpdesk(session.token, helpdeskMsg.trim()),
                      async (r: any) => {
                        setToast(r.message);
                        setHelpdeskMsg("");
                        await fetchDashboard();
                      }
                    );
                  }}
                >
                  Raise Ticket
                </Button>
                <div className="mt-3 space-y-2">
                  {digital.tickets.map((t) => (
                    <div key={t.id} className="rounded-xl border border-white/10 bg-white/5 p-3 text-sm">
                      <p>{t.message}</p>
                      <p className="text-xs text-slate-400">{t.status}{t.resolution ? ` - ${t.resolution}` : ""}</p>
                    </div>
                  ))}
                </div>
              </Panel>
            </>
          ) : null}

          {selectedStage === "Campus" ? (
            <>
              <Panel>
                <h3 className="mb-2 text-sm font-semibold uppercase tracking-wider text-indigo-200">1. Today&apos;s Schedule</h3>
                <div className="space-y-2">
                  {todaysSessions.length ? todaysSessions.map((s) => (
                    <div key={s.id} className="rounded-xl border border-white/10 bg-white/5 p-3">
                      <div className="flex items-center justify-between">
                        <p className="text-sm">{s.subject} ({s.kind})</p>
                        <Badge className={s.attended ? "border-emerald-300/30 bg-emerald-400/20" : ""}>{s.attended ? "Attended" : "Pending"}</Badge>
                      </div>
                      <p className="mt-1 text-xs text-slate-300">{s.startTime}-{s.endTime} | {s.building} / {s.block} / {s.room}</p>
                      <p className="text-xs text-slate-400">Faculty: {s.faculty}</p>
                      <Button className="mt-2" variant="outline" disabled={s.attended || isLocked} onClick={async () => {
                        if (!session?.token) return;
                        await runAction(
                          () => api.studentCampusAttendance(session.token, s.id),
                          async (r: any) => {
                            setToast(r.message);
                            await fetchDashboard();
                          }
                        );
                      }}>{s.attended ? "Marked" : "Mark Attendance"}</Button>
                    </div>
                  )) : <p className="text-sm text-slate-300">No sessions scheduled for today.</p>}
                </div>
              </Panel>

              <Panel>
                <h3 className="mb-2 text-sm font-semibold uppercase tracking-wider text-cyan-200">2. Weekly Timetable</h3>
                <div className="space-y-2">
                  {weeklyDays.map((d) => {
                    const sessions = campusSessions.filter((s) => s.day === d);
                    return (
                      <div key={d} className="rounded-xl border border-white/10 bg-white/5 p-3">
                        <p className="text-sm font-medium">{d}</p>
                        {sessions.length ? sessions.map((s) => (
                          <p key={s.id} className="mt-1 text-xs text-slate-300">{s.startTime}-{s.endTime} | {s.subject} ({s.kind}) | {s.building}-{s.block}-{s.room}</p>
                        )) : <p className="mt-1 text-xs text-slate-400">No classes</p>}
                      </div>
                    );
                  })}
                </div>
              </Panel>

              <Panel>
                <h3 className="mb-2 text-sm font-semibold uppercase tracking-wider text-cyan-200">3. Venue Intelligence</h3>
                {upcomingSession ? (
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-sm">
                    <p>Next: {upcomingSession.subject} ({upcomingSession.kind})</p>
                    <p className="mt-1 text-xs text-slate-300">{upcomingSession.day} {upcomingSession.startTime}-{upcomingSession.endTime}</p>
                    <p className="text-xs text-slate-300">Building {upcomingSession.building}, Block {upcomingSession.block}, Floor {upcomingSession.floor}, Room {upcomingSession.room}</p>
                    <Button className="mt-2" variant="outline" onClick={() => {
                      setSelectedCampusSpot(pickCampusSpotFromSession(upcomingSession));
                      setShowCampusMap(true);
                      setToast(`Campus map opened for ${upcomingSession.building} ${upcomingSession.block}`);
                    }}>Open Map</Button>
                  </div>
                ) : <p className="text-sm text-slate-300">No upcoming sessions.</p>}
              </Panel>

              <Panel>
                <h3 className="mb-2 text-sm font-semibold uppercase tracking-wider text-indigo-200">4. Lab Allocation & Alerts</h3>
                <div className="space-y-2">
                  {campusSessions.filter((s) => s.kind === "Practical").map((s) => (
                    <div key={s.id} className="rounded-xl border border-white/10 bg-white/5 p-3 text-sm">
                      <p>{s.subject} | Batch: {s.batch || "N/A"}</p>
                      <p className="text-xs text-slate-300">Lab: {s.room} | Assistant: {s.labAssistant || "N/A"}</p>
                      {s.status === "rescheduled" ? <p className="mt-1 text-xs text-amber-300">Room/time updated by admin{ s.note ? `: ${s.note}` : "" }</p> : null}
                    </div>
                  ))}
                </div>
              </Panel>
            </>
          ) : null}

          {selectedStage === "Academic" ? (
            <>
              <Panel>
                <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-indigo-200">1. Course Registration</h3>
                <div className="space-y-2">
                  {academic.courses.map((course) => (
                    <div key={course.id} className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 p-3">
                      <div>
                        <p className="text-sm">{course.name}</p>
                        <p className="text-xs text-slate-400">{course.type}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className={course.approved ? "border-emerald-300/30 bg-emerald-400/20" : ""}>
                          {course.approved ? "Approved" : course.selected ? "Selected" : "Not Selected"}
                        </Badge>
                        <Button
                          variant="outline"
                          onClick={async () => {
                            if (!session?.token) return;
                            await runAction(
                              () => api.studentAcademicCourse(session.token, course.id, !course.selected),
                              async (result: any) => {
                                setToast(result.message);
                                await fetchDashboard();
                              }
                            );
                          }}
                        >
                          {course.selected ? "Unselect" : "Select"}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </Panel>

              <Panel>
                <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-cyan-200">2. Mentor Connect</h3>
                <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                  <p className="text-sm">Mentor: {academic.mentorAssigned ? academic.mentorName : "Not assigned yet"}</p>
                  <p className="mt-1 text-xs text-slate-400">Meeting status: {academic.mentorMeetingStatus}</p>
                  <textarea
                    value={mentorNote}
                    onChange={(e) => setMentorNote(e.target.value)}
                    placeholder="Add note for mentor meeting request..."
                    className="mt-2 w-full rounded-xl border border-white/20 bg-white/5 px-3 py-2 text-sm"
                  />
                  <Button
                    className="mt-2"
                    onClick={async () => {
                      if (!session?.token) return;
                      await runAction(
                        () => api.studentAcademicMentorRequest(session.token, mentorNote.trim()),
                        async (result: any) => {
                          setToast(result.message);
                          setMentorNote("");
                          await fetchDashboard();
                        }
                      );
                    }}
                  >
                    Request Mentor Session
                  </Button>
                </div>
              </Panel>

              <Panel>
                <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-cyan-200">3. Academic Readiness</h3>
                <div className="space-y-2">
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={academic.readiness.lmsReady}
                      onChange={async (e) => {
                        if (!session?.token) return;
                        await runAction(
                          () => api.studentAcademicReadiness(session.token, { lmsReady: e.target.checked }),
                          async (result: any) => {
                            setToast(result.message);
                            await fetchDashboard();
                          }
                        );
                      }}
                    />
                    LMS setup completed
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={academic.readiness.bridgeModulesDone}
                      onChange={async (e) => {
                        if (!session?.token) return;
                        await runAction(
                          () => api.studentAcademicReadiness(session.token, { bridgeModulesDone: e.target.checked }),
                          async (result: any) => {
                            setToast(result.message);
                            await fetchDashboard();
                          }
                        );
                      }}
                    />
                    Bridge modules completed
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={academic.readiness.materialsReady}
                      onChange={async (e) => {
                        if (!session?.token) return;
                        await runAction(
                          () => api.studentAcademicReadiness(session.token, { materialsReady: e.target.checked }),
                          async (result: any) => {
                            setToast(result.message);
                            await fetchDashboard();
                          }
                        );
                      }}
                    />
                    Study materials received
                  </label>
                </div>
              </Panel>

              <Panel>
                <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-indigo-200">4. Diagnostic & Risk Indicator</h3>
                <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-sm">
                  <p>Diagnostic slot: {academic.diagnostic.slot || "Not scheduled yet"}</p>
                  <p className="mt-1">Attendance baseline: {academic.attendanceBaseline}%</p>
                  <p className="mt-1">
                    Risk status:{" "}
                    <span className={academic.riskFlag ? "text-rose-300" : "text-emerald-300"}>
                      {academic.riskFlag ? "At Risk" : "Stable"}
                    </span>
                  </p>
                  <div className="mt-2 flex gap-2">
                    <input
                      value={diagnosticScore}
                      onChange={(e) => setDiagnosticScore(e.target.value)}
                      placeholder="Diagnostic score (0-100)"
                      className="w-full rounded-xl border border-white/20 bg-white/5 px-3 py-2 text-sm"
                    />
                    <Button
                      onClick={async () => {
                        if (!session?.token) return;
                        const score = Number(diagnosticScore);
                        await runAction(
                          () => api.studentAcademicDiagnostic(session.token, Number.isFinite(score) ? score : 0),
                          async (result: any) => {
                            setToast(result.message);
                            await fetchDashboard();
                          }
                        );
                      }}
                    >
                      Submit
                    </Button>
                  </div>
                </div>
              </Panel>

              <Panel>
                <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-indigo-200">5. Academic Campus Map</h3>
                <div className="grid gap-3 lg:grid-cols-[1.2fr_0.8fr]">
                  <div className="relative h-72 overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-indigo-500/10 via-cyan-500/5 to-slate-900/30">
                    <div className="absolute inset-x-4 top-4 h-10 rounded-lg border border-white/10 bg-white/5" />
                    <div className="absolute inset-x-10 top-20 h-12 rounded-lg border border-white/10 bg-white/5" />
                    <div className="absolute inset-x-16 top-40 h-12 rounded-lg border border-white/10 bg-white/5" />
                    {academicMapSpots.map((spot) => (
                      <button
                        key={spot.key}
                        onClick={() => setSelectedMapSpot(spot)}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border px-2 py-1 text-[10px] ${
                          selectedMapSpot.key === spot.key
                            ? "border-cyan-300/70 bg-cyan-400/20 text-cyan-100"
                            : "border-white/20 bg-white/10 text-slate-200"
                        }`}
                        style={{ left: spot.x, top: spot.y }}
                      >
                        {spot.name}
                      </button>
                    ))}
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium">{selectedMapSpot.name}</p>
                      <Badge>{selectedMapSpot.type}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-slate-300">{selectedMapSpot.note}</p>
                    <p className="mt-3 text-xs uppercase tracking-wide text-slate-400">Classroom/Lab Numbers</p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {selectedMapSpot.rooms.map((room) => (
                        <span key={room} className="rounded-md border border-white/15 bg-white/5 px-2 py-1 text-xs text-slate-200">
                          {room}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </Panel>
            </>
          ) : null}

          <Panel>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-cyan-200">AI Assistant</h3>
              <Button className="gap-2" onClick={() => setShowChat((prev) => !prev)}>
                <MessageSquare className="h-4 w-4" />
                {showChat ? "Hide Chatbot" : "Chatbot AI Access"}
              </Button>
            </div>
            {showChat ? (
              <ChatPanel
                chat={data.chat}
                onSend={async (message) => {
                  if (!session?.token) return;
                  await runAction(
                    () => api.chat(session.token, message),
                    async (result: any) => {
                      setToast(result?.escalated ? "Query escalated to admin." : "AI response generated.");
                      await fetchDashboard();
                    }
                  );
                }}
              />
            ) : (
              <p className="text-sm text-slate-300">Context-aware assistant is available for every section.</p>
            )}
          </Panel>

          {showIdCard ? (
            <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 px-4 backdrop-blur-sm">
              <div className="w-full max-w-md rounded-2xl border border-white/20 bg-gradient-to-br from-indigo-500/20 to-cyan-500/20 p-4 shadow-2xl shadow-cyan-900/20 backdrop-blur-xl">
                <div className="rounded-xl border border-white/20 bg-white/10 p-4">
                  <p className="text-xs uppercase tracking-widest text-cyan-100/90">Nexus Student ID</p>
                  <p className="mt-3 text-2xl font-semibold text-white">{data.student.name}</p>
                  <p className="mt-1 text-sm text-slate-200">{simulatedIdNumber}</p>
                  <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-slate-200">
                    <div className="rounded-lg border border-white/15 bg-white/5 p-2">
                      <p className="text-slate-300">Branch</p>
                      <p>{profileForm.branch || "Computer Science"}</p>
                    </div>
                    <div className="rounded-lg border border-white/15 bg-white/5 p-2">
                      <p className="text-slate-300">Status</p>
                      <p>Active</p>
                    </div>
                  </div>
                  <div className="mt-4 flex gap-2">
                    <Button
                      className="w-full"
                      onClick={() => {
                        downloadTextFile(`nexus-id-${simulatedIdNumber}.txt`, `NEXUS Student ID\nName: ${data.student.name}\nID: ${simulatedIdNumber}\nStatus: Active`);
                        setToast(`ID card ${simulatedIdNumber} downloaded.`);
                      }}
                    >
                      Download
                    </Button>
                    <Button className="w-full" variant="outline" onClick={() => setShowIdCard(false)}>
                      Close
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {showCampusMap ? (
            <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 px-4 backdrop-blur-sm">
              <div className="w-full max-w-4xl rounded-2xl border border-white/20 bg-gradient-to-br from-indigo-500/20 to-cyan-500/20 p-4 shadow-2xl shadow-cyan-900/20 backdrop-blur-xl">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-sm font-semibold uppercase tracking-wider text-cyan-100">Campus Venue Map</p>
                  <Button variant="outline" onClick={() => setShowCampusMap(false)}>Close</Button>
                </div>
                <div className="grid gap-3 lg:grid-cols-[1.2fr_0.8fr]">
                  <div className="relative h-80 overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-indigo-500/10 via-cyan-500/5 to-slate-900/30">
                    <div className="absolute inset-x-4 top-4 h-10 rounded-lg border border-white/10 bg-white/5" />
                    <div className="absolute inset-x-10 top-20 h-12 rounded-lg border border-white/10 bg-white/5" />
                    <div className="absolute inset-x-16 top-40 h-12 rounded-lg border border-white/10 bg-white/5" />
                    {campusMapSpots.map((spot) => (
                      <button
                        key={spot.key}
                        onClick={() => setSelectedCampusSpot(spot)}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border px-2 py-1 text-[10px] ${
                          selectedCampusSpot.key === spot.key
                            ? "border-cyan-300/70 bg-cyan-400/20 text-cyan-100"
                            : "border-white/20 bg-white/10 text-slate-200"
                        }`}
                        style={{ left: spot.x, top: spot.y }}
                      >
                        {spot.name}
                      </button>
                    ))}
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                    <p className="text-sm font-medium">{selectedCampusSpot.name}</p>
                    <p className="mt-1 text-xs text-slate-300">{selectedCampusSpot.note}</p>
                    <p className="mt-3 text-xs uppercase tracking-wide text-slate-400">Usually used classrooms/labs</p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {selectedCampusSpot.rooms.map((room) => (
                        <span key={room} className="rounded-md border border-white/15 bg-white/5 px-2 py-1 text-xs text-slate-200">
                          {room}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {toast ? <Panel><p className="flex items-center gap-2 text-sm text-cyan-200"><CheckCircle2 className="h-4 w-4" />{toast}</p></Panel> : null}
        </motion.div>
      </section>
    </main>
  );
}
