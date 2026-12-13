import type { LucideIcon } from "lucide-react";
import {
  ArrowLeftRight,
  BellRing,
  FolderKanban,
  Landmark,
  LayoutDashboard,
  Network,
  Scale,
  ScrollText,
  Settings,
  ShieldCheck,
  FileText
} from "lucide-react";
import type { Role } from "@/types/aml";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  roles?: Role[];
  shortcut?: string;
  description: string;
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

export const NAV_SECTIONS: NavSection[] = [
  {
    title: "Monitor",
    items: [
      {
        href: "/dashboard",
        label: "Dashboard",
        icon: LayoutDashboard,
        shortcut: "g d",
        description: "Portfolio risk posture and KPIs"
      },
      {
        href: "/alerts",
        label: "Alerts",
        icon: BellRing,
        shortcut: "g a",
        description: "Risk signals requiring triage"
      },
      {
        href: "/cases",
        label: "Cases",
        icon: FolderKanban,
        shortcut: "g c",
        description: "Investigations and case files"
      },
      {
        href: "/accounts",
        label: "Accounts",
        icon: Landmark,
        shortcut: "g u",
        description: "Monitored customers and KYC"
      },
      {
        href: "/transactions",
        label: "Transactions",
        icon: ArrowLeftRight,
        shortcut: "g t",
        description: "Recent transaction stream"
      },
      {
        href: "/network",
        label: "Network Graph",
        icon: Network,
        shortcut: "g n",
        description: "Money-flow topology and mule rings"
      }
    ]
  },
  {
    title: "Regulatory",
    items: [
      {
        href: "/regulations",
        label: "Regulations",
        icon: Scale,
        description: "RBI, PMLA and FATF clauses"
      },
      {
        href: "/reports",
        label: "Reports",
        icon: FileText,
        shortcut: "g r",
        description: "SAR lifecycle, approvals and exports"
      },
      {
        href: "/audit",
        label: "Audit Log",
        icon: ScrollText,
        roles: ["COMPLIANCE_OFFICER", "ADMIN"],
        description: "Tamper-evident activity trail"
      }
    ]
  },
  {
    title: "Workspace",
    items: [
      {
        href: "/settings",
        label: "Settings",
        icon: Settings,
        shortcut: "g s",
        description: "Profile, session, appearance and administration"
      }
    ]
  }
];

export const ROLE_LABELS: Record<Role, string> = {
  ANALYST: "Analyst",
  SENIOR_ANALYST: "Senior Analyst",
  COMPLIANCE_OFFICER: "Compliance Officer",
  ADMIN: "Administrator"
};

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  ANALYST: "Investigates accounts and drafts SARs.",
  SENIOR_ANALYST: "Reviews and escalates investigations.",
  COMPLIANCE_OFFICER: "Approves, rejects and files SARs; approves freezes.",
  ADMIN: "Manages users and platform configuration."
};

export const BRAND_ICON = ShieldCheck;
