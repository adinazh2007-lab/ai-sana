// Типы соответствуют JSON, который отдаёт Rust-бэкенд (см. server/src/domain).
// Поля намеренно camelCase на фронте, бэкенд отдаёт их в этом же виде через serde(rename_all = "camelCase").

export type Mode = "study" | "travel";

export interface Country {
  slug: string;
  name: string;
  region: string;
  mode: Mode;
  heroImage?: string | null;
  summary: string;
  languages: string[];
  currency: string;
  avgMonthlyCostUsd: number;
  englishFriendly: boolean;
  isDemoData: boolean;
  /** Только для стран режима "travel": сезон, когда поездка туда наиболее комфортна. */
  bestSeason?: "winter" | "spring" | "summer" | "autumn" | null;
}

export interface University {
  id: string;
  countrySlug: string;
  name: string;
  city: string;
  englishPrograms: boolean;
  tuitionUsdPerYear: number;
  minGpa: number;
  minIelts: number;
  website?: string | null;
  imageUrl?: string | null;
  isDemoData: boolean;
}

export interface Scholarship {
  id: string;
  countrySlug: string;
  name: string;
  coveragePercent: number;
  englishFriendly: boolean;
  deadline?: string | null;
  description: string;
  isDemoData: boolean;
}

export type AttractionCategory = "history" | "nature" | "city" | "food" | "culture";

export interface Attraction {
  id: string;
  countrySlug: string;
  name: string;
  category: AttractionCategory;
  description: string;
  isDemoData: boolean;
}

export type ChanceLevel = "high" | "medium" | "low";

export interface ChanceInput {
  gpa: number;
  ielts: number;
  budgetUsd: number;
  field: string;
}

export interface ChanceResult {
  countrySlug: string;
  countryName: string;
  percent: number;
  level: ChanceLevel;
  improveTips: string[];
}

export interface ChancesResponse {
  results: ChanceResult[];
  isDemoData: boolean;
}

export interface RecommendationReason {
  countrySlug: string;
  countryName: string;
  matchPercent: number;
  reasons: string[];
  source: "database" | "ai" | "fallback";
  generatedAt: string;
}

export interface RecommendResponse {
  items: RecommendationReason[];
  isDemoData: boolean;
}

export interface PlanItem {
  id: string;
  stage: string;
  title: string;
  description: string;
  done: boolean;
  monthFrom: number;
  monthTo: number;
}

export interface PlanResponse {
  countrySlug: string;
  items: PlanItem[];
  source: "ai" | "fallback";
  generatedAt: string;
  isDemoData: boolean;
}

export interface CompareResponse {
  countries: Country[];
  rows: { label: string; values: string[] }[];
  aiSummary: string;
  source: "ai" | "fallback";
  isDemoData: boolean;
}

export interface BudgetInput {
  rent: number;
  food: number;
  transport: number;
  tuition: number;
  other: number;
}

export interface BudgetResult {
  monthlyTotal: number;
  yearlyTotal: number;
  breakdown: { label: string; value: number; percent: number }[];
}

export interface TravelRecommendInput {
  budgetUsd: number;
  days: number;
  season: "winter" | "spring" | "summer" | "autumn";
  interests: string[];
}

export interface TravelRecommendation {
  countrySlug: string;
  countryName: string;
  matchPercent: number;
  bestSeason: string;
  weeklyBudgetUsd: number;
  topAttractions: string[];
  description: string;
  source: "ai" | "fallback";
}

export interface AttractionsResponse {
  items: Attraction[];
  routeIdea: string;
  source: "ai" | "fallback";
  isDemoData: boolean;
}

export interface TravelRecommendResponse {
  items: TravelRecommendation[];
  isDemoData: boolean;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface UserProfile {
  userId: string;
  email: string;
  name?: string | null;
  gpa?: number | null;
  ielts?: number | null;
  monthlyBudget?: number | null;
  targetField?: string | null;
  createdAt: string;
}

export interface UpdateProfileInput {
  name?: string;
  gpa?: number;
  ielts?: number;
  monthlyBudget?: number;
  targetField?: string;
}

export interface RegisterInput {
  email: string;
  password: string;
  name?: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface ApiErrorBody {
  error: string;
  message: string;
}

export interface VisaInfo {
  countrySlug: string;
  visaType: string;
  whereToApply: string;
  processingTime: string;
  feeUsd: number | null;
  applyMonthsBefore: number;
  financialProofUsd: number | null;
  officialUrl: string;
  notes: string | null;
  isDemoData: boolean;
}

export interface VisaStep {
  id: string;
  countrySlug: string;
  order: number;
  title: string;
  description: string;
}

export type DocumentCategory = "admission" | "visa" | "scholarship";

export interface DocumentTemplate {
  key: string;
  title: string;
  description: string;
  category: DocumentCategory;
  howToGet: string;
  guideSlug: string | null;
}

export interface CountryDocumentLink {
  countrySlug: string;
  documentKey: string;
  required: boolean;
  note: string | null;
}

export interface VisaResponse {
  countrySlug: string;
  visa: VisaInfo;
  steps: VisaStep[];
  documents: { document: DocumentTemplate; link: CountryDocumentLink }[];
  isDemoData: boolean;
}

export interface ChecklistItem {
  key: string;
  title: string;
  description: string;
  howToGet: string;
  required: boolean;
  guideSlug: string | null;
  category: DocumentCategory;
  suggestedMonth: number;
  note?: string;
}

export interface ChecklistResponse {
  countrySlug: string;
  items: ChecklistItem[];
  isDemoData: boolean;
}

export type IssueSeverity = "info" | "warn";

export interface LetterIssue {
  type: string;
  severity: IssueSeverity;
  message: string;
  excerpt?: string;
}

export interface LetterCheckResult {
  score: number;
  wordCount: number;
  issues: LetterIssue[];
  strengths: string[];
}

export interface LetterAnswers {
  whoAreYou?: string;
  whyField?: string;
  keyExperience?: string;
  achievement?: string;
  whyUniversity?: string;
  goals?: string;
  whyYou?: string;
}

export interface LetterDraft {
  id: string;
  userId: string;
  title: string;
  targetCountrySlug: string | null;
  targetUniversity: string | null;
  answers: LetterAnswers;
  text: string;
  createdAt: string;
  updatedAt: string;
}
