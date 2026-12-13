import type {
  AccountFeed,
  AuthResponse,
  InvestigationResult,
  SarLifecycle
} from "../types/aml";

const primaryAccount = {
  id: 1,
  accountNumber: "10294",
  holderName: "Aarav Sharma",
  occupation: "College Student",
  declaredMonthlyIncome: 5000,
  currentBalance: 2100,
  riskStatus: "UNDER_INVESTIGATION"
};

export const accountFeed: AccountFeed = {
  accounts: [
    primaryAccount,
    {
      id: 2,
      accountNumber: "88310",
      holderName: "Nexus Exports Pvt Ltd",
      occupation: "Shell Corp",
      declaredMonthlyIncome: 250000,
      currentBalance: 820000,
      riskStatus: "FROZEN"
    },
    {
      id: 3,
      accountNumber: "44912",
      holderName: "Priya Nair",
      occupation: "Salaried Software Engineer",
      declaredMonthlyIncome: 185000,
      currentBalance: 425000,
      riskStatus: "NORMAL"
    }
  ],
  recentTransactions: [
    {
      id: 1,
      fromAccount: "CAMPUS-CANTEEN",
      toAccount: "10294",
      amount: 180,
      timestamp: "2026-12-12T10:00:00",
      channel: "UPI",
      flagReason: null
    },
    {
      id: 2,
      fromAccount: "SENDER-ONE",
      toAccount: "10294",
      amount: 49500,
      timestamp: "2026-12-12T10:01:00",
      channel: "IMPS",
      flagReason: null
    },
    {
      id: 3,
      fromAccount: "SENDER-TWO",
      toAccount: "10294",
      amount: 49500,
      timestamp: "2026-12-12T10:05:00",
      channel: "IMPS",
      flagReason: null
    },
    {
      id: 4,
      fromAccount: "10294",
      toAccount: "OFFSHORE-LLC",
      amount: 98000,
      timestamp: "2026-12-12T10:06:00",
      channel: "SWIFT",
      flagReason: "Cross-border pass-through"
    },
    {
      id: 5,
      fromAccount: "EMPLOYER-TECH-INDIA",
      toAccount: "44912",
      amount: 185000,
      timestamp: "2026-12-10T09:00:00",
      channel: "NEFT",
      flagReason: "Monthly salary credit"
    }
  ],
  systemStatus: {
    engine: "SPRING_BOOT_3_JAVA_21",
    virtualThreads: "ACTIVE",
    rag: "ONLINE",
    rbiIndex: "v2024.2",
    llmMode: "DETERMINISTIC_FALLBACK"
  }
};

export const authResponse: AuthResponse = {
  accessToken: "test-access-token",
  tokenType: "Bearer",
  expiresIn: 900,
  user: {
    id: 3,
    username: "compliance",
    displayName: "Rohan Compliance Officer",
    role: "COMPLIANCE_OFFICER",
    readOnly: false
  }
};

