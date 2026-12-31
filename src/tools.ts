import { lazy, type ComponentType } from 'react';
import {
  ArrowLeftRight, Binary, BookOpen, Braces, CalendarClock, CalendarDays, Clock, Code, Columns, Database, Diff, Edit3, FileImage, FileJson, FileText, Fingerprint, FolderDown, GitCompare, GitCompareArrows, Globe, Hash, ImagePlus, KeyRound, Link2, ListFilter, Lock, Palette, Percent, QrCode, Repeat, SearchCode, ShieldCheck, ShieldPlus, Sigma, Terminal, Type, Users, Wand2,
  type LucideIcon,
} from 'lucide-react';

export interface ToolProps { onCopy: (text: string, id: string) => void; copyStatus: string | null }
export type GroupId = 'jwt' | 'json' | 'gen' | 'postman' | 'lists' | 'enc' | 'img';
export interface Tool { id: string; group: GroupId; label: string; icon: LucideIcon; View: ComponentType<ToolProps> }

export const GROUPS: { id: GroupId; title: string; icon: LucideIcon }[] = [
  { id: 'jwt', title: 'JWT', icon: ShieldCheck },
  { id: 'json', title: 'JSON', icon: Braces },
  { id: 'gen', title: 'Generators', icon: Wand2 },
  { id: 'postman', title: 'Postman Tools', icon: Terminal },
  { id: 'lists', title: 'Lists & Others', icon: Columns },
  { id: 'enc', title: 'Encoding', icon: Binary },
  { id: 'img', title: 'Images', icon: ImagePlus },
];

const load = (f: () => Promise<{ default: ComponentType<ToolProps> }>) => lazy(f);

