import type { IconName } from "@/lib/marketly/data/nav";
import type { LogoIcon } from "@/lib/marketly/data/types";
import {
  ArrowLeftRight, ArrowUpRight, Award, BadgeCheck, Bitcoin, Bookmark, Briefcase, Building, Calendar, ChartColumn,
  Check, ChevronDown, ChevronLeft, ChevronRight, CircleDot, CircleQuestionMark, Coins, DollarSign, Download, Droplet,
  Ellipsis, ExternalLink, Flag, Flame, Fuel, Gem, Globe, Layers, LayoutGrid, Lightbulb, Map, Menu, MessageCircle, Moon,
  Newspaper, Percent, Pickaxe, Rocket, ScanSearch, Search, Shield, ShoppingBag, SlidersHorizontal, SquarePlus, Star,
  Sun, TrendingUp, Trophy, User, UserPlus, Users, X, type LucideIcon, type LucideProps,
} from "lucide-react";

/** Every icon the data layer may name, resolved once here so JSON stays free of imports. */
const icons: Record<IconName | LogoIcon, LucideIcon> = {
  shield: Shield,
  trophy: Trophy,
  globe: Globe,
  star: Star,
  "star-filled": Star,
  help: CircleQuestionMark,
  scan: ScanSearch,
  calendar: Calendar,
  newspaper: Newspaper,
  briefcase: Briefcase,
  trending: TrendingUp,
  options: SlidersHorizontal,
  map: Map,
  bag: ShoppingBag,
  lightbulb: Lightbulb,
  layers: Layers,
  users: Users,
  flag: Flag,
  download: Download,
  building: Building,
  compare: ArrowLeftRight,
  "plus-square": SquarePlus,
  award: Award,
  more: Ellipsis,
  user: User,
  search: Search,
  menu: Menu,
  close: X,
  "chevron-right": ChevronRight,
  "chevron-left": ChevronLeft,
  "chevron-down": ChevronDown,
  sun: Sun,
  moon: Moon,
  check: Check,
  external: ExternalLink,
  verified: BadgeCheck,
  bookmark: Bookmark,
  comment: MessageCircle,
  boost: Rocket,
  features: UserPlus,
  "circle-dot": CircleDot,
  droplet: Droplet,
  flame: Flame,
  gold: Coins,
  copper: Pickaxe,
  barrel: Fuel,
  bitcoin: Bitcoin,
  chart: ChartColumn,
  dollar: DollarSign,
  percent: Percent,
};

export { ArrowUpRight, Gem, LayoutGrid };

export function Icon({ name, ...props }: { name: IconName | LogoIcon } & LucideProps) {
  const Component = icons[name] ?? CircleDot;
  return <Component aria-hidden strokeWidth={props.strokeWidth ?? 1.75} {...props} />;
}

export type { IconName };
