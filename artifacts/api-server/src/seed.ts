import { db } from "@workspace/db";
import {
  tenantsTable,
  usersTable,
  policiesTable,
  workflowTemplatesTable,
  workflowInstancesTable,
  campaignsTable,
  notificationsTable,
  auditLogsTable,
} from "@workspace/db/schema";
import crypto from "crypto";

const TENANT_ID = "tenant-demo-001";

function uid(prefix: string) {
  return `${prefix}-${crypto.randomBytes(6).toString("hex")}`;
}

function daysAgo(n: number) {
  return new Date(Date.now() - n * 24 * 60 * 60 * 1000);
}

function daysFromNow(n: number) {
  return new Date(Date.now() + n * 24 * 60 * 60 * 1000);
}

async function seed() {
  console.log("Starting seed...");

  await db.delete(auditLogsTable);
  await db.delete(notificationsTable);
  await db.delete(campaignsTable);
  await db.delete(workflowInstancesTable);
  await db.delete(workflowTemplatesTable);
  await db.delete(policiesTable);
  await db.delete(usersTable);
  await db.delete(tenantsTable);

  await db.insert(tenantsTable).values({
    id: TENANT_ID,
    name: "Acme Corporation",
    primaryColor: "#8B5CF6",
  });

  const users = [
    { id: "user-co-001", email: "sarah.chen@acme.com", firstName: "Sarah", lastName: "Chen", role: "COMPLIANCE_OFFICER" as const, department: "Legal & Compliance", status: "ACTIVE" as const },
    { id: "user-admin-001", email: "admin@acme.com", firstName: "James", lastName: "Whitfield", role: "SYSTEM_ADMIN" as const, department: "IT", status: "ACTIVE" as const },
    { id: "user-author-001", email: "rachel.park@acme.com", firstName: "Rachel", lastName: "Park", role: "POLICY_AUTHOR" as const, department: "Legal & Compliance", status: "ACTIVE" as const },
    { id: "user-author-002", email: "david.okoye@acme.com", firstName: "David", lastName: "Okoye", role: "POLICY_AUTHOR" as const, department: "HR", status: "ACTIVE" as const },
    { id: "user-reviewer-001", email: "lisa.turner@acme.com", firstName: "Lisa", lastName: "Turner", role: "POLICY_REVIEWER" as const, department: "Legal & Compliance", status: "ACTIVE" as const },
    { id: "user-reviewer-002", email: "mark.johnson@acme.com", firstName: "Mark", lastName: "Johnson", role: "POLICY_REVIEWER" as const, department: "Finance", status: "ACTIVE" as const },
    { id: "user-dept-001", email: "karen.white@acme.com", firstName: "Karen", lastName: "White", role: "DEPARTMENT_ADMIN" as const, department: "Engineering", status: "ACTIVE" as const },
    { id: "user-emp-001", email: "alex.rivera@acme.com", firstName: "Alex", lastName: "Rivera", role: "EMPLOYEE" as const, department: "Sales", status: "ACTIVE" as const },
    { id: "user-emp-002", email: "nina.patel@acme.com", firstName: "Nina", lastName: "Patel", role: "EMPLOYEE" as const, department: "Marketing", status: "ACTIVE" as const },
    { id: "user-emp-003", email: "tom.zhang@acme.com", firstName: "Tom", lastName: "Zhang", role: "EMPLOYEE" as const, department: "Engineering", status: "INACTIVE" as const },
    { id: "user-emp-004", email: "helen.ford@acme.com", firstName: "Helen", lastName: "Ford", role: "EMPLOYEE" as const, department: "Operations", status: "PENDING" as const },
    { id: "user-readonly-001", email: "audit@acme.com", firstName: "External", lastName: "Auditor", role: "READ_ONLY" as const, department: null, status: "ACTIVE" as const },
  ];

  await db.insert(usersTable).values(users.map(u => ({ ...u, tenantId: TENANT_ID, lastLoginAt: u.status === "ACTIVE" ? daysAgo(Math.floor(Math.random() * 5)) : null })));
  console.log(`Inserted ${users.length} users`);

  const policies = [
    { id: "pol-001", title: "Information Security Policy", type: "SECURITY" as const, status: "PUBLISHED" as const, department: "IT", description: "Defines the requirements for protecting information assets and systems across the organization.", content: "# Information Security Policy\n\n## 1. Purpose\nThis policy establishes the framework for managing information security risks and protecting Acme Corporation's information assets.\n\n## 2. Scope\nThis policy applies to all employees, contractors, and third parties who access Acme Corporation systems.\n\n## 3. Policy Requirements\n\n### 3.1 Access Control\n- All systems must implement role-based access control\n- Multi-factor authentication is required for all privileged accounts\n- Access rights must be reviewed quarterly\n\n### 3.2 Data Classification\n- All data must be classified as Public, Internal, Confidential, or Restricted\n- Data handling procedures must align with classification level\n\n### 3.3 Incident Response\n- Security incidents must be reported within 24 hours\n- An incident response team must be maintained and trained annually", tags: ["SOC2", "ISO27001", "critical"], ownerId: "user-co-001", version: "2.1", publishedAt: daysAgo(90), effectiveDate: daysAgo(85) },
    { id: "pol-002", title: "Data Privacy and GDPR Compliance Policy", type: "PRIVACY" as const, status: "PUBLISHED" as const, department: "Legal & Compliance", description: "Governs data collection, processing, and storage in compliance with GDPR and applicable privacy regulations.", content: "# Data Privacy Policy\n\n## Purpose\nEnsure compliance with GDPR, CCPA, and other applicable privacy regulations.\n\n## Key Principles\n1. **Lawfulness**: All data processing must have a legal basis\n2. **Purpose limitation**: Data collected for specific purposes only\n3. **Data minimization**: Collect only what is necessary\n4. **Accuracy**: Keep personal data accurate and up to date\n5. **Storage limitation**: Retain data only as long as necessary\n6. **Security**: Protect against unauthorized access\n\n## Data Subject Rights\n- Right to access\n- Right to rectification\n- Right to erasure\n- Right to data portability\n- Right to object", tags: ["GDPR", "CCPA", "privacy", "critical"], ownerId: "user-co-001", version: "3.0", publishedAt: daysAgo(60), effectiveDate: daysAgo(55) },
    { id: "pol-003", title: "Code of Business Conduct and Ethics", type: "ETHICS" as const, status: "PUBLISHED" as const, department: "HR", description: "Standards for ethical business practices and conduct expected of all employees.", content: "# Code of Business Conduct\n\n## Overview\nAll employees are expected to act with integrity and in the best interests of the company.\n\n## Key Standards\n- Conflicts of interest must be disclosed\n- No acceptance of gifts exceeding $50\n- Anti-bribery and corruption zero tolerance\n- Accurate record keeping required", tags: ["ethics", "conduct", "compliance"], ownerId: "user-author-002", version: "1.5", publishedAt: daysAgo(120), effectiveDate: daysAgo(115) },
    { id: "pol-004", title: "Anti-Money Laundering Policy", type: "FINANCIAL" as const, status: "PUBLISHED" as const, department: "Finance", description: "Establishes controls to prevent money laundering and financial crime.", content: "# Anti-Money Laundering Policy\n\n## Purpose\nPrevent the company from being used for money laundering or terrorist financing.\n\n## Requirements\n- Customer Due Diligence (CDD) required for all clients\n- Enhanced due diligence for high-risk customers\n- Suspicious Activity Reports (SARs) must be filed\n- Staff training required annually", tags: ["AML", "financial-crime", "regulatory"], ownerId: "user-reviewer-002", version: "2.0", publishedAt: daysAgo(45), effectiveDate: daysAgo(40) },
    { id: "pol-005", title: "Remote Work Security Policy", type: "SECURITY" as const, status: "APPROVED" as const, department: "IT", description: "Security requirements for employees working remotely.", content: "# Remote Work Security Policy\n\nEmployees working remotely must comply with these security requirements:\n- Use company-approved VPN at all times\n- Device encryption required\n- Public Wi-Fi restrictions apply\n- Screen privacy filters required in public spaces", tags: ["remote-work", "security", "WFH"], ownerId: "user-author-001", version: "1.0", effectiveDate: daysFromNow(14) },
    { id: "pol-006", title: "Employee Background Check Policy", type: "HR" as const, status: "PENDING_REVIEW" as const, department: "HR", description: "Pre-employment screening requirements for all new hires.", content: "# Background Check Policy\n\nAll prospective employees must complete a background check including:\n- Criminal history review\n- Employment verification\n- Education verification\n- Credit check (for financial roles)", tags: ["HR", "hiring", "compliance"], ownerId: "user-author-002", version: "1.0" },
    { id: "pol-007", title: "IT Asset Management Policy", type: "IT" as const, status: "IN_REVIEW" as const, department: "IT", description: "Controls for managing and tracking hardware and software assets.", content: "# IT Asset Management Policy\n\nAll IT assets must be registered in the asset management system within 24 hours of acquisition.", tags: ["IT", "assets", "inventory"], ownerId: "user-author-001", version: "1.0" },
    { id: "pol-008", title: "Workplace Safety and Health Policy", type: "SAFETY" as const, status: "DRAFT" as const, department: "Operations", description: "Ensures a safe working environment for all employees.", content: "# Workplace Safety Policy\n\nDraft content for review.", tags: ["safety", "health", "OSHA"], ownerId: "user-author-001", version: "1.0" },
    { id: "pol-009", title: "Vendor Management Policy", type: "COMPLIANCE" as const, status: "PUBLISHED" as const, department: "Legal & Compliance", description: "Due diligence and oversight requirements for third-party vendors.", content: "# Vendor Management Policy\n\nAll vendors must undergo due diligence before engagement including security assessment and contract review.", tags: ["vendor", "third-party", "procurement"], ownerId: "user-co-001", version: "1.2", publishedAt: daysAgo(30), effectiveDate: daysAgo(28) },
    { id: "pol-010", title: "Acceptable Use Policy", type: "IT" as const, status: "PUBLISHED" as const, department: "IT", description: "Acceptable use of company technology resources.", content: "# Acceptable Use Policy\n\nAll company systems and networks must be used in accordance with business purposes and applicable laws.", tags: ["AUP", "IT", "internet"], ownerId: "user-author-001", version: "2.0", publishedAt: daysAgo(180), effectiveDate: daysAgo(175) },
    { id: "pol-011", title: "Conflict of Interest Policy", type: "ETHICS" as const, status: "DRAFT" as const, department: "Legal & Compliance", description: "Identifies and manages potential conflicts of interest.", content: "", tags: ["ethics", "conflict", "disclosure"], ownerId: "user-author-001", version: "1.0" },
    { id: "pol-012", title: "Business Continuity Plan", type: "OPERATIONS" as const, status: "ARCHIVED" as const, department: "Operations", description: "Legacy business continuity procedures (superseded by v2.0).", content: "# Business Continuity Plan (Legacy)\n\nThis policy has been superseded by the 2024 BCP.", tags: ["BCP", "continuity", "legacy"], ownerId: "user-co-001", version: "1.0" },
  ];

  await db.insert(policiesTable).values(policies.map(p => ({ ...p, tenantId: TENANT_ID, publishedAt: (p as any).publishedAt || null, effectiveDate: (p as any).effectiveDate || null, tags: p.tags || [] })));
  console.log(`Inserted ${policies.length} policies`);

  const workflowTemplate = {
    id: "wft-001",
    tenantId: TENANT_ID,
    name: "Standard Policy Approval",
    description: "Two-step review and approval workflow for standard policies",
    steps: [
      { order: 1, name: "Legal Review", type: "sequential", requiredApprovals: 1, timeoutDays: 7, assignees: ["user-reviewer-001"] },
      { order: 2, name: "Executive Approval", type: "sequential", requiredApprovals: 1, timeoutDays: 3, assignees: ["user-co-001"] },
    ],
    isDefault: true,
  };

  const workflowTemplate2 = {
    id: "wft-002",
    tenantId: TENANT_ID,
    name: "Expedited Review",
    description: "Single-step review for minor policy changes",
    steps: [
      { order: 1, name: "Compliance Review", type: "sequential", requiredApprovals: 1, timeoutDays: 2, assignees: ["user-co-001"] },
    ],
    isDefault: false,
  };

  await db.insert(workflowTemplatesTable).values([workflowTemplate, workflowTemplate2]);

  const instances = [
    { id: "wfi-001", tenantId: TENANT_ID, policyId: "pol-006", templateId: "wft-001", status: "IN_PROGRESS" as const, currentStep: 1, totalSteps: 2, currentStepName: "Legal Review", assignedToId: "user-reviewer-001", submittedAt: daysAgo(3), dueDate: daysFromNow(4) },
    { id: "wfi-002", tenantId: TENANT_ID, policyId: "pol-007", templateId: "wft-001", status: "IN_PROGRESS" as const, currentStep: 2, totalSteps: 2, currentStepName: "Executive Approval", assignedToId: "user-co-001", submittedAt: daysAgo(7), dueDate: daysFromNow(1) },
    { id: "wfi-003", tenantId: TENANT_ID, policyId: "pol-005", templateId: "wft-002", status: "APPROVED" as const, currentStep: 1, totalSteps: 1, currentStepName: "Compliance Review", assignedToId: "user-co-001", submittedAt: daysAgo(14), dueDate: daysAgo(12), completedAt: daysAgo(11) },
  ];

  await db.insert(workflowInstancesTable).values(instances);
  console.log(`Inserted ${instances.length} workflow instances`);

  const campaigns = [
    { id: "camp-001", tenantId: TENANT_ID, name: "Annual Security Awareness Attestation 2024", policyId: "pol-001", attestationType: "CHECKBOX" as const, status: "ACTIVE" as const, startDate: daysAgo(30), dueDate: daysFromNow(15), targetCount: 287, completedCount: 214, completionRate: 74.56, reminderSchedule: [7, 3, 1], waves: 1, createdById: "user-co-001" },
    { id: "camp-002", tenantId: TENANT_ID, name: "GDPR Training Completion 2024", policyId: "pol-002", attestationType: "QUIZ" as const, status: "ACTIVE" as const, startDate: daysAgo(15), dueDate: daysFromNow(30), targetCount: 287, completedCount: 142, completionRate: 49.48, reminderSchedule: [14, 7, 3], waves: 2, createdById: "user-co-001" },
    { id: "camp-003", tenantId: TENANT_ID, name: "Code of Conduct Acknowledgment Q4", policyId: "pol-003", attestationType: "SIGNATURE" as const, status: "COMPLETED" as const, startDate: daysAgo(90), dueDate: daysAgo(60), targetCount: 265, completedCount: 258, completionRate: 97.36, reminderSchedule: [7, 3, 1], waves: 1, createdById: "user-co-001" },
    { id: "camp-004", tenantId: TENANT_ID, name: "Vendor Policy Annual Review", policyId: "pol-009", attestationType: "CHECKBOX" as const, status: "DRAFT" as const, startDate: daysFromNow(7), dueDate: daysFromNow(37), targetCount: 0, completedCount: 0, completionRate: 0, reminderSchedule: [7, 3, 1], waves: 1, createdById: "user-co-001" },
    { id: "camp-005", tenantId: TENANT_ID, name: "AML Training Q1 2024", policyId: "pol-004", attestationType: "QUIZ" as const, status: "COMPLETED" as const, startDate: daysAgo(180), dueDate: daysAgo(150), targetCount: 45, completedCount: 44, completionRate: 97.78, reminderSchedule: [7, 3, 1], waves: 1, createdById: "user-co-001" },
  ];

  await db.insert(campaignsTable).values(campaigns);
  console.log(`Inserted ${campaigns.length} campaigns`);

  const notifications = [
    { id: uid("notif"), tenantId: TENANT_ID, userId: "user-co-001", type: "WORKFLOW_ASSIGNMENT" as const, title: "Policy Review Required", message: "Remote Work Security Policy is awaiting your approval. Due in 1 day.", isRead: false, entityType: "workflow_instance", entityId: "wfi-002" },
    { id: uid("notif"), tenantId: TENANT_ID, userId: "user-co-001", type: "ATTESTATION_REMINDER" as const, title: "Campaign Deadline Approaching", message: "Annual Security Awareness Attestation 2024 is due in 15 days with 73 outstanding attestations.", isRead: false, entityType: "campaign", entityId: "camp-001" },
    { id: uid("notif"), tenantId: TENANT_ID, userId: "user-co-001", type: "WORKFLOW_APPROVED" as const, title: "Policy Approved", message: "Remote Work Security Policy has been approved and is ready for publication.", isRead: false, entityType: "policy", entityId: "pol-005" },
    { id: uid("notif"), tenantId: TENANT_ID, userId: "user-co-001", type: "POLICY_PUBLISHED" as const, title: "Policy Published Successfully", message: "Vendor Management Policy has been published and is now in effect.", isRead: true, entityType: "policy", entityId: "pol-009" },
    { id: uid("notif"), tenantId: TENANT_ID, userId: "user-co-001", type: "CAMPAIGN_LAUNCHED" as const, title: "Campaign Launched", message: "GDPR Training Completion 2024 campaign has been launched to 287 participants.", isRead: true, entityType: "campaign", entityId: "camp-002" },
    { id: uid("notif"), tenantId: TENANT_ID, userId: "user-co-001", type: "COMMENT_MENTION" as const, title: "You were mentioned in a comment", message: "Lisa Turner mentioned you in a comment on Employee Background Check Policy.", isRead: false, entityType: "policy", entityId: "pol-006" },
    { id: uid("notif"), tenantId: TENANT_ID, userId: "user-co-001", type: "ATTESTATION_REMINDER" as const, title: "Campaign Progress Update", message: "GDPR Training Completion 2024 is 49% complete. 145 attestations remaining.", isRead: true, entityType: "campaign", entityId: "camp-002" },
  ];

  await db.insert(notificationsTable).values(notifications);
  console.log(`Inserted ${notifications.length} notifications`);

  const auditItems = [
    { id: uid("audit"), tenantId: TENANT_ID, userId: "user-co-001", action: "POLICY_PUBLISHED", entityType: "policy", entityId: "pol-009", ipAddress: "192.168.1.100" },
    { id: uid("audit"), tenantId: TENANT_ID, userId: "user-co-001", action: "CAMPAIGN_LAUNCHED", entityType: "campaign", entityId: "camp-002", ipAddress: "192.168.1.100" },
    { id: uid("audit"), tenantId: TENANT_ID, userId: "user-reviewer-001", action: "WORKFLOW_APPROVED", entityType: "workflow_instance", entityId: "wfi-002", ipAddress: "192.168.1.101" },
    { id: uid("audit"), tenantId: TENANT_ID, userId: "user-author-002", action: "POLICY_UPDATED", entityType: "policy", entityId: "pol-006", ipAddress: "192.168.1.102" },
    { id: uid("audit"), tenantId: TENANT_ID, userId: "user-co-001", action: "USER_CREATED", entityType: "user", entityId: "user-emp-004", ipAddress: "192.168.1.100" },
    { id: uid("audit"), tenantId: TENANT_ID, userId: "user-admin-001", action: "WORKFLOW_TEMPLATE_CREATED", entityType: "workflow_template", entityId: "wft-002", ipAddress: "192.168.1.103" },
  ];

  await db.insert(auditLogsTable).values(auditItems);
  console.log(`Inserted ${auditItems.length} audit log entries`);

  console.log("Seed completed successfully!");
}

seed().catch(err => {
  console.error("Seed failed:", err);
  process.exit(1);
});
