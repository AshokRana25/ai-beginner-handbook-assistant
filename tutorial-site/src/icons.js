import {
  Activity, ArrowLeft, ArrowRight, Bookmark, BookmarkCheck, BookOpen, Bot, Brain, BriefcaseBusiness, ChartNoAxesCombined,
  Check, ChevronLeft, ChevronRight, CircleCheck, CircleHelp, ClipboardList, Clock, Cloud, CodeXml, Copy, Database, Dices,
  Eye, FlaskConical, Files, Flame, GraduationCap, Hammer, House, Keyboard, Layers, Library, Lightbulb, ListChecks, Menu,
  MessageSquare, MessagesSquare, Moon, Network, Newspaper, Orbit, Plug, RotateCcw, Route, Search, ShieldCheck, Shuffle,
  SlidersHorizontal, Sparkles, Sprout, Sun, Target, Terminal, Thermometer, Trash2, TriangleAlert, Trophy, Type, User,
  Workflow, X, Zap
} from 'lucide';

const icons = {
  activity: Activity, 'arrow-left': ArrowLeft, 'arrow-right': ArrowRight, bookmark: Bookmark, 'bookmark-check': BookmarkCheck,
  'book-open': BookOpen, bot: Bot, brain: Brain, 'briefcase-business': BriefcaseBusiness, 'chart-no-axes-combined': ChartNoAxesCombined,
  check: Check, 'chevron-left': ChevronLeft, 'chevron-right': ChevronRight, 'circle-check': CircleCheck, 'circle-help': CircleHelp,
  'clipboard-list': ClipboardList, clock: Clock, cloud: Cloud, 'code-xml': CodeXml, copy: Copy, database: Database, dices: Dices,
  eye: Eye, 'flask-conical': FlaskConical, files: Files, flame: Flame, 'graduation-cap': GraduationCap, hammer: Hammer,
  house: House, keyboard: Keyboard, layers: Layers, library: Library, lightbulb: Lightbulb, 'list-checks': ListChecks, menu: Menu,
  'message-square': MessageSquare, 'messages-square': MessagesSquare, moon: Moon, network: Network, newspaper: Newspaper,
  orbit: Orbit, plug: Plug, 'rotate-ccw': RotateCcw, route: Route, search: Search, 'shield-check': ShieldCheck, shuffle: Shuffle,
  'sliders-horizontal': SlidersHorizontal, sparkles: Sparkles, sprout: Sprout, sun: Sun, target: Target, terminal: Terminal,
  thermometer: Thermometer, 'trash-2': Trash2, 'triangle-alert': TriangleAlert, trophy: Trophy, type: Type, user: User,
  workflow: Workflow, x: X, zap: Zap
};

const attr = attrs => Object.entries(attrs).map(([k, v]) => `${k}="${v}"`).join(' ');

export function icon(name, size = 20) {
  const node = icons[name] ?? icons['book-open'];
  const children = node.map(([tag, attrs]) => `<${tag} ${attr(attrs)}/>`).join('');
  return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${children}</svg>`;
}
