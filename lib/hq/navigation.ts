import { Activity, BarChart3, BriefcaseBusiness, ChartNoAxesCombined, CircleDollarSign, FileText, Flag, Gauge, Goal, MapPinned, Megaphone, Rocket, Settings2, SquareCheckBig, Workflow } from "lucide-react";

export const HQ_MODULES = [
  { slug: "overview", label: "Overview", href: "/admin/hq", icon: Gauge, planned: "Executive summary of verified operating measures." },
  { slug: "growth", label: "Growth", href: "/admin/hq/growth", icon: ChartNoAxesCombined, planned: "Account growth and retention measures. Retention analytics are unavailable until their definitions and privacy scope are approved." },
  { slug: "product-analytics", label: "Product Analytics", href: "/admin/hq/product-analytics", icon: Activity, planned: "Aggregate product usage measures from approved existing records. No behavioral tracking is planned in this phase." },
  { slug: "finance", label: "Finance", href: "/admin/hq/finance", icon: CircleDollarSign, planned: "Revenue, expenses, cash and reconciliation. A finance source of truth and restricted access model are required first." },
  { slug: "partnerships", label: "Partnerships", href: "/admin/hq/partnerships", icon: BriefcaseBusiness, planned: "Commercial relationships, opportunities, agreements and deliverables, subject to a confidential data access review." },
  { slug: "ads-manager", label: "Ads Manager", href: "/admin/hq/ads-manager", icon: Megaphone, planned: "Campaign planning and placement operations. Advertising delivery remains disabled; no SDK or ad delivery is connected." },
  { slug: "objectives", label: "Objectives", href: "/admin/hq/objectives", icon: Goal, planned: "Configurable business objectives, KPI targets, owners and milestones." },
  { slug: "tasks", label: "Tasks", href: "/admin/hq/tasks", icon: SquareCheckBig, planned: "Internal work ownership, priorities, due dates and progress." },
  { slug: "automations", label: "Automations", href: "/admin/hq/automations", icon: Workflow, planned: "Scheduled operational workflows and notifications with monitoring and recipient controls." },
  { slug: "courses", label: "Courses", href: "/admin/hq/courses", icon: MapPinned, planned: "Course library: scorecards, mapped shapes and Wrapped pictures." },
  { slug: "sponsors", label: "Sponsors", href: "/admin/hq/sponsors", icon: Flag, planned: "Sponsor names and artwork for the 3D course kit's grandstands, tents, leaderboards and signs." },
  { slug: "releases", label: "Releases", href: "/admin/hq/releases", icon: Rocket, planned: "Every app build with its release notes, saved automatically; pick what players see." },
  { slug: "reports", label: "Reports", href: "/admin/hq/reports", icon: BarChart3, planned: "Aggregate business reports and later scheduled summaries." },
  { slug: "documents", label: "Documents", href: "/admin/hq/documents", icon: FileText, planned: "Private business documents and templates with access and retention controls." },
  { slug: "settings", label: "Settings", href: "/admin/hq/settings", icon: Settings2, planned: "HQ configuration and future permission controls. Existing platform-admin permissions are unchanged." },
] as const;
