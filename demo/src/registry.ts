import { lazy, type ComponentType } from 'react';
import {
  ArrowLeftRight, Binary, BookOpen, Braces, CalendarClock, CalendarDays, Clock, Code, Columns, Database, Diff, Edit3, FileImage, FileJson, FileText, Fingerprint, FolderDown, GitCompare, GitCompareArrows, Globe, Hash, ImagePlus, KeyRound, Link2, ListFilter, Lock, Palette, Percent, QrCode, Repeat, SearchCode, ShieldCheck, ShieldPlus, Sigma, Terminal, Type, Users, Wand2,
  type LucideIcon,
} from 'lucide-react';

export interface ToolProps { onCopy: (text: string, id: string) => void; copyStatus: string | null }
export type GroupId = 'jwt' | 'json' | 'gen' | 'postman' | 'lists' | 'enc' | 'img';
export interface Tool { id: string; group: GroupId; label: string; icon: LucideIcon; glyph: string; View: ComponentType<ToolProps> }

/** Round 2 only covers JWT and JSON: npx vite build demo --mode round2 */
export const ROUND2 = import.meta.env.MODE === 'round2';
const inScope = (g: GroupId) => !ROUND2 || g === 'jwt' || g === 'json';

export const GROUPS = ([
  { id: 'jwt', title: 'JWT' },
  { id: 'json', title: 'JSON' },
  { id: 'gen', title: 'Generators' },
  { id: 'postman', title: 'Postman Tools' },
  { id: 'lists', title: 'Lists & Others' },
  { id: 'enc', title: 'Encoding' },
  { id: 'img', title: 'Images' },
] as { id: GroupId; title: string }[]).filter(g => inScope(g.id));

const load = (f: () => Promise<{ default: ComponentType<ToolProps> }>) => lazy(f);

