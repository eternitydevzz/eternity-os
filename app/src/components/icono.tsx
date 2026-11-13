import {
  Activity, AtSign, BookOpen, Bug, Calendar, CircleCheck, CircleDashed, CircleDot, Clapperboard, Cpu, Flame, FolderOpen,
  GraduationCap, Hand, Handshake, House, Inbox, KeyRound, LifeBuoy, ListChecks, Loader, Lock, Megaphone, MessageSquare,
  Minus, PartyPopper, Phone, PhoneCall, Repeat, Rocket, Settings, ShieldCheck, TriangleAlert, UserCheck, Video, type LucideIcon,
} from "lucide-react";

// Los iconos se guardan por nombre (como en la maqueta: «megaphone», «phone-call»…). Si falta uno, se añade aquí.
const ICONOS: Record<string, LucideIcon> = {
  activity: Activity, "at-sign": AtSign, "book-open": BookOpen, bug: Bug, calendar: Calendar, "circle-check": CircleCheck,
  "circle-dashed": CircleDashed, "circle-dot": CircleDot, clapperboard: Clapperboard, cpu: Cpu, flame: Flame, "folder-open": FolderOpen,
  "graduation-cap": GraduationCap, hand: Hand, handshake: Handshake, house: House, inbox: Inbox, "key-round": KeyRound,
  "life-buoy": LifeBuoy, "list-checks": ListChecks, loader: Loader, lock: Lock, megaphone: Megaphone, "message-square": MessageSquare,
  minus: Minus, "party-popper": PartyPopper, phone: Phone, "phone-call": PhoneCall, repeat: Repeat, rocket: Rocket, settings: Settings,
  "shield-check": ShieldCheck, "alert-triangle": TriangleAlert, "user-check": UserCheck, video: Video,
};

export function Icono({ nombre, className = "h-4 w-4", style }: { nombre: string; className?: string; style?: React.CSSProperties }) {
  const I = ICONOS[nombre] ?? CircleDot;
  return <I className={className} style={style} aria-hidden="true" />;
}
