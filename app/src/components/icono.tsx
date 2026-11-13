import {
  Activity, AtSign, BookOpen, Bug, Calendar, CircleCheck, CircleDashed, CircleDot, Clapperboard, Cpu, Flame, FolderOpen,
  GraduationCap, Hand, Handshake, House, Inbox, KeyRound, LifeBuoy, ListChecks, Loader, Lock, Megaphone, MessageSquare,
  Minus, PartyPopper, Phone, PhoneCall, Repeat, Rocket, Settings, ShieldCheck, TriangleAlert, UserCheck, Video, BellOff, SearchX, Smartphone, MessageCircle, FileText, Sheet, Presentation, Folder, File, NotebookText, CirclePlay, FileType, Link, LayoutTemplate, LayoutGrid, StickyNote, CalendarX, Columns3, type LucideIcon,
} from "lucide-react";

// Los iconos se guardan por nombre (como en la maqueta: «megaphone», «phone-call»…). Si falta uno, se añade aquí.
const ICONOS: Record<string, LucideIcon> = {
  activity: Activity, "at-sign": AtSign, "book-open": BookOpen, bug: Bug, calendar: Calendar, "circle-check": CircleCheck,
  "circle-dashed": CircleDashed, "circle-dot": CircleDot, clapperboard: Clapperboard, cpu: Cpu, flame: Flame, "folder-open": FolderOpen,
  "graduation-cap": GraduationCap, hand: Hand, handshake: Handshake, house: House, inbox: Inbox, "key-round": KeyRound,
  "life-buoy": LifeBuoy, "list-checks": ListChecks, loader: Loader, lock: Lock, megaphone: Megaphone, "message-square": MessageSquare,
  minus: Minus, "party-popper": PartyPopper, phone: Phone, "phone-call": PhoneCall, repeat: Repeat, rocket: Rocket, settings: Settings,
  "shield-check": ShieldCheck, "alert-triangle": TriangleAlert, "user-check": UserCheck, video: Video,
  // Añadidos en la Tarea 11 (los pedían B, A y D)
  "bell-off": BellOff, "search-x": SearchX, smartphone: Smartphone, "message-circle": MessageCircle, "file-text": FileText, sheet: Sheet, presentation: Presentation, folder: Folder, file: File, "notebook-text": NotebookText, "play-circle": CirclePlay, "file-type": FileType, link: Link, "layout-template": LayoutTemplate, "layout-grid": LayoutGrid, "sticky-note": StickyNote, "calendar-x": CalendarX, "columns-3": Columns3,
};

export function Icono({ nombre, className = "h-4 w-4", style }: { nombre: string; className?: string; style?: React.CSSProperties }) {
  const I = ICONOS[nombre] ?? CircleDot;
  return <I className={className} style={style} aria-hidden="true" />;
}
