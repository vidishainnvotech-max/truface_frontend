import type {
  DepartmentShare,
  IotNodeRow,
  LineFeedRow,
  LocationYield,
  NamedShare,
  RecentLogRow,
} from "@/types/reports";

/* ---------- Daily report ---------- */

export const mockLineFeeds: LineFeedRow[] = [
  {
    id: "lf-1",
    employeeName: "Rajesh Kumar",
    employeeId: "TF-1042",
    department: "Tech Ops",
    checkIn: "09:15 AM",
    checkOut: "06:05 PM",
    method: "face",
    status: "on-time",
  },
  {
    id: "lf-2",
    employeeName: "Amit Sharma",
    employeeId: "TF-1088",
    department: "Operations",
    checkIn: "09:18 AM",
    checkOut: "06:00 PM",
    method: "rfid",
    status: "on-time",
  },
  {
    id: "lf-3",
    employeeName: "Priya Patel",
    employeeId: "TF-1120",
    department: "QA Team",
    checkIn: "09:32 AM",
    checkOut: "06:15 PM",
    method: "face",
    status: "late",
  },
  {
    id: "lf-4",
    employeeName: "Vikram Singh",
    employeeId: "TF-1049",
    department: "Logistics",
    checkIn: "09:41 AM",
    checkOut: "06:30 PM",
    method: "fingerprint",
    status: "late",
  },
  {
    id: "lf-5",
    employeeName: "Sunita Rao",
    employeeId: "TF-1210",
    department: "Management",
    checkIn: "09:45 AM",
    checkOut: "06:45 PM",
    method: "face",
    status: "on-time",
  },
  {
    id: "lf-6",
    employeeName: "Anita Desai",
    employeeId: "TF-1152",
    department: "Tech Ops",
    checkIn: "09:05 AM",
    checkOut: "06:00 PM",
    method: "face",
    status: "on-time",
  },
  {
    id: "lf-7",
    employeeName: "Rohan Mehta",
    employeeId: "TF-1077",
    department: "Finance",
    checkIn: "09:11 AM",
    checkOut: "05:30 PM",
    method: "rfid",
    status: "on-time",
  },
  {
    id: "lf-8",
    employeeName: "Kavita Rao",
    employeeId: "TF-1221",
    department: "HR & Admin",
    checkIn: "—",
    checkOut: "—",
    method: "none",
    status: "absent",
  },
];

export const mockHourlyActive = [
  { hour: "9 AM", today: 180, yesterday: 165 },
  { hour: "10 AM", today: 420, yesterday: 390 },
  { hour: "11 AM", today: 610, yesterday: 580 },
  { hour: "12 PM", today: 540, yesterday: 520 },
  { hour: "1 PM", today: 690, yesterday: 640 },
  { hour: "2 PM", today: 720, yesterday: 675 },
  { hour: "3 PM", today: 680, yesterday: 640 },
  { hour: "4 PM", today: 590, yesterday: 550 },
  { hour: "5 PM", today: 310, yesterday: 290 },
];

export const mockDepartmentShares: DepartmentShare[] = [
  { label: "Tech Ops", pct: 30, count: 720, color: "#2563eb" },
  { label: "Operations", pct: 27, count: 650, color: "#16a34a" },
  { label: "Logistics", pct: 20, count: 480, color: "#f59e0b" },
  { label: "QA", pct: 13, count: 320, color: "#0180c1" },
  { label: "Finance", pct: 10, count: 241, color: "#dc2626" },
];

/* ---------- Monthly report ---------- */

export const mockMonthlyVolume = [
  { day: "Oct 1", headcount: 1450 },
  { day: "Oct 2", headcount: 1520 },
  { day: "Oct 4", headcount: 1380 },
  { day: "Oct 6", headcount: 1610 },
  { day: "Oct 8", headcount: 1700 },
  { day: "Oct 10", headcount: 1650 },
  { day: "Oct 12", headcount: 1780 },
  { day: "Oct 15", headcount: 1840 },
  { day: "Oct 18", headcount: 1960 },
  { day: "Oct 20", headcount: 2010 },
  { day: "Oct 22", headcount: 2150 },
  { day: "Oct 25", headcount: 2280 },
  { day: "Oct 28", headcount: 2350 },
  { day: "Oct 30", headcount: 2400 },
];

export const mockDepartmentComparison: NamedShare[] = [
  { label: "Tech Ops", staff: 1230, pct: 85, color: "#2563eb" },
  { label: "Operations", staff: 905, pct: 62, color: "#16a34a" },
  { label: "Logistics", staff: 453, pct: 33, color: "#f59e0b" },
];

export const mockLocationYield: LocationYield[] = [
  { label: "Pune Plant", pct: 96, color: "#2563eb" },
  { label: "Chennai Hub", pct: 88, color: "#16a34a" },
  { label: "Mumbai HQ", pct: 81, color: "#f59e0b" },
];

/* ---------- Employee report ---------- */

export const mockPunchDeviation = [
  { day: "18 Oct", minutes: 12 },
  { day: "19 Oct", minutes: 7 },
  { day: "20 Oct", minutes: 18 },
  { day: "21 Oct", minutes: 6 },
  { day: "22 Oct", minutes: 9 },
  { day: "23 Oct", minutes: 24 },
  { day: "24 Oct", minutes: 11 },
];

export const mockRecentLog: RecentLogRow[] = [
  { date: "24 Oct", checkIn: "08:02", checkOut: "17:10", duration: "9h 08m", method: "face", status: "success" },
  { date: "23 Oct", checkIn: "08:05", checkOut: "17:05", duration: "9h 00m", method: "rfid", status: "success" },
  { date: "22 Oct", checkIn: "08:09", checkOut: "17:12", duration: "9h 03m", method: "fingerprint", status: "success" },
  { date: "21 Oct", checkIn: "—", checkOut: "—", duration: "—", method: null, status: "absent" },
  { date: "20 Oct", checkIn: "08:10", checkOut: "17:08", duration: "8h 58m", method: "fingerprint", status: "success" },
];

/* ---------- Location report ---------- */

export const mockIotNodes: IotNodeRow[] = [
  { id: "node-1", device: "Factory Gate 01", location: "Pune Main Entry", state: "online", confidence: "99.8%" },
  { id: "node-2", device: "Assembly Cam B", location: "Pune Assembly Line A", state: "online", confidence: "98.7%" },
  { id: "node-3", device: "Warehouse RFID Hub", location: "Pune Warehouse Gate", state: "online", confidence: "97.4%" },
  { id: "node-4", device: "Packing Terminal", location: "Pune Packing Line", state: "offline", confidence: "95.2%" },
];

export const mockDeploymentSegments = [
  { name: "Assembly Line A", value: 1230, pct: 80, color: "#2563eb" },
  { name: "Assembly Line B", value: 280, pct: 20, color: "#f59e0b" },
];

export const mockLocationTrend = [
  { day: "18 Oct", headcount: 2180 },
  { day: "19 Oct", headcount: 2050 },
  { day: "20 Oct", headcount: 2260 },
  { day: "21 Oct", headcount: 1980 },
  { day: "22 Oct", headcount: 2310 },
  { day: "23 Oct", headcount: 2240 },
  { day: "24 Oct", headcount: 2412 },
];
