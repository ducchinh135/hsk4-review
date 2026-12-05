// One place for every icon in the app (Lucide SVG icons, drawn in currentColor at the text size).
// Use a name from ICONS: <Icon name="audio" />. Data files and routes store these names, never emoji.
import {
  ArrowRight, BookMarked, BookOpen, BookPlus, BookX, Brain, Calendar, Check, ChevronsLeft, ChevronsRight,
  Circle, CircleCheck, CircleHelp, CircleMinus, CircleX, Clock, Cloud, Crown, Droplet, Eye, FileText, Flag,
  Flame, Flower2, Gamepad2, Gem, Gift, Hand, Hash, Headphones, Heart, History, House, Keyboard, Layers, Leaf,
  Library, Lightbulb, Link, List, MessageCircle, MessageSquareText, Mic, NotebookPen, Pause, PartyPopper,
  PenLine, Pencil, Pin, Play, RotateCcw, Scale, ScanSearch, Search, Settings, Shuffle, Snowflake, Sparkles,
  Sprout, Square, Target, Timer, Trash2, TreeDeciduous, TriangleAlert, Trophy, User, Volume2, VolumeX, X, Zap,
  Medal, Gauge, CaseSensitive, ChevronLeft, ChevronRight, LogOut, BookOpenText, Hourglass,
} from 'lucide-react';

export const ICONS = {
  // sections
  home: House,
  vocab: Library,
  grammar: BookOpen,
  compare: Scale,
  listening: Headphones,
  reading: FileText,
  speaking: MessageSquareText,
  writing: PenLine,
  exam: NotebookPen,
  mistakes: BookX,
  games: Gamepad2,
  tree: TreeDeciduous,
  badges: Medal,
  settings: Settings,
  user: User,
  flashcards: Layers,
  // results and actions
  correct: CircleCheck,
  wrong: CircleX,
  check: Check,
  close: X,
  unanswered: Circle,
  hard: CircleMinus,
  retry: RotateCcw,
  shuffle: Shuffle,
  audio: Volume2,
  mute: VolumeX,
  play: Play,
  pause: Pause,
  stop: Square,
  mic: Mic,
  speed: Gauge,
  hint: Lightbulb,
  celebrate: PartyPopper,
  finish: Flag,
  flag: Flag,
  target: Target,
  tips: BookMarked,
  extra: BookPlus,
  question: CircleHelp,
  warning: TriangleAlert,
  search: Search,
  detail: ScanSearch,
  number: Hash,
  dialogue: MessageCircle,
  infer: Brain,
  link: Link,
  pencil: Pencil,
  pin: Pin,
  keyboard: Keyboard,
  letters: CaseSensitive,
  meteor: Zap,
  time: Timer,
  clock: Clock,
  history: History,
  trash: Trash2,
  menu: List,
  eye: Eye,
  next: ArrowRight,
  cloud: Cloud,
  calendar: Calendar,
  wave: Hand,
  collapse: ChevronsLeft,
  expand: ChevronsRight,
  // motivation
  streak: Flame,
  freeze: Snowflake,
  water: Droplet,
  leaf: Leaf,
  sprout: Sprout,
  flower: Flower2,
  crown: Crown,
  trophy: Trophy,
  gem: Gem,
  sparkles: Sparkles,
  gift: Gift,
  heart: Heart,
  // exam room
  back: ChevronLeft,
  forward: ChevronRight,
  exit: LogOut,
  layers: Layers,
  book: BookOpenText,
  hourglass: Hourglass,
};

// `fill` paints the shape (a full heart); otherwise icons are outlines.
export default function Icon({ name, size = '1.1em', className = '', fill, label, ...rest }) {
  const Svg = ICONS[name];
  if (!Svg) return null;
  return (
    <Svg
      size={size}
      strokeWidth={2}
      className={'icon icon-' + name + (className ? ' ' + className : '')}
      fill={fill ? 'currentColor' : 'none'}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? 'img' : undefined}
      focusable="false"
      {...rest}
    />
  );
}
