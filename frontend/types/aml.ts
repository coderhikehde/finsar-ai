import type { components } from "@/lib/api-schema";

/** Generated OpenAPI component schemas (see `npm run generate:api`). */
export type ApiSchemas = components["schemas"];
export type ApiAlert = ApiSchemas["AlertDto"];
export type ApiSarListItem = ApiSchemas["SarListItemDto"];
export type ApiRegulationDocument = ApiSchemas["RegulationDocumentDto"];
export type ApiTransaction = ApiSchemas["TransactionDto"];
export type ApiAlertPage = ApiSchemas["PageDtoAlertDto"];
export type ApiSarPage = ApiSchemas["PageDtoSarListItemDto"];
export type ApiTransactionPage = ApiSchemas["PageDtoTransactionDto"];

export type RiskStatus = "NORMAL" | "UNDER_INVESTIGATION" | "FROZEN" | string;

export type Role = "ANALYST" | "SENIOR_ANALYST" | "COMPLIANCE_OFFICER" | "ADMIN";

export interface Account {
  id: number;
  accountNumber: string;
  holderName: string;
  occupation: string;
  declaredMonthlyIncome: number;
  currentBalance: number;
  riskStatus: RiskStatus;
  accountType?: string;
  pan?: string | null;
  kycStatus?: string;
}

export interface CreateAccountInput {
  accountNumber: string;
  holderName: string;
  occupation: string;
  declaredMonthlyIncome: number;
  currentBalance: number;
  riskStatus?: RiskStatus;
  accountType?: "SAVINGS" | "CURRENT" | "CORPORATE";
  pan?: string;
  kycStatus?: "PENDING" | "VERIFIED" | "REJECTED" | "EXPIRED";
}

export type UpdateAccountInput = Omit<CreateAccountInput, "accountNumber">;

export interface IngestTransactionInput {
  fromAccount: string;
  toAccount: string;
  amount: number;
  timestamp?: string;
  channel: "UPI" | "IMPS" | "NEFT" | "RTGS" | "SWIFT" | "CASH" | "CHEQUE";
  flagReason?: string;
  country?: string;
}

export interface IngestionAccepted {
  requestId: string;
  status: string;
  accepted: number;
  idempotencyKey: string;
  duplicate: boolean;
}

export interface Transaction {
  id: number;
  fromAccount: string;
  toAccount: string;
  amount: number;
  timestamp: string;
  channel: string;
  flagReason: string | null;
}

export interface SystemStatus {
  engine: string;
  virtualThreads: string;
  rag: string;
  rbiIndex: string;
  llmMode: string;
}

export interface AccountFeed {
  accounts: Account[];
  recentTransactions: Transaction[];
  systemStatus: SystemStatus;
}

export interface SimulationResult {
  scenario: string;
  message: string;
  account: Account;
  injectedTransactions: Transaction[];
}

export interface VelocityMetrics {
  accountNumber: string;
  transactionCount: number;
  structuredTransactionCount: number;
  structuredTotal: number;
  totalInflow: number;
  totalOutflow: number;
  declaredMonthlyIncome: number;
  incomeMultiple: number;
  timeToOutflowMinutes: number;
  retentionPercent: number;
  uniqueCounterparties: number;
  crossBorderTransactions: number;
  windowMinutes: number;
  windowDescription: string;
}

export interface RegulatoryClause {
  id: string;
  source: string;
  section: string;
  title: string;
  text: string;
  similarity: number;
}

export interface AgentLog {
  timestamp: string;
  tag: string;
  message: string;
}

/** Nodes returned by the legacy money-flow graph embedded in an investigation. */
export interface GraphNode {
  id: string;
  label: string;
  type: "EXTERNAL_SENDER" | "MONITORED_ACCOUNT" | "BENEFICIARY" | string;
  amount: number;
  risk: string;
}

export interface GraphLink {
  source: string;
  target: string;
  amount: number;
  label: string;
}

export interface MoneyFlowGraph {
  nodes: GraphNode[];
  links: GraphLink[];
}

export interface Evidence {
  declaredMonthlyIncome: number;
  actualInflow: number;
  actualOutflow: number;
  incomeMultiple: number;
  structuredTransactionCount: number;
  retentionMinutes: number;
  retentionPercent: number;
  transactionCount: number;
  auditedWindow: string;
  sqlQuery: string;
}

export interface SarReport {
  id: number;
  referenceNumber: string;
  accountId: number;
  accountNumber: string;
  typology: string;
  riskScore: number;
  citedRbiClause: string;
  sqlEvidenceSummary: string;
  narrativeReport: string;
  status: string;
  createdAt: string;
}

export interface InvestigationResult {
  caseId: string;
  investigationId: string;
  accountNumber: string;
  account: Account;
  sarReport: SarReport;
  metrics: VelocityMetrics;
  evidence: Evidence;
  matchedRegulations: RegulatoryClause[];
  agentExecutionLogs: AgentLog[];
  moneyFlowGraph: MoneyFlowGraph;
  engineMode: string;
  generatedAt: string;
}