export const investigationResult: InvestigationResult = {
  caseId: "CASE-2026-501",
  investigationId: "11111111-1111-1111-1111-111111111111",
  accountNumber: "10294",
  account: primaryAccount,
  sarReport: {
    id: 501,
    referenceNumber: "SAR-2026-501",
    accountId: 1,
    accountNumber: "10294",
    typology: "SMURFING_STRUCTURING",
    riskScore: 92,
    citedRbiClause:
      "RBI Master Directions - Section 38: Monitoring of transactions and structuring thresholds apply to all regulated entities.",
    sqlEvidenceSummary:
      "Audited burst window: declared monthly income ₹5,000; actual inflow ₹2,47,500; 5 structured credits; retention 6 minutes.",
    narrativeReport:
      "Suspicious Activity Report for FIU-IND. Account #10294 is held by Aarav Sharma (College Student) with declared monthly income of ₹5,000. During the audited burst window the account received ₹2,47,500 across 12 transactions, including 5 credits between ₹45,000 and ₹49,999. Inflow was 49.50x the declared monthly income. The funds were consolidated and transferred out within 6 minutes, retaining only 1.0% of incoming funds. The activity is consistent with structuring and rapid layering and is not commensurate with the customer's declared profile.",
    status: "DRAFT",
    createdAt: "2026-12-12T10:30:00"
  },
  metrics: {
    accountNumber: "10294",
    transactionCount: 12,
    structuredTransactionCount: 5,
    structuredTotal: 247500,
    totalInflow: 247500,
    totalOutflow: 245000,
    declaredMonthlyIncome: 5000,
    incomeMultiple: 49.5,
    timeToOutflowMinutes: 6,
    retentionPercent: 1.01,
    uniqueCounterparties: 7,
    crossBorderTransactions: 1,
    windowMinutes: 10,
    windowDescription: "Rolling 10-minute burst window"
  },
  evidence: {
    declaredMonthlyIncome: 5000,
    actualInflow: 247500,
    actualOutflow: 245000,
    incomeMultiple: 49.5,
    structuredTransactionCount: 5,
    retentionMinutes: 6,
    retentionPercent: 1.01,
    transactionCount: 12,
    auditedWindow: "Rolling 10-minute burst window ending 10:10 IST",
    sqlQuery:
      "SELECT account_number, SUM(amount) FROM transactions WHERE txn_timestamp >= :windowStart AND amount BETWEEN 45000 AND 49999 GROUP BY account_number;"
  },
  matchedRegulations: [
    {
      id: "reg-1",
      source: "RBI Master Directions",
      section: "Section 38",
      title: "Monitoring of transactions",
      text: "Regulated entities shall monitor transactions for structuring below reporting thresholds and preserve supporting records.",
      similarity: 0.92
    },
    {
      id: "reg-2",
      source: "FATF Recommendation 20",
      section: "Rule 7.1",
      title: "Suspicious transaction reporting",
      text: "Institutions shall preserve the transaction chain and the identity of the originator and beneficiary before submitting a suspicious activity report.",
      similarity: 0.86
    }
  ],
  agentExecutionLogs: [
    {
      timestamp: "00:01",
      tag: "RULE_ENGINE",
      message: "Velocity spike: ₹2,47,500 inflow vs ₹5,000 declared income (49.5x ratio); 4 detection alerts"
    },
    {
      timestamp: "00:02",
      tag: "SPRING_AI_TOOL",
      message: "Invoking getAccountKYCProfile(#10294), calculateVelocityMetrics(), runGraphAnalysis()"
    },
    {
      timestamp: "00:03",
      tag: "PGVECTOR_RAG",
      message: "Matched RBI Master Directions Section 38 (Cosine Similarity: 0.92)"
    },
    {
      timestamp: "00:04",
      tag: "SAR_GENERATOR",
      message: "Generated statutory SAR Dossier #SAR-2026-501"
    }
  ],
  moneyFlowGraph: {
    nodes: [
      { id: "SENDER-ONE", label: "SENDER-ONE", type: "EXTERNAL_SENDER", amount: 49500, risk: "MEDIUM" },
      { id: "10294", label: "10294", type: "MONITORED_ACCOUNT", amount: 247500, risk: "CRITICAL" },
      { id: "OFFSHORE-LLC", label: "OFFSHORE-LLC", type: "BENEFICIARY", amount: 98000, risk: "HIGH" }
    ],
    links: [
      { source: "SENDER-ONE", target: "10294", amount: 49500, label: "IMPS" },
      { source: "10294", target: "OFFSHORE-LLC", amount: 98000, label: "SWIFT" }
    ]
  },
  engineMode: "DETERMINISTIC_FALLBACK",
  generatedAt: "2026-12-12T10:30:05"
};

export const sarDraft: SarLifecycle = {
  sarId: 501,
  referenceNumber: "SAR-2026-501",
  status: "DRAFT",
  createdBy: "compliance",
  allowedActions: ["SUBMIT"],
  timeline: []
};

export const sarUnderReview: SarLifecycle = {
  sarId: 501,
  referenceNumber: "SAR-2026-501",
  status: "UNDER_REVIEW",
  createdBy: "compliance",
  allowedActions: ["APPROVE", "REJECT", "ESCALATE"],
  timeline: [
    {
      id: 1,
      fromStatus: "DRAFT",
      toStatus: "UNDER_REVIEW",
      action: "SUBMIT",
      actor: "compliance",
      comment: "Submitted for principal officer review",
      timestamp: "2026-12-12T11:00:00"
    }
  ]
};
