/**
 * Icon name mapper
 * Maps common Material Design icon names to Lucide icon components.
 *
 * Svelte has no maintained scoped Radix icon package (unlike Vue's
 * @radix-icons/vue), so this uses @lucide/svelte for full coverage of
 * the same name set the React/Vue icon maps use. A handful of names
 * (Home, Trash2, TriangleAlert, CircleHelp, MoreHorizontal,
 * MoreVertical, Link2) were renamed in this lucide major version and
 * are only re-exported as per-icon subpaths, not from the package
 * root, so they're imported individually below.
 */
import {
  Search,
  Menu,
  X,
  CircleX,
  Check,
  CircleCheck,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Clock,
  Download,
  Upload,
  Pencil,
  PenLine,
  Plus,
  CirclePlus,
  Minus,
  CircleMinus,
  User,
  Heart,
  Star,
  Bell,
  Mail,
  MailOpen,
  Lock,
  LockOpen,
  Eye,
  EyeOff,
  Settings,
  Share2,
  Copy,
  ExternalLink,
  Bookmark,
  File,
  FileText,
  Image,
  Video,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Camera,
  Smartphone,
  Laptop,
  Monitor,
  Globe,
  Info,
  RefreshCw,
  SlidersHorizontal,
  Grid2x2,
  List,
  Sun,
  Moon,
  Target,
  type LucideProps,
} from '@lucide/svelte'
import type { Component } from 'svelte'
import Home from '@lucide/svelte/icons/home'
import Trash2 from '@lucide/svelte/icons/trash-2'
import TriangleAlert from '@lucide/svelte/icons/triangle-alert'
import CircleHelp from '@lucide/svelte/icons/circle-help'
import MoreHorizontal from '@lucide/svelte/icons/more-horizontal'
import MoreVertical from '@lucide/svelte/icons/more-vertical'
import Link2 from '@lucide/svelte/icons/link-2'

/**
 * Material Design icon name -> Lucide icon component.
 * Covers the same 50+ names as the React/Vue icon maps.
 */
export const ICON_MAP: Record<string, Component<LucideProps>> = {
  home: Home,
  search: Search,
  menu: Menu,
  close: X,
  'close-circle': CircleX,
  check: Check,
  'check-circle': CircleCheck,
  'expand-more': ChevronDown,
  'expand-less': ChevronUp,
  'chevron-left': ChevronLeft,
  'chevron-right': ChevronRight,
  'arrow-upward': ArrowUp,
  'arrow-downward': ArrowDown,
  'arrow-back': ArrowLeft,
  'arrow-forward': ArrowRight,
  'calendar-today': Calendar,
  schedule: Clock,
  download: Download,
  upload: Upload,
  delete: Trash2,
  edit: Pencil,
  'edit-2': PenLine,
  add: Plus,
  'add-circle': CirclePlus,
  remove: Minus,
  'remove-circle': CircleMinus,
  person: User,
  favorite: Heart,
  'favorite-filled': Heart,
  star: Star,
  'star-filled': Star,
  notifications: Bell,
  mail: Mail,
  'mail-open': MailOpen,
  lock: Lock,
  'lock-open': LockOpen,
  visibility: Eye,
  'visibility-off': EyeOff,
  settings: Settings,
  share: Share2,
  'share-2': Share2,
  'content-copy': Copy,
  'open-in-new': ExternalLink,
  'bookmark-border': Bookmark,
  bookmark: Bookmark,
  'insert-drive-file': File,
  description: FileText,
  image: Image,
  'video-library': Video,
  'play-arrow': Play,
  pause: Pause,
  'volume-up': Volume2,
  'volume-off': VolumeX,
  'photo-camera': Camera,
  smartphone: Smartphone,
  laptop: Laptop,
  'desktop-windows': Monitor,
  language: Globe,
  info: Info,
  warning: TriangleAlert,
  help: CircleHelp,
  refresh: RefreshCw,
  tune: SlidersHorizontal,
  'grid-view': Grid2x2,
  list: List,
  'more-horiz': MoreHorizontal,
  'more-vert': MoreVertical,
  link: Link2,
  'light-mode': Sun,
  'dark-mode': Moon,
  'my-location': Target,
}

/**
 * Resolve an icon name to its component. Falls back to a question-mark
 * icon for unknown names so a bad name degrades visibly instead of
 * crashing the render.
 */
export function resolveIcon(name: string): Component<LucideProps> {
  return ICON_MAP[name] ?? CircleHelp
}