export interface FreezeResult {
  account: Account;
  sarStatus: string;
  message: string;
}

export interface ApiError {
  error?: string;
  detail?: string;
  title?: string;
  status?: number;
  timestamp?: string;
  traceId?: string;
}

export interface AuthUser {
  id: number;
  username: string;
  displayName: string;
  role: Role;
  readOnly: boolean;
}

export interface AuthResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  user: AuthUser;
}

export interface InvestigationStep {
  stepNumber: number;
  toolName: string;
  argumentsJson: string;
  resultHash: string;
  resultSummary: string;
  estimatedTokens: number;
  latencyMs: number;
  status: string;
  timestamp: string;
}

export interface InvestigationStreamComplete {
  investigationId: string;
  status: string;
  typology: string | null;
  riskScore: number | null;
  sarReportId: number | null;
}

export type SarActionName = "SUBMIT" | "ESCALATE" | "APPROVE" | "REJECT" | "FILE";

export interface SarTransition {
  id: number;
  fromStatus: string;
  toStatus: string;
  action: string;
  actor: string;
  comment: string | null;
  timestamp: string;
}

export interface SarLifecycle {
  sarId: number;
  referenceNumber: string;
  status: string;
  createdBy: string;
  allowedActions: string[];
  timeline: SarTransition[];
}

export type FreezeRequestStatus = "PENDING" | "APPROVED" | "REJECTED" | string;

export interface FreezeRequest {
  id: number;
  accountNumber: string;
  reason: string;
  requestedBy: string;
  requestedAt: string;
  status: FreezeRequestStatus;
  decidedBy: string | null;
  decidedAt: string | null;
  decisionComment: string | null;
}

export interface AuditLogEntry {
  id: number;
  actor: string;
  action: string;
  entityType: string;
  entityId: string;
  beforeJson: string | null;
  afterJson: string | null;
  ipAddress: string;
  createdAt: string;
  previousHash: string;
  entryHash: string;
}

export interface AuditVerification {
  valid: boolean;
  entries: number;
  brokenAtId: number | null;
  message: string;
}

export interface SpringSort {
  sorted: boolean;
  unsorted: boolean;
  empty: boolean;
}

/** Minimal shape of a Spring Data Page response. */
export interface SpringPage<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
  numberOfElements: number;
  empty: boolean;
}

export interface AdminUser {
  id: number;
  username: string;
  displayName: string;
  role: Role;
  enabled: boolean;
  readOnly: boolean;
}

export interface DemoScenario {
  name: string;
  accountNumber: string;
  expectedTypology: string;
  description: string;
}

export interface DemoResetResponse {
  status: string;
  message: string;
  scenarios: DemoScenario[];
  resetAt: string;
}

export interface AccountGraphNode {
  id: string;
  label: string;
  type: string;
  riskScore: number;
  riskLevel: string;
  inDegree: number;
  outDegree: number;
  inMuleRing: boolean;
  inCycle: boolean;
}

export interface AccountGraphEdge {
  source: string;
  target: string;
  amount: number;
  transactionCount: number;
}

export interface AccountGraph {
  rootAccount: string;
  depth: number;
  nodes: AccountGraphNode[];
  edges: AccountGraphEdge[];
  muleRings: string[][];
  fanInHubs: string[];
  fanOutHubs: string[];
  cycles: string[][];
}

export interface ShortestPath {
  source: string;
  sink: string;
  found: boolean;
  path: string[];
  hops: number;
}

/** A completed investigation persisted in the browser journal (real API output). */
export interface CaseRecord {
  caseId: string;
  savedAt: string;
  durationMs: number;
  result: InvestigationResult;
}

export interface SavedView {
  id: string;
  name: string;
  query: string;
  status: string;
  severity?: string;
  typology?: string;
  accountNumber?: string;
  createdAt: string;
}

/* ------------------------------------------------------------------ */
/* Server-backed compliance queries                                    */
/* ------------------------------------------------------------------ */

/** Uniform page envelope returned by the compliance query endpoints. */
export interface PageDto<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

/** Normalised alert from `GET /api/v1/alerts`. */
export type Alert = Required<ApiAlert>;

/** Normalised SAR list item from `GET /api/v1/sars`. */
export type SarListItem = Required<ApiSarListItem>;

/** Normalised regulation document from `GET /api/v1/regulations`. */
export type RegulationDocument = Required<ApiRegulationDocument>;

export interface AlertQuery {
  severity?: string;
  typology?: string;
  status?: string;
  accountNumber?: string;
  page?: number;
  size?: number;
}

export interface SarQuery {
  status?: string;
  typology?: string;
  accountNumber?: string;
  page?: number;
  size?: number;
}