export const TOOLS: Tool[] = [
  { id: 'jwt', group: 'jwt', label: 'JWT Decoder', icon: ShieldCheck, View: load(() => import('./components/tools/JwtDecoder')) },
  { id: 'jwt-encode', group: 'jwt', label: 'JWT Encoder', icon: ShieldPlus, View: load(() => import('./components/tools/JwtEncoder')) },
  { id: 'json', group: 'json', label: 'JSON Formatter', icon: FileJson, View: load(() => import('./components/tools/JsonFormatter')) },
  { id: 'json-extractor', group: 'json', label: 'JSON Extractor', icon: ListFilter, View: load(() => import('./components/tools/JsonFieldExtractor')) },
  { id: 'json-diff', group: 'json', label: 'JSON Comparison', icon: GitCompare, View: load(() => import('./components/tools/JsonDiff')) },
  { id: 'json-convert', group: 'json', label: 'JSON ⇄ YAML / CSV', icon: Repeat, View: load(() => import('./components/tools/JsonConverter')) },
  { id: 'json-types', group: 'json', label: 'JSON → Types / Schema', icon: Braces, View: load(() => import('./components/tools/JsonToTypes')) },
  { id: 'uuid', group: 'gen', label: 'UUID', icon: Fingerprint, View: load(() => import('./components/tools/UuidGenerator')) },
  { id: 'timestamp', group: 'gen', label: 'Timestamp', icon: Clock, View: load(() => import('./components/tools/TimestampTool')) },
  { id: 'test-player', group: 'gen', label: 'Test Players', icon: Users, View: load(() => import('./components/tools/TestPlayerGenerator')) },
  { id: 'password', group: 'gen', label: 'Password', icon: Lock, View: load(() => import('./components/tools/PasswordGenerator')) },
  { id: 'hash', group: 'gen', label: 'Hash / HMAC', icon: Hash, View: load(() => import('./components/tools/HashGenerator')) },
  { id: 'cron', group: 'gen', label: 'Cron Parser', icon: CalendarClock, View: load(() => import('./components/tools/CronParser')) },
  { id: 'date-calc', group: 'gen', label: 'Date Calculator', icon: CalendarDays, View: load(() => import('./components/tools/DateCalculator')) },
  { id: 'mock-data', group: 'gen', label: 'Mock Data / Lorem', icon: Database, View: load(() => import('./components/tools/MockDataGenerator')) },
  { id: 'qr', group: 'gen', label: 'QR Code', icon: QrCode, View: load(() => import('./components/tools/QrCodeTool')) },
  { id: 'postman-beautifier', group: 'postman', label: 'Postman Beautifier', icon: FileJson, View: load(() => import('./components/tools/PostmanBeautifyResequence')) },
  { id: 'postman-editor', group: 'postman', label: 'Postman Editor', icon: Edit3, View: load(() => import('./components/tools/PostmanEditor')) },
  { id: 'postman-parser', group: 'postman', label: 'Postman Parser', icon: FolderDown, View: load(() => import('./components/tools/PostmanParser')) },
  { id: 'curl', group: 'postman', label: 'cURL Converter', icon: Terminal, View: load(() => import('./components/tools/CurlConverter')) },
  { id: 'postman-diff', group: 'postman', label: 'Postman Collection Diff', icon: GitCompareArrows, View: load(() => import('./components/tools/PostmanCollectionDiff')) },
  { id: 'list-comp', group: 'lists', label: 'List Comparator', icon: Columns, View: load(() => import('./components/tools/ListComparator')) },
  { id: 'duplicates', group: 'lists', label: 'Find Duplicates', icon: ListFilter, View: load(() => import('./components/tools/FindDuplicates')) },
  { id: 'list-pretty', group: 'lists', label: 'List Prettifier', icon: Wand2, View: load(() => import('./components/tools/ListPrettifier')) },
  { id: 'url-gen', group: 'lists', label: 'URL Combinator', icon: Link2, View: load(() => import('./components/tools/UrlCombinationGenerator')) },
  { id: 'regex', group: 'lists', label: 'Regex Validator', icon: SearchCode, View: load(() => import('./components/tools/RegexValidator')) },
  { id: 'text-diff', group: 'lists', label: 'Text Diff', icon: Diff, View: load(() => import('./components/tools/TextDiff')) },
  { id: 'code-format', group: 'lists', label: 'HTML/XML/CSS/SQL Format', icon: Code, View: load(() => import('./components/tools/CodeFormatter')) },
  { id: 'text-stats', group: 'lists', label: 'Text Stats & Cleanup', icon: FileText, View: load(() => import('./components/tools/TextStats')) },
  { id: 'markdown', group: 'lists', label: 'Markdown Preview', icon: BookOpen, View: load(() => import('./components/tools/MarkdownPreview')) },
  { id: 'base64', group: 'enc', label: 'Base64', icon: ArrowLeftRight, View: load(() => import('./components/tools/Base64Tool')) },
  { id: 'url-encode', group: 'enc', label: 'URL Encoder / Decoder', icon: Percent, View: load(() => import('./components/tools/UrlEncoderDecoder')) },
  { id: 'num-base', group: 'enc', label: 'Number Bases', icon: Binary, View: load(() => import('./components/tools/NumberBaseConverter')) },
  { id: 'text-case', group: 'enc', label: 'Case Converter', icon: Type, View: load(() => import('./components/tools/TextCaseConverter')) },
  { id: 'url-parser', group: 'enc', label: 'URL Parser', icon: Globe, View: load(() => import('./components/tools/UrlParser')) },
  { id: 'color', group: 'enc', label: 'Color Converter', icon: Palette, View: load(() => import('./components/tools/ColorConverter')) },
  { id: 'entity', group: 'enc', label: 'Entity / Unicode Escape', icon: Sigma, View: load(() => import('./components/tools/EntityEscape')) },
  { id: 'chmod', group: 'enc', label: 'Chmod Calculator', icon: KeyRound, View: load(() => import('./components/tools/ChmodCalculator')) },
  { id: 'image-gen', group: 'img', label: 'Test Image Generator', icon: ImagePlus, View: load(() => import('./components/tools/ImagePlaceholderGenerator')) },
  { id: 'image-b64', group: 'img', label: 'Image ⇄ Base64', icon: FileImage, View: load(() => import('./components/tools/ImageBase64')) },
];

export const toolById = new Map(TOOLS.map(t => [t.id, t]));
export const groupById = new Map(GROUPS.map(g => [g.id as string, g]));
export const toolsOf = (g: GroupId) => TOOLS.filter(t => t.group === g);
