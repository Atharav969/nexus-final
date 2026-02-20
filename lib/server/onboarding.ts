import { adminDb } from "./firebase-admin";

type Stage = "Administrative" | "Campus" | "Digital" | "Academic";
type FeeType = "tuition" | "hostel" | "exam";
type FeeStatus = "pending" | "partial" | "paid";
type FeeEntry = {
  status: FeeStatus;
  amountDue: number | null;
  currency: "INR";
  assignedAt?: string;
  paidAt?: string;
};
type FeeLedger = { tuition: FeeEntry; hostel: FeeEntry; exam: FeeEntry };
type DigitalPortal = "erp" | "lms" | "library" | "exam" | "hostel";
type DigitalPortalStatus = "inactive" | "pending" | "active" | "blocked";
type DigitalTicket = {
  id: string;
  message: string;
  status: "open" | "resolved";
  resolution?: string;
  createdAt: string;
  resolvedAt?: string;
};
type DigitalState = {
  collegeEmailActivated: boolean;
  erpLmsActivated: boolean;
  mfaEnabled: boolean;
  recoveryConfigured: boolean;
  portals: Record<DigitalPortal, DigitalPortalStatus>;
  tickets: DigitalTicket[];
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
type CampusState = {
  sessions: CampusSession[];
};
type AcademicCourse = {
  id: string;
  name: string;
  type: "Core" | "Elective";
  selected: boolean;
  approved: boolean;
};
type AcademicState = {
  courses: AcademicCourse[];
  mentorAssigned: boolean;
  mentorName: string;
  mentorMeetingStatus: "none" | "requested" | "scheduled";
  mentorRequestNote?: string;
  readiness: {
    lmsReady: boolean;
    bridgeModulesDone: boolean;
    materialsReady: boolean;
  };
  diagnostic: {
    slot: string | null;
    completed: boolean;
    score: number | null;
  };
  attendanceBaseline: number;
  riskFlag: boolean;
};

type Task = {
  id: string;
  title: string;
  stage: Stage;
  dueAt: string;
  completed: boolean;
};

type PersonalInfo = {
  fullName: string;
  branch: string;
  phone: string;
  verified: boolean;
};

type DocumentItem = {
  id: string;
  name: string;
  status: "pending" | "submitted" | "approved" | "rejected";
  fileName?: string;
  fileSizeKb?: number;
  uploadedAt?: string;
};

type StudentRecord = {
  uid: string;
  email: string;
  name: string;
  mentor: string;
  onboardingCompleted: boolean;
  onboardingStatus: string;
  active: boolean;
  editingLocked: boolean;
  admissionConfirmed: boolean;
  rewardBadges: string[];
  fees: FeeLedger;
  personalInfo: PersonalInfo;
  documents: DocumentItem[];
  reminders: { id: string; text: string; dueAt: string; done: boolean }[];
  notifications: { id: string; title: string; body: string; priority: string }[];
  risk?: { score: number; label: string; rationale: string[] };
  progress?: number;
  administrative?: {
    enrollmentNo?: string;
    rollNo?: string;
    complianceVerified: boolean;
    undertakingsAccepted: boolean;
    decision: "pending" | "approved" | "rejected";
    rejectionReason?: string;
  };
  digital?: DigitalState;
  campus?: CampusState;
  academic?: AcademicState;
};

const timeline = [
  "Secure login",
  "Load personalized tasks",
  "Show onboarding timeline",
  "Chatbot assistance",
  "Escalation to admin",
  "Smart reminders",
  "Progress calculation",
  "Risk detection logic",
  "Admin review",
  "Completion & activation"
];

const stageOrder: Stage[] = ["Administrative", "Digital", "Campus", "Academic"];

const defaultTasks: Omit<Task, "id">[] = [
  { title: "Personal information verification", stage: "Administrative", dueAt: "2026-02-20", completed: false },
  { title: "Academic document upload", stage: "Administrative", dueAt: "2026-02-21", completed: false },
  { title: "Fee payment module", stage: "Administrative", dueAt: "2026-02-22", completed: false },
  { title: "Admission confirmation", stage: "Administrative", dueAt: "2026-02-23", completed: false },
  { title: "ERP/LMS activation", stage: "Digital", dueAt: "2026-02-24", completed: false },
  { title: "Email and credentials setup", stage: "Digital", dueAt: "2026-02-25", completed: false },
  { title: "Campus orientation", stage: "Campus", dueAt: "2026-02-26", completed: false },
  { title: "Hostel allocation", stage: "Campus", dueAt: "2026-02-27", completed: false },
  { title: "Mentor introduction", stage: "Academic", dueAt: "2026-02-28", completed: false },
  { title: "Course registration", stage: "Academic", dueAt: "2026-03-01", completed: false }
];

const kb = [
  { keys: ["document", "marksheet", "id", "upload"], answer: "Upload your ID and marksheet under Administrative section." },
  { keys: ["fees", "payment", "scholarship"], answer: "Pay tuition/hostel/exam from Fee Payment Module in Administrative section." },
  { keys: ["mentor", "faculty"], answer: "Mentor assignment is auto-generated after academic setup verification." },
  { keys: ["hostel", "room"], answer: "Hostel allocation starts once campus and fee tasks are complete." },
  { keys: ["admission", "confirm"], answer: "Use Admission Confirmation section after profile, documents, and fees are complete." }
];

const dayMs = 24 * 60 * 60 * 1000;

const normalizeName = (value: string) => value.toLowerCase().trim().replace(/\s+/g, " ");
const defaultDigital = (): DigitalState => ({
  collegeEmailActivated: false,
  erpLmsActivated: false,
  mfaEnabled: false,
  recoveryConfigured: false,
  portals: { erp: "inactive", lms: "inactive", library: "inactive", exam: "inactive", hostel: "inactive" },
  tickets: []
});
const defaultCampus = (): CampusState => ({
  sessions: [
    { id: "cs-1", subject: "Engineering Mathematics", kind: "Lecture", faculty: "Dr. V. Iyer", day: "Monday", startTime: "09:00", endTime: "10:00", building: "Academic", block: "A", floor: "2", room: "A-204", attended: false, status: "scheduled" },
    { id: "cs-2", subject: "Programming in C Lab", kind: "Practical", faculty: "Prof. Neha Rao", day: "Monday", startTime: "11:00", endTime: "13:00", building: "Lab Complex", block: "L1", floor: "1", room: "CL-01", batch: "CSE-A1", labAssistant: "Mr. Kiran", attended: false, status: "scheduled" },
    { id: "cs-3", subject: "Applied Physics", kind: "Lecture", faculty: "Dr. S. Menon", day: "Tuesday", startTime: "10:00", endTime: "11:00", building: "Academic", block: "B", floor: "1", room: "B-102", attended: false, status: "scheduled" },
    { id: "cs-4", subject: "Physics Lab", kind: "Practical", faculty: "Prof. Alka Sharma", day: "Wednesday", startTime: "14:00", endTime: "16:00", building: "Science", block: "S", floor: "0", room: "PHY-LAB-2", batch: "CSE-A1", labAssistant: "Ms. Trisha", attended: false, status: "scheduled" },
    { id: "cs-5", subject: "Digital Systems", kind: "Lecture", faculty: "Dr. P. Kulkarni", day: "Thursday", startTime: "09:30", endTime: "10:30", building: "Academic", block: "C", floor: "3", room: "C-307", attended: false, status: "scheduled" }
  ]
});
const defaultAcademic = (): AcademicState => ({
  courses: [
    { id: "ac-1", name: "Engineering Mathematics I", type: "Core", selected: false, approved: false },
    { id: "ac-2", name: "Programming Fundamentals", type: "Core", selected: false, approved: false },
    { id: "ac-3", name: "Applied Physics", type: "Core", selected: false, approved: false },
    { id: "ac-4", name: "Design Thinking", type: "Elective", selected: false, approved: false },
    { id: "ac-5", name: "Environmental Studies", type: "Elective", selected: false, approved: false }
  ],
  mentorAssigned: false,
  mentorName: "",
  mentorMeetingStatus: "none",
  readiness: { lmsReady: false, bridgeModulesDone: false, materialsReady: false },
  diagnostic: { slot: null, completed: false, score: null },
  attendanceBaseline: 0,
  riskFlag: false
});

const emptyFee = (): FeeEntry => ({ status: "pending", amountDue: null, currency: "INR" });

const normalizeFees = (fees: StudentRecord["fees"] | { tuition?: any; hostel?: any; exam?: any } | undefined): FeeLedger => {
  const read = (key: FeeType): FeeEntry => {
    const raw = (fees as any)?.[key];
    if (typeof raw === "string") {
      return { ...emptyFee(), status: raw as FeeStatus };
    }
    return {
      status: raw?.status || "pending",
      amountDue: typeof raw?.amountDue === "number" ? raw.amountDue : null,
      currency: "INR",
      assignedAt: raw?.assignedAt,
      paidAt: raw?.paidAt
    };
  };
  return { tuition: read("tuition"), hostel: read("hostel"), exam: read("exam") };
};

const getTaskStageProgress = (tasks: Task[]) =>
  stageOrder.map((stage) => {
    const scoped = tasks.filter((t) => t.stage === stage);
    const completed = scoped.filter((t) => t.completed).length;
    return { stage, completed, total: scoped.length, progress: scoped.length ? Math.round((completed / scoped.length) * 100) : 0 };
  });

const getOverallProgress = (tasks: Task[]) => {
  const total = tasks.length || 1;
  const done = tasks.filter((t) => t.completed).length;
  return Math.round((done / total) * 100);
};

const getRiskFromProgress = (progress: number) => {
  const score = Math.max(5, 100 - progress);
  const label = score >= 70 ? "At Risk" : score >= 45 ? "Watch" : "Stable";
  return {
    score,
    label,
    rationale: [
      "Auto risk computed from completion ratio",
      progress < 40 ? "Progress below threshold for timeframe" : "Progress trend acceptable"
    ]
  };
};

const getStatusFromProgress = (progress: number, active: boolean) => {
  if (active) return "Active";
  if (progress === 100) return "Milestones Achieved";
  if (progress >= 90) return "admin-review";
  return "in-progress";
};

const getReminders = (tasks: Task[]) => {
  const now = new Date();
  return tasks
    .filter((t) => !t.completed)
    .map((task) => ({ task, diffDays: Math.ceil((new Date(task.dueAt).getTime() - now.getTime()) / dayMs) }))
    .filter((row) => row.diffDays <= 3)
    .sort((a, b) => a.diffDays - b.diffDays)
    .slice(0, 5)
    .map((row, i) => ({
      id: `rem-${i + 1}`,
      text: `${row.task.title} nearing deadline`,
      dueAt: row.task.dueAt,
      done: false
    }));
};

async function ensureDefaultTaskSet(ref: FirebaseFirestore.DocumentReference) {
  const snap = await ref.collection("tasks").get();
  const existing = snap.docs.map((d) => d.data() as Task);
  const existingNames = new Set(existing.map((t) => normalizeName(t.title)));
  const batch = adminDb().batch();
  let changed = false;

  defaultTasks.forEach((task) => {
    if (existingNames.has(normalizeName(task.title))) return;
    const id = `task-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    batch.set(ref.collection("tasks").doc(id), { id, ...task });
    changed = true;
  });

  if (changed) await batch.commit();
}

export async function ensureStudent(uid: string, email: string) {
  const ref = adminDb().collection("students").doc(uid);
  const snap = await ref.get();
  if (!snap.exists) {
    await ref.set({
      uid,
      email,
      name: email.split("@")[0],
      mentor: "Dr. Maya Shah",
      onboardingCompleted: false,
      onboardingStatus: "in-progress",
      active: false,
      editingLocked: false,
      admissionConfirmed: false,
      fees: { tuition: emptyFee(), hostel: emptyFee(), exam: emptyFee() },
      rewardBadges: ["Momentum"],
      reminders: [],
      personalInfo: {
        fullName: email.split("@")[0],
        branch: "Computer Science",
        phone: "",
        verified: false
      },
      documents: [
        { id: "doc-1", name: "ID Proof", status: "pending" },
        { id: "doc-2", name: "Marksheet", status: "pending" },
        { id: "doc-3", name: "Admission Letter", status: "pending" }
      ],
      notifications: [
        { id: "n-welcome", title: "Welcome to NEXUS", body: "Complete all Administrative sub-sections first.", priority: "low" }
      ],
      administrative: {
        complianceVerified: false,
        undertakingsAccepted: false,
        decision: "pending"
      },
      digital: defaultDigital(),
      campus: defaultCampus(),
      academic: defaultAcademic()
    } as StudentRecord);

    const batch = adminDb().batch();
    defaultTasks.forEach((task, i) => {
      const id = `task-${i + 1}`;
      batch.set(ref.collection("tasks").doc(id), { id, ...task });
    });
    batch.set(ref.collection("chat").doc("c-1"), {
      id: "c-1",
      role: "assistant",
      text: "Welcome to Nexus assistant. Ask branch-specific onboarding queries anytime.",
      escalated: false,
      createdAt: new Date().toISOString()
    });
    await batch.commit();
  }

  await ensureDefaultTaskSet(ref);
  const current = (await ref.get()).data() as StudentRecord;
  if (!current.administrative) {
    await ref.update({
      administrative: {
        complianceVerified: false,
        undertakingsAccepted: false,
        decision: "pending"
      }
    });
  }
  if (!current.digital) {
    await ref.update({ digital: defaultDigital() });
  }
  if (!current.campus) {
    await ref.update({ campus: defaultCampus() });
  }
  if (!current.academic) {
    await ref.update({ academic: defaultAcademic() });
  }
  return ref;
}

async function completeTaskByTitle(ref: FirebaseFirestore.DocumentReference, title: string, completed: boolean) {
  const tasksSnap = await ref.collection("tasks").get();
  const target = tasksSnap.docs.find((d) => normalizeName((d.data() as Task).title) === normalizeName(title));
  if (target) await target.ref.update({ completed });
}

async function syncAdministrativeTaskCompletion(ref: FirebaseFirestore.DocumentReference, student: StudentRecord) {
  const docApproved = (name: string) =>
    (student.documents || []).some((d) => normalizeName(d.name).includes(name) && (d.status === "submitted" || d.status === "approved"));
  const bothDocsDone = docApproved("id") && docApproved("mark");
  const fees = normalizeFees(student.fees);
  const allFeesPaid = (["tuition", "hostel", "exam"] as FeeType[]).every((k) => fees[k].amountDue !== null && fees[k].status === "paid");
  const academic = student.academic || defaultAcademic();
  const courseRegistrationDone = academic.courses.some((c) => c.selected && c.approved);
  const mentorIntroDone = academic.mentorAssigned;

  await completeTaskByTitle(ref, "Personal information verification", Boolean(student.personalInfo?.verified));
  await completeTaskByTitle(ref, "Academic document upload", bothDocsDone);
  await completeTaskByTitle(ref, "Fee payment module", allFeesPaid);
  await completeTaskByTitle(ref, "Admission confirmation", Boolean(student.admissionConfirmed));
  await completeTaskByTitle(ref, "ERP/LMS activation", Boolean(student.digital?.erpLmsActivated));
  await completeTaskByTitle(ref, "Email and credentials setup", Boolean(student.digital?.collegeEmailActivated));
  await completeTaskByTitle(ref, "Course registration", courseRegistrationDone);
  await completeTaskByTitle(ref, "Mentor introduction", mentorIntroDone);
}

async function refreshStudentState(uid: string, email: string) {
  const ref = await ensureStudent(uid, email);
  const [studentSnap, taskSnap, chatSnap] = await Promise.all([
    ref.get(),
    ref.collection("tasks").get(),
    ref.collection("chat").orderBy("createdAt", "asc").get()
  ]);

  const student = studentSnap.data() as StudentRecord;
  const normalizedDigital = student.digital || defaultDigital();
  const normalizedFees = normalizeFees(student.fees);
  const normalizedAcademic = student.academic || defaultAcademic();
  if (JSON.stringify(student.fees) !== JSON.stringify(normalizedFees)) {
    await ref.update({ fees: normalizedFees, digital: normalizedDigital, campus: student.campus || defaultCampus(), academic: normalizedAcademic });
  }
  await syncAdministrativeTaskCompletion(ref, student);

  const refreshedTaskSnap = await ref.collection("tasks").get();
  const tasks = refreshedTaskSnap.docs.map((d) => d.data() as Task);
  const chat = chatSnap.docs.map((d) => d.data() as { id: string; role: "assistant" | "student"; text: string; escalated?: boolean });

  const progress = getOverallProgress(tasks);
  const risk = getRiskFromProgress(progress);
  const reminders = getReminders(tasks);
  const onboardingStatus = getStatusFromProgress(progress, Boolean(student.active));
  const onboardingCompleted = onboardingStatus === "Milestones Achieved" || onboardingStatus === "Active";
  const rewardBadges = onboardingCompleted ? ["Momentum", "Milestone Finisher"] : ["Momentum"];

  const notifications = [...(student.notifications || [])];
  if (onboardingStatus === "Milestones Achieved" && !notifications.some((n) => n.title === "Milestones Achieved")) {
    notifications.unshift({
      id: `n-milestone-${Date.now()}`,
      title: "Milestones Achieved",
      body: "All tasks completed. Awaiting admin activation.",
      priority: "low"
    });
  }

  await ref.update({
    progress,
    risk,
    reminders,
    onboardingStatus,
    onboardingCompleted,
    rewardBadges,
    notifications: notifications.slice(0, 20)
  });

  const updated = (await ref.get()).data() as StudentRecord;
  return { ref, student: updated, tasks, chat };
}

export async function getDashboard(uid: string, email: string) {
  const { student, tasks, chat } = await refreshStudentState(uid, email);
  const progress = getOverallProgress(tasks);
  return {
    student: {
      id: uid,
      name: student.name,
      mentor: student.mentor,
      progress,
      onboardingStep: Math.max(1, Math.min(10, Math.ceil((progress / 100) * 10))),
      onboardingStatus: student.onboardingStatus,
      onboardingCompleted: student.onboardingCompleted,
      editingLocked: student.editingLocked,
      rewardBadges: student.rewardBadges,
      reminders: student.reminders || [],
      documents: student.documents || [],
      notifications: student.notifications || [],
      personalInfo: student.personalInfo || {
        fullName: student.name || "",
        branch: "Computer Science",
        phone: "",
        verified: false
      },
      fees: normalizeFees(student.fees),
      admissionConfirmed: student.admissionConfirmed,
      digital: student.digital || defaultDigital(),
      campus: student.campus || defaultCampus(),
      academic: student.academic || defaultAcademic(),
      timeline,
      risk: student.risk || { score: 50, label: "Watch", rationale: ["Risk pending sync"] }
    },
    stageProgress: getTaskStageProgress(tasks),
    tasksByStage: stageOrder.map((stage) => ({ stage, tasks: tasks.filter((t) => t.stage === stage) })),
    chat
  };
}

export async function getTasks(uid: string, email: string) {
  const ref = await ensureStudent(uid, email);
  const snap = await ref.collection("tasks").get();
  return snap.docs.map((d) => d.data() as Task);
}

export async function updateTask(uid: string, email: string, taskId: string, completed: boolean) {
  const ref = await ensureStudent(uid, email);
  const student = (await ref.get()).data() as StudentRecord;
  if (student.editingLocked) throw new Error("Onboarding edits locked after admin approval");
  await ref.collection("tasks").doc(taskId).update({ completed: Boolean(completed) });
  return getDashboard(uid, email);
}

export async function savePersonalInfo(uid: string, email: string, input: Partial<PersonalInfo>) {
  const ref = await ensureStudent(uid, email);
  const student = (await ref.get()).data() as StudentRecord;
  if (student.editingLocked) throw new Error("Onboarding edits locked after admin approval");

  const nextInfo: PersonalInfo = {
    ...(student.personalInfo || {
      fullName: "",
      branch: "Computer Science",
      phone: "",
      verified: false
    }),
    ...input
  };
  nextInfo.verified = Boolean(nextInfo.fullName && nextInfo.branch && nextInfo.phone);

  await ref.update({
    personalInfo: nextInfo,
    notifications: [
      { id: `n-${Date.now()}`, title: "Personal Info Updated", body: "Personal information verification is saved.", priority: "low" },
      ...(student.notifications || [])
    ].slice(0, 20)
  });

  await syncAdministrativeTaskCompletion(ref, { ...student, personalInfo: nextInfo });
  return nextInfo;
}

export async function payFee(uid: string, email: string, type: FeeType) {
  const ref = await ensureStudent(uid, email);
  const student = (await ref.get()).data() as StudentRecord;
  if (student.editingLocked) throw new Error("Onboarding edits locked after admin approval");

  const nextFees = normalizeFees(student.fees);
  if (nextFees[type].amountDue === null) {
    throw new Error("Fee amount not assigned by admin yet");
  }
  nextFees[type] = {
    ...nextFees[type],
    status: "paid",
    paidAt: new Date().toISOString()
  };

  await ref.update({
    fees: nextFees,
    notifications: [
      { id: `n-${Date.now()}`, title: "Fee Payment Success", body: `${type} fee marked as paid.`, priority: "medium" },
      ...(student.notifications || [])
    ].slice(0, 20)
  });
  await syncAdministrativeTaskCompletion(ref, { ...student, fees: nextFees });
  return nextFees;
}

export async function uploadDocument(
  uid: string,
  email: string,
  docId: string,
  file?: { name?: string; size?: number }
) {
  const ref = await ensureStudent(uid, email);
  const student = (await ref.get()).data() as StudentRecord;
  if (student.editingLocked) throw new Error("Onboarding edits locked after admin approval");

  const docs = (student.documents || []).map((doc) => {
    if (doc.id !== docId) return doc;
    const autoApprove = normalizeName(doc.name).includes("id") || normalizeName(doc.name).includes("mark");
    return {
      ...doc,
      status: autoApprove ? "approved" : "submitted",
      fileName: file?.name || doc.fileName,
      fileSizeKb: file?.size ? Math.max(1, Math.round(file.size / 1024)) : doc.fileSizeKb,
      uploadedAt: new Date().toISOString()
    } as DocumentItem;
  });

  await ref.update({
    documents: docs,
    notifications: [
      {
        id: `n-${Date.now()}`,
        title: "Document Uploaded",
        body: file?.name ? `${file.name} uploaded and sent to AI-OCR.` : "Document submitted for verification.",
        priority: "medium"
      },
      ...(student.notifications || [])
    ].slice(0, 20)
  });

  await syncAdministrativeTaskCompletion(ref, { ...student, documents: docs });
  return docs;
}

export async function confirmAdmission(uid: string, email: string) {
  const ref = await ensureStudent(uid, email);
  const student = (await ref.get()).data() as StudentRecord;
  if (student.editingLocked) throw new Error("Onboarding edits locked after admin approval");

  const fees = normalizeFees(student.fees);
  const allFeesPaid = (["tuition", "hostel", "exam"] as FeeType[]).every((k) => fees[k].amountDue !== null && fees[k].status === "paid");
  const docsDone = (student.documents || []).filter((d) => d.status === "submitted" || d.status === "approved").length >= 2;
  const infoDone = Boolean(student.personalInfo?.verified);
  if (!allFeesPaid || !docsDone || !infoDone) {
    throw new Error("Complete personal info, document upload, and fee payment before admission confirmation");
  }

  await ref.update({
    admissionConfirmed: true,
    notifications: [
      {
        id: `n-${Date.now()}`,
        title: "Admission Confirmed",
        body: "Admission confirmation submitted successfully.",
        priority: "low"
      },
      ...(student.notifications || [])
    ].slice(0, 20)
  });
  await syncAdministrativeTaskCompletion(ref, { ...student, admissionConfirmed: true });
  return { admissionConfirmed: true };
}

export async function chat(uid: string, email: string, message: string) {
  const ref = await ensureStudent(uid, email);
  const text = String(message || "").trim();
  const lower = text.toLowerCase();
  const hit = kb.find((entry) => entry.keys.some((k) => lower.includes(k)));
  const complex = ["visa", "appeal", "grievance", "escalate", "legal"].some((k) => lower.includes(k));
  const confidence = hit && !complex ? 0.91 : hit ? 0.58 : 0.32;
  const escalated = confidence < 0.65 || complex;

  await ref.collection("chat").add({
    id: `u-${Date.now()}`,
    role: "student",
    text,
    escalated: false,
    createdAt: new Date().toISOString()
  });
  await ref.collection("chat").add({
    id: `a-${Date.now()}`,
    role: "assistant",
    text: `${hit ? hit.answer : "Low confidence. Escalating to admin."} Placeholder for future LLM integration. (${Math.round(confidence * 100)}% confidence)`,
    escalated,
    createdAt: new Date().toISOString()
  });

  if (escalated) {
    await adminDb().collection("adminNotifications").add({
      studentUid: uid,
      studentEmail: email,
      type: "chat-escalation",
      body: text,
      status: "open",
      createdAt: new Date().toISOString()
    });
  }

  const chatSnap = await ref.collection("chat").orderBy("createdAt", "asc").get();
  return { chat: chatSnap.docs.map((d) => d.data()), escalated, llmPlaceholder: "future-llm-router" };
}

export async function analytics() {
  const studentsSnap = await adminDb().collection("students").get();
  const students = studentsSnap.docs.map((d) => d.data() as StudentRecord);
  const totalStudents = Math.max(1, students.length);

  const taskSnapshots = await Promise.all(students.map((s) => adminDb().collection("students").doc(s.uid).collection("tasks").get()));
  const stageStats = stageOrder.map((stage) => ({ stage, completed: 0, total: 0 }));
  const stageDistributionMap = new Map<string, number>();

  taskSnapshots.forEach((snap, i) => {
    const tasks = snap.docs.map((d) => d.data() as Task);
    const progress = getOverallProgress(tasks);
    const step = Math.max(1, Math.min(10, Math.ceil((progress / 100) * 10)));
    const stageName = timeline[step - 1];
    stageDistributionMap.set(stageName, (stageDistributionMap.get(stageName) || 0) + 1);
    stageOrder.forEach((stage) => {
      const scoped = tasks.filter((t) => t.stage === stage);
      const completed = scoped.filter((t) => t.completed).length;
      const row = stageStats.find((r) => r.stage === stage)!;
      row.completed += completed;
      row.total += scoped.length;
    });
    if (!students[i].risk) students[i].risk = getRiskFromProgress(progress);
  });

  const progressByStage = stageStats.map((row) => ({
    stage: row.stage,
    completed: row.completed,
    total: row.total || 1,
    progress: row.total ? Math.round((row.completed / row.total) * 100) : 0
  }));

  const highRisk = students.filter((s) => s.risk?.label === "At Risk").length;
  const completed = students.filter((s) => s.onboardingCompleted).length;
  const inReview = students.filter((s) => s.onboardingStatus === "admin-review").length;
  const escalationsSnap = await adminDb().collection("adminNotifications").where("status", "==", "open").get();
  const escalations = escalationsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const reviewCandidate = students.find((s) => !s.active) || students[0];
  const reviewTaskSnap = reviewCandidate ? await adminDb().collection("students").doc(reviewCandidate.uid).collection("tasks").get() : null;
  const reviewFees = reviewCandidate ? normalizeFees(reviewCandidate.fees) : null;
  const pendingDocs = (reviewCandidate?.documents || []).filter((d) => d.status === "submitted" || d.status === "pending");
  const allFeesAssigned = reviewFees
    ? (["tuition", "hostel", "exam"] as FeeType[]).every((k) => reviewFees[k].amountDue !== null)
    : false;
  const allFeesPaid = reviewFees
    ? (["tuition", "hostel", "exam"] as FeeType[]).every((k) => reviewFees[k].status === "paid")
    : false;
  const adminBlock = reviewCandidate?.administrative || {
    complianceVerified: false,
    undertakingsAccepted: false,
    decision: "pending"
  };
  const digitalBlock = reviewCandidate?.digital || defaultDigital();
  const campusBlock = reviewCandidate?.campus || defaultCampus();
  const academicBlock = reviewCandidate?.academic || defaultAcademic();

  return {
    summary: {
      totalStudents,
      highRisk,
      completed,
      inReview,
      completionRate: Math.round((completed / totalStudents) * 100)
    },
    progressByStage,
    stageDistribution: timeline.map((stage) => ({ stage, count: stageDistributionMap.get(stage) || 0 })),
    bottlenecks: progressByStage.map((row) => ({ stage: row.stage, count: Math.max(0, row.total - row.completed) })).sort((a, b) => b.count - a.count),
    riskHeatmap: students.slice(0, 20).map((s, i) => ({
      studentId: s.uid,
      name: s.name || `Student ${i + 1}`,
      riskScore: s.risk?.score || 50,
      zone: s.risk?.label === "At Risk" ? "critical" : s.risk?.label === "Watch" ? "watch" : "stable"
    })),
    reviewPanel: {
      studentUid: reviewCandidate?.uid || null,
      studentName: reviewCandidate?.name || null,
      studentEmail: reviewCandidate?.email || null,
      escalations,
      documents: reviewCandidate?.documents || [],
      personalInfo: reviewCandidate?.personalInfo || null,
      fees: reviewFees,
      admissionConfirmed: Boolean(reviewCandidate?.admissionConfirmed),
      digital: digitalBlock,
      campus: campusBlock,
      academic: academicBlock,
      administrative: adminBlock,
      pendingRequests: [
        ...(pendingDocs.length ? [{ type: "document-review", body: `${pendingDocs.length} document(s) pending verification` }] : []),
        ...(!allFeesAssigned ? [{ type: "fee-assignment", body: "One or more fee amounts are not assigned" }] : []),
        ...(allFeesAssigned && !allFeesPaid ? [{ type: "fee-payment-followup", body: "Assigned fees pending student payment" }] : []),
        ...(!Boolean(reviewCandidate?.admissionConfirmed) ? [{ type: "admission-confirmation", body: "Student admission confirmation pending" }] : []),
        ...(academicBlock.riskFlag ? [{ type: "academic-risk", body: "Academic baseline indicates early risk" }] : [])
      ],
      completionCheck: {
        documentsReviewed: pendingDocs.length === 0,
        enrollmentRollGenerated: Boolean(adminBlock.enrollmentNo && adminBlock.rollNo),
        complianceDone: Boolean(adminBlock.complianceVerified && adminBlock.undertakingsAccepted),
        studentAdminFlowComplete: Boolean(reviewCandidate?.admissionConfirmed && allFeesPaid)
      },
      taskChecklist: reviewTaskSnap ? reviewTaskSnap.docs.map((d) => d.data()) : []
    }
  };
}

export async function approve(studentUid: string) {
  const ref = adminDb().collection("students").doc(studentUid);
  const snap = await ref.get();
  if (!snap.exists) throw new Error("Student not found");
  const student = snap.data() as StudentRecord;
  const taskSnap = await ref.collection("tasks").get();
  const normalizedFees = normalizeFees(student.fees);
  const academic = student.academic || defaultAcademic();
  const batch = adminDb().batch();
  taskSnap.docs.forEach((doc) => batch.update(doc.ref, { completed: true }));
  batch.update(ref, {
    onboardingStatus: "Active",
    onboardingCompleted: true,
    active: true,
    editingLocked: true,
    admissionConfirmed: true,
    rewardBadges: ["Momentum", "Milestone Finisher", "Activated"],
    documents: (student.documents || []).map((doc) => ({ ...doc, status: "approved" })),
    fees: {
      tuition: { ...normalizedFees.tuition, status: "paid", amountDue: normalizedFees.tuition.amountDue ?? 0, paidAt: new Date().toISOString(), assignedAt: normalizedFees.tuition.assignedAt || new Date().toISOString(), currency: "INR" },
      hostel: { ...normalizedFees.hostel, status: "paid", amountDue: normalizedFees.hostel.amountDue ?? 0, paidAt: new Date().toISOString(), assignedAt: normalizedFees.hostel.assignedAt || new Date().toISOString(), currency: "INR" },
      exam: { ...normalizedFees.exam, status: "paid", amountDue: normalizedFees.exam.amountDue ?? 0, paidAt: new Date().toISOString(), assignedAt: normalizedFees.exam.assignedAt || new Date().toISOString(), currency: "INR" }
    },
    administrative: {
      ...(student.administrative || {}),
      complianceVerified: true,
      undertakingsAccepted: true,
      decision: "approved"
    },
    digital: {
      ...(student.digital || defaultDigital()),
      collegeEmailActivated: true,
      erpLmsActivated: true,
      portals: { erp: "active", lms: "active", library: "active", exam: "active", hostel: "active" }
    },
    academic: {
      ...academic,
      mentorAssigned: true,
      mentorName: academic.mentorName || "Dr. Maya Shah",
      mentorMeetingStatus: "scheduled",
      courses: academic.courses.map((c) => (c.selected ? { ...c, approved: true } : c))
    },
    notifications: [
      { id: `n-${Date.now()}`, title: "Congratulations", body: "Onboarding approved. Profile is Active.", priority: "low" },
      ...(student.notifications || [])
    ].slice(0, 20)
  });
  await batch.commit();
  return (await ref.get()).data();
}

export async function assignFeeAmount(studentUid: string, type: FeeType, amount: number) {
  const ref = adminDb().collection("students").doc(studentUid);
  const snap = await ref.get();
  if (!snap.exists) throw new Error("Student not found");
  const student = snap.data() as StudentRecord;
  if (!Number.isFinite(amount) || amount <= 0) throw new Error("Invalid fee amount");

  const nextFees = normalizeFees(student.fees);
  nextFees[type] = {
    ...nextFees[type],
    amountDue: Math.round(amount),
    status: nextFees[type].status === "paid" ? "paid" : "pending",
    assignedAt: new Date().toISOString()
  };

  await ref.update({
    fees: nextFees,
    notifications: [
      {
        id: `n-${Date.now()}`,
        title: "Fee Amount Assigned",
        body: `${type} fee amount of INR ${Math.round(amount)} has been sent by admin.`,
        priority: "medium"
      },
      ...(student.notifications || [])
    ].slice(0, 20)
  });

  await syncAdministrativeTaskCompletion(ref, { ...student, fees: nextFees });
  return nextFees;
}

export async function reviewDocument(studentUid: string, docId: string, decision: "approved" | "rejected") {
  const ref = adminDb().collection("students").doc(studentUid);
  const snap = await ref.get();
  if (!snap.exists) throw new Error("Student not found");
  const student = snap.data() as StudentRecord;

  const docs = (student.documents || []).map((doc) => (doc.id === docId ? { ...doc, status: decision } : doc));
  await ref.update({
    documents: docs,
    notifications: [
      {
        id: `n-${Date.now()}`,
        title: `Document ${decision}`,
        body: `Admin marked a document as ${decision}.`,
        priority: decision === "rejected" ? "high" : "low"
      },
      ...(student.notifications || [])
    ].slice(0, 20)
  });
  await syncAdministrativeTaskCompletion(ref, { ...student, documents: docs });
  return docs;
}

export async function assignEnrollmentRoll(studentUid: string, enrollmentNo: string, rollNo: string) {
  const ref = adminDb().collection("students").doc(studentUid);
  const snap = await ref.get();
  if (!snap.exists) throw new Error("Student not found");
  const student = snap.data() as StudentRecord;

  const administrative = {
    ...(student.administrative || { complianceVerified: false, undertakingsAccepted: false, decision: "pending" as const }),
    enrollmentNo,
    rollNo
  };

  await ref.update({
    administrative,
    notifications: [
      {
        id: `n-${Date.now()}`,
        title: "Enrollment & Roll Generated",
        body: `Enrollment ${enrollmentNo}, Roll ${rollNo} assigned by admin.`,
        priority: "low"
      },
      ...(student.notifications || [])
    ].slice(0, 20)
  });

  return administrative;
}

export async function setCompliance(studentUid: string, complianceVerified: boolean, undertakingsAccepted: boolean) {
  const ref = adminDb().collection("students").doc(studentUid);
  const snap = await ref.get();
  if (!snap.exists) throw new Error("Student not found");
  const student = snap.data() as StudentRecord;

  const administrative = {
    ...(student.administrative || { decision: "pending" as const }),
    enrollmentNo: student.administrative?.enrollmentNo,
    rollNo: student.administrative?.rollNo,
    complianceVerified: Boolean(complianceVerified),
    undertakingsAccepted: Boolean(undertakingsAccepted),
    decision: student.administrative?.decision || "pending"
  };

  await ref.update({
    administrative,
    notifications: [
      {
        id: `n-${Date.now()}`,
        title: "Compliance Updated",
        body: "Admin updated compliance and undertakings.",
        priority: "low"
      },
      ...(student.notifications || [])
    ].slice(0, 20)
  });

  return administrative;
}

export async function adminDecision(studentUid: string, decision: "approve" | "reject", reason?: string) {
  if (decision === "approve") return approve(studentUid);

  const ref = adminDb().collection("students").doc(studentUid);
  const snap = await ref.get();
  if (!snap.exists) throw new Error("Student not found");
  const student = snap.data() as StudentRecord;

  await ref.update({
    onboardingStatus: "Rejected",
    onboardingCompleted: false,
    active: false,
    editingLocked: false,
    administrative: {
      ...(student.administrative || { complianceVerified: false, undertakingsAccepted: false }),
      decision: "rejected",
      rejectionReason: reason || "Administrative review rejection"
    },
    notifications: [
      {
        id: `n-${Date.now()}`,
        title: "Onboarding Rejected",
        body: reason || "Admin rejected onboarding in administrative review.",
        priority: "high"
      },
      ...(student.notifications || [])
    ].slice(0, 20)
  });
  return (await ref.get()).data();
}

export async function resolveEscalation(escalationId: string) {
  const ref = adminDb().collection("adminNotifications").doc(escalationId);
  const snap = await ref.get();
  if (!snap.exists) throw new Error("Escalation not found");
  await ref.update({ status: "resolved", resolvedAt: new Date().toISOString() });
  return { id: escalationId, status: "resolved" };
}

export async function studentDigitalActivate(uid: string, email: string, target: "collegeEmail" | "erpLms") {
  const ref = await ensureStudent(uid, email);
  const student = (await ref.get()).data() as StudentRecord;
  const digital = { ...(student.digital || defaultDigital()) };
  if (target === "collegeEmail") digital.collegeEmailActivated = true;
  if (target === "erpLms") digital.erpLmsActivated = true;
  await ref.update({ digital });
  await syncAdministrativeTaskCompletion(ref, { ...student, digital });
  return digital;
}

export async function studentDigitalSecurity(uid: string, email: string, mfaEnabled: boolean, recoveryConfigured: boolean) {
  const ref = await ensureStudent(uid, email);
  const student = (await ref.get()).data() as StudentRecord;
  const digital = { ...(student.digital || defaultDigital()), mfaEnabled, recoveryConfigured };
  await ref.update({ digital });
  return digital;
}

export async function studentDigitalPortalRequest(uid: string, email: string, portal: DigitalPortal) {
  const ref = await ensureStudent(uid, email);
  const student = (await ref.get()).data() as StudentRecord;
  const digital = { ...(student.digital || defaultDigital()) };
  if (digital.portals[portal] !== "active") digital.portals[portal] = "pending";
  await ref.update({
    digital,
    notifications: [
      { id: `n-${Date.now()}`, title: "Portal Request Sent", body: `Access request sent for ${portal.toUpperCase()}.`, priority: "medium" },
      ...(student.notifications || [])
    ].slice(0, 20)
  });
  return digital;
}

export async function studentDigitalHelpdesk(uid: string, email: string, message: string) {
  const ref = await ensureStudent(uid, email);
  const student = (await ref.get()).data() as StudentRecord;
  const digital = { ...(student.digital || defaultDigital()) };
  const ticket: DigitalTicket = { id: `t-${Date.now()}`, message, status: "open", createdAt: new Date().toISOString() };
  digital.tickets = [ticket, ...(digital.tickets || [])].slice(0, 30);
  await ref.update({
    digital,
    notifications: [
      { id: `n-${Date.now()}`, title: "Digital Ticket Raised", body: "Admin will review your digital helpdesk request.", priority: "medium" },
      ...(student.notifications || [])
    ].slice(0, 20)
  });
  return ticket;
}

export async function adminDigitalActivation(studentUid: string, target: "collegeEmail" | "erpLms", enabled: boolean) {
  const ref = adminDb().collection("students").doc(studentUid);
  const snap = await ref.get();
  if (!snap.exists) throw new Error("Student not found");
  const student = snap.data() as StudentRecord;
  const digital = { ...(student.digital || defaultDigital()) };
  if (target === "collegeEmail") digital.collegeEmailActivated = enabled;
  if (target === "erpLms") digital.erpLmsActivated = enabled;
  await ref.update({ digital });
  await syncAdministrativeTaskCompletion(ref, { ...student, digital });
  return digital;
}

export async function adminDigitalPortalDecision(studentUid: string, portal: DigitalPortal, status: "active" | "blocked") {
  const ref = adminDb().collection("students").doc(studentUid);
  const snap = await ref.get();
  if (!snap.exists) throw new Error("Student not found");
  const student = snap.data() as StudentRecord;
  const digital = { ...(student.digital || defaultDigital()) };
  digital.portals[portal] = status;
  await ref.update({ digital });
  return digital;
}

export async function adminResolveDigitalTicket(studentUid: string, ticketId: string, resolution: string) {
  const ref = adminDb().collection("students").doc(studentUid);
  const snap = await ref.get();
  if (!snap.exists) throw new Error("Student not found");
  const student = snap.data() as StudentRecord;
  const digital = { ...(student.digital || defaultDigital()) };
  digital.tickets = (digital.tickets || []).map((t) =>
    t.id === ticketId ? { ...t, status: "resolved", resolution, resolvedAt: new Date().toISOString() } : t
  );
  await ref.update({ digital });
  return digital;
}

export async function studentMarkCampusAttendance(uid: string, email: string, sessionId: string) {
  const ref = await ensureStudent(uid, email);
  const student = (await ref.get()).data() as StudentRecord;
  if (student.editingLocked) throw new Error("Onboarding edits locked after admin approval");
  const campus = student.campus || defaultCampus();
  campus.sessions = campus.sessions.map((s) => (s.id === sessionId ? { ...s, attended: true } : s));
  await ref.update({ campus });
  return campus;
}

export async function adminUpdateCampusSession(
  studentUid: string,
  sessionId: string,
  patch: Partial<Pick<CampusSession, "building" | "block" | "floor" | "room" | "startTime" | "endTime" | "note">>
) {
  const ref = adminDb().collection("students").doc(studentUid);
  const snap = await ref.get();
  if (!snap.exists) throw new Error("Student not found");
  const student = snap.data() as StudentRecord;
  const campus = student.campus || defaultCampus();

  let found = false;
  campus.sessions = campus.sessions.map((s) => {
    if (s.id !== sessionId) return s;
    found = true;
    return { ...s, ...patch, status: "rescheduled" };
  });
  if (!found) throw new Error("Session not found");

  await ref.update({
    campus,
    notifications: [
      {
        id: `n-${Date.now()}`,
        title: "Classroom/Lab Update",
        body: "Admin updated room/block/timing for one of your sessions.",
        priority: "high"
      },
      ...(student.notifications || [])
    ].slice(0, 20)
  });
  return campus;
}

export async function studentAcademicToggleCourse(uid: string, email: string, courseId: string, selected: boolean) {
  const ref = await ensureStudent(uid, email);
  const student = (await ref.get()).data() as StudentRecord;
  const academic = student.academic || defaultAcademic();
  academic.courses = academic.courses.map((c) => (c.id === courseId ? { ...c, selected, approved: selected ? c.approved : false } : c));
  await ref.update({ academic });
  await syncAdministrativeTaskCompletion(ref, { ...student, academic });
  return academic;
}

export async function studentAcademicMentorRequest(uid: string, email: string, note: string) {
  const ref = await ensureStudent(uid, email);
  const student = (await ref.get()).data() as StudentRecord;
  const academic = student.academic || defaultAcademic();
  academic.mentorMeetingStatus = "requested";
  academic.mentorRequestNote = note || "Mentor meeting requested";
  await ref.update({
    academic,
    notifications: [
      { id: `n-${Date.now()}`, title: "Mentor Meeting Requested", body: "Admin/Faculty will schedule your mentor session.", priority: "medium" },
      ...(student.notifications || [])
    ].slice(0, 20)
  });
  return academic;
}

export async function studentAcademicReadiness(uid: string, email: string, readiness: Partial<AcademicState["readiness"]>) {
  const ref = await ensureStudent(uid, email);
  const student = (await ref.get()).data() as StudentRecord;
  const academic = student.academic || defaultAcademic();
  academic.readiness = { ...academic.readiness, ...readiness };
  await ref.update({ academic });
  return academic;
}

export async function studentAcademicDiagnosticDone(uid: string, email: string, score: number) {
  const ref = await ensureStudent(uid, email);
  const student = (await ref.get()).data() as StudentRecord;
  const academic = student.academic || defaultAcademic();
  academic.diagnostic.completed = true;
  academic.diagnostic.score = Number.isFinite(score) ? Math.max(0, Math.min(100, Math.round(score))) : 0;
  academic.attendanceBaseline = academic.attendanceBaseline || 75;
  academic.riskFlag = academic.diagnostic.score < 40 || academic.attendanceBaseline < 60;
  await ref.update({ academic });
  return academic;
}

export async function adminAcademicCourseDecision(studentUid: string, courseId: string, approved: boolean) {
  const ref = adminDb().collection("students").doc(studentUid);
  const snap = await ref.get();
  if (!snap.exists) throw new Error("Student not found");
  const student = snap.data() as StudentRecord;
  const academic = student.academic || defaultAcademic();
  academic.courses = academic.courses.map((c) => (c.id === courseId ? { ...c, approved, selected: approved ? true : c.selected } : c));
  await ref.update({ academic });
  await syncAdministrativeTaskCompletion(ref, { ...student, academic });
  return academic;
}

export async function adminAcademicAssignMentor(studentUid: string, mentorName: string) {
  const ref = adminDb().collection("students").doc(studentUid);
  const snap = await ref.get();
  if (!snap.exists) throw new Error("Student not found");
  const student = snap.data() as StudentRecord;
  const academic = student.academic || defaultAcademic();
  academic.mentorAssigned = true;
  academic.mentorName = mentorName;
  academic.mentorMeetingStatus = "scheduled";
  await ref.update({ academic, mentor: mentorName });
  await syncAdministrativeTaskCompletion(ref, { ...student, academic });
  return academic;
}

export async function adminAcademicSetDiagnostic(studentUid: string, slot: string) {
  const ref = adminDb().collection("students").doc(studentUid);
  const snap = await ref.get();
  if (!snap.exists) throw new Error("Student not found");
  const student = snap.data() as StudentRecord;
  const academic = student.academic || defaultAcademic();
  academic.diagnostic.slot = slot;
  await ref.update({ academic });
  return academic;
}

export async function adminAcademicSetAttendanceBaseline(studentUid: string, attendanceBaseline: number) {
  const ref = adminDb().collection("students").doc(studentUid);
  const snap = await ref.get();
  if (!snap.exists) throw new Error("Student not found");
  const student = snap.data() as StudentRecord;
  const academic = student.academic || defaultAcademic();
  academic.attendanceBaseline = Math.max(0, Math.min(100, Math.round(attendanceBaseline)));
  academic.riskFlag = academic.attendanceBaseline < 60 || (academic.diagnostic.score ?? 100) < 40;
  await ref.update({ academic });
  return academic;
}
