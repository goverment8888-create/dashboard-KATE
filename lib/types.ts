export type Role = "superadmin" | "member";
export type Lang = "it" | "en" | "ru";

export interface Member {
  id: string;
  name: string;
  role: Role;
  mwrUsername?: string | null;
  pinHash: string;
  active: boolean;
  lang?: Lang;
  lastSeen?: string | null;
  createdAt?: string;
  telegramId?: number | null;
  telegramName?: string | null;
}

export interface Invite {
  token: string;
  memberId: string;
  createdAt: string;
  expiresAt: string;
  usedAt?: string | null;
}

export interface DailyReport {
  memberId: string;
  date: string;
  contatti: number;
  followup: number;
  presentazioni: number;
  guestPass: number;
  iscrizioni: number;
  incontri?: number;
  note?: string | null;
  source?: "app" | "telegram";
}

export const REPORT_FIELDS = [
  { key: "contatti", target: 5 },
  { key: "followup", target: 5 },
  { key: "presentazioni", target: 2 },
  { key: "guestPass", target: 1 },
  { key: "iscrizioni", target: 0 },
] as const;

export interface Question {
  id: string;
  date: string;
  memberId: string | null;
  text: string;
  i18n?: Partial<Record<Lang, string>>;
  source: "auto" | "leader";
  reason?: string | null;
}

export interface Answer {
  questionId: string;
  memberId: string;
  date: string;
  text: string;
  createdAt: string;
}

export interface FileItem {
  id: string;
  memberId: string;
  date: string;
  name: string;
  size: number;
  type: string;
  note?: string | null;
  createdAt: string;
}

export interface TeamMemberMwr {
  username: string;
  firstName: string;
  lastName: string;
  country: string;
  joinDate: string | null;
  level: number;
  active: boolean;
  membershipActive?: boolean;
  qualified: boolean;
  membership: string;
  turbo: boolean;
  rank: string;
  lifetimeRank?: string;
  qla: number;
  teamPoints: number;
  leftPoints?: number;
  rightPoints?: number;
  customers?: number;
  nextBillingDate?: string | null;
  qualifiedChangedOn?: string | null;
  sponsor: string;
}

export interface LeaderSnapshot {
  date: string;
  mwrId?: string | null;
  rank?: string | null;
  nextRank?: string | null;
  pctToNextRank?: number | null;
  qualificationPts?: number | null;
  ambassadorStatus?: string | null;
  teamSponsorPoints?: number | null;
  dualTeamPoints?: number | null;
  leftPoints?: number | null;
  rightPoints?: number | null;
  residualBalance?: number | null;
  pctNextResidual?: number | null;
  carBonusPct?: number | null;
  boost?: { gold: [number, number] | null; platinum: [number, number] | null } | null;
  customers?: number | null;
  guestPassesAvailable?: number | null;
  guestPassesRedeemed?: number | null;
  commissionsPending?: number | null;
  orgRecords?: number | null;
}

export interface State {
  v: 1;
  members: Member[];
  invites: Invite[];
  reports: DailyReport[];
  questions: Question[];
  answers: Answer[];
  files: FileItem[];
  leader: LeaderSnapshot | null;
  leaderHistory: LeaderSnapshot[];
  team: TeamMemberMwr[];
  teamSyncedAt: string | null;
  agenda?: Agenda | null;
  telegram?: TgMessage[];
  goals?: WeeklyGoal[];
  botUsername?: string | null;
  remindersEnabled?: boolean;
  remindersLog?: { at: string; kind: string; sent: number }[];
}

export interface WeeklyGoal {
  memberId: string;
  week: string;
  contatti?: number;
  inviti?: number;
  incontri?: number;
  presentazioni?: number;
  partner?: number;
  formazione?: string | null;
  setAt: string;
  source: "app" | "telegram";
}

export interface AgendaEvent {
  source: "calendar";
  id: string;
  title: string;
  start: string;
  end: string;
  allDay: boolean;
  zoomUrl: string | null;
  calendar: string;
}

export interface AgendaEmail {
  source: "gmail";
  id: string;
  threadId: string;
  subject: string;
  from: string;
  date: string;
  unread: boolean;
  zoomUrl: string | null;
  snippet: string;
  link: string;
}

export interface Agenda {
  syncedAt: string;
  timeZone?: string;
  events: AgendaEvent[];
  emails: AgendaEmail[];
  inbox?: { unreadInbox?: number; unreadImportant?: number };
}

export interface TgMessage {
  id: string;
  chatId: number;
  chatTitle: string;
  chatType: string;
  from: string;
  fromId: number | null;
  date: string;
  text: string;
}

export interface Session {
  memberId: string;
  role: Role;
  name: string;
}