export const TOOLS = ([
  { id: 'jwt', group: 'jwt', label: 'JWT Decoder', icon: ShieldCheck, glyph: 'eyJ…', View: load(() => import('../../src/components/tools/JwtDecoder')) },
  { id: 'jwt-encode', group: 'jwt', label: 'JWT Encoder', icon: ShieldPlus, glyph: 'HS256', View: load(() => import('../../src/components/tools/JwtEncoder')) },
  { id: 'json', group: 'json', label: 'JSON Formatter', icon: FileJson, glyph: '{ }', View: load(() => import('../../src/components/tools/JsonFormatter')) },
  { id: 'json-extractor', group: 'json', label: 'JSON Extractor', icon: ListFilter, glyph: '$.id', View: load(() => import('../../src/components/tools/JsonFieldExtractor')) },
  { id: 'json-diff', group: 'json', label: 'JSON Comparison', icon: GitCompare, glyph: '{±}', View: load(() => import('../../src/components/tools/JsonDiff')) },
  { id: 'json-convert', group: 'json', label: 'JSON ⇄ YAML / CSV', icon: Repeat, glyph: 'yml', View: load(() => import('../../src/components/tools/JsonConverter')) },
  { id: 'json-types', group: 'json', label: 'JSON → Types / Schema', icon: Braces, glyph: '<T>', View: load(() => import('../../src/components/tools/JsonToTypes')) },
  { id: 'uuid', group: 'gen', label: 'UUID', icon: Fingerprint, glyph: '', View: load(() => import('../../src/components/tools/UuidGenerator')) },
  { id: 'timestamp', group: 'gen', label: 'Timestamp', icon: Clock, glyph: '', View: load(() => import('../../src/components/tools/TimestampTool')) },
  { id: 'test-player', group: 'gen', label: 'Test Players', icon: Users, glyph: 'LV 42', View: load(() => import('../../src/components/tools/TestPlayerGenerator')) },
  { id: 'password', group: 'gen', label: 'Password', icon: Lock, glyph: '', View: load(() => import('../../src/components/tools/PasswordGenerator')) },
  { id: 'hash', group: 'gen', label: 'Hash / HMAC', icon: Hash, glyph: '9f86d0', View: load(() => import('../../src/components/tools/HashGenerator')) },
  { id: 'cron', group: 'gen', label: 'Cron Parser', icon: CalendarClock, glyph: '*/5 *', View: load(() => import('../../src/components/tools/CronParser')) },
  { id: 'date-calc', group: 'gen', label: 'Date Calculator', icon: CalendarDays, glyph: '', View: load(() => import('../../src/components/tools/DateCalculator')) },
  { id: 'mock-data', group: 'gen', label: 'Mock Data / Lorem', icon: Database, glyph: 'lorem', View: load(() => import('../../src/components/tools/MockDataGenerator')) },
  { id: 'qr', group: 'gen', label: 'QR Code', icon: QrCode, glyph: '▚▞▚', View: load(() => import('../../src/components/tools/QrCodeTool')) },
  { id: 'postman-beautifier', group: 'postman', label: 'Postman Beautifier', icon: FileJson, glyph: '{ … }', View: load(() => import('../../src/components/tools/PostmanBeautifyResequence')) },
  { id: 'postman-editor', group: 'postman', label: 'Postman Editor', icon: Edit3, glyph: 'FN-01', View: load(() => import('../../src/components/tools/PostmanEditor')) },
  { id: 'postman-parser', group: 'postman', label: 'Postman Parser', icon: FolderDown, glyph: '.zip', View: load(() => import('../../src/components/tools/PostmanParser')) },
  { id: 'curl', group: 'postman', label: 'cURL Converter', icon: Terminal, glyph: 'curl', View: load(() => import('../../src/components/tools/CurlConverter')) },
  { id: 'postman-diff', group: 'postman', label: 'Postman Collection Diff', icon: GitCompareArrows, glyph: 'A≠B', View: load(() => import('../../src/components/tools/PostmanCollectionDiff')) },
  { id: 'list-comp', group: 'lists', label: 'List Comparator', icon: Columns, glyph: 'A∩B', View: load(() => import('../../src/components/tools/ListComparator')) },
  { id: 'duplicates', group: 'lists', label: 'Find Duplicates', icon: ListFilter, glyph: '×2', View: load(() => import('../../src/components/tools/FindDuplicates')) },
  { id: 'list-pretty', group: 'lists', label: 'List Prettifier', icon: Wand2, glyph: "'a','b'", View: load(() => import('../../src/components/tools/ListPrettifier')) },
  { id: 'url-gen', group: 'lists', label: 'URL Combinator', icon: Link2, glyph: '?a&b', View: load(() => import('../../src/components/tools/UrlCombinationGenerator')) },
  { id: 'regex', group: 'lists', label: 'Regex Validator', icon: SearchCode, glyph: '/.*/', View: load(() => import('../../src/components/tools/RegexValidator')) },
  { id: 'text-diff', group: 'lists', label: 'Text Diff', icon: Diff, glyph: '+ −', View: load(() => import('../../src/components/tools/TextDiff')) },
  { id: 'code-format', group: 'lists', label: 'HTML/XML/CSS/SQL Format', icon: Code, glyph: '</>', View: load(() => import('../../src/components/tools/CodeFormatter')) },
  { id: 'text-stats', group: 'lists', label: 'Text Stats & Cleanup', icon: FileText, glyph: '¶ 128', View: load(() => import('../../src/components/tools/TextStats')) },
  { id: 'markdown', group: 'lists', label: 'Markdown Preview', icon: BookOpen, glyph: '# md', View: load(() => import('../../src/components/tools/MarkdownPreview')) },
  { id: 'base64', group: 'enc', label: 'Base64', icon: ArrowLeftRight, glyph: 'Zm9v', View: load(() => import('../../src/components/tools/Base64Tool')) },
  { id: 'url-encode', group: 'enc', label: 'URL Encoder / Decoder', icon: Percent, glyph: '%20', View: load(() => import('../../src/components/tools/UrlEncoderDecoder')) },
  { id: 'num-base', group: 'enc', label: 'Number Bases', icon: Binary, glyph: '0xFF', View: load(() => import('../../src/components/tools/NumberBaseConverter')) },
  { id: 'text-case', group: 'enc', label: 'Case Converter', icon: Type, glyph: 'aA_a', View: load(() => import('../../src/components/tools/TextCaseConverter')) },
  { id: 'url-parser', group: 'enc', label: 'URL Parser', icon: Globe, glyph: '://', View: load(() => import('../../src/components/tools/UrlParser')) },
  { id: 'color', group: 'enc', label: 'Color Converter', icon: Palette, glyph: '', View: load(() => import('../../src/components/tools/ColorConverter')) },
  { id: 'entity', group: 'enc', label: 'Entity / Unicode Escape', icon: Sigma, glyph: '&amp;', View: load(() => import('../../src/components/tools/EntityEscape')) },
  { id: 'chmod', group: 'enc', label: 'Chmod Calculator', icon: KeyRound, glyph: '755', View: load(() => import('../../src/components/tools/ChmodCalculator')) },
  { id: 'image-gen', group: 'img', label: 'Test Image Generator', icon: ImagePlus, glyph: '640×480', View: load(() => import('../../src/components/tools/ImagePlaceholderGenerator')) },
  { id: 'image-b64', group: 'img', label: 'Image ⇄ Base64', icon: FileImage, glyph: 'data:', View: load(() => import('../../src/components/tools/ImageBase64')) },
] as Tool[]).filter(t => inScope(t.group));

export const byId = new Map(TOOLS.map(t => [t.id, t]));
export const toolsOf = (g: GroupId) => TOOLS.filter(t => t.group === g);
