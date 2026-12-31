import type { EntityConfig, FieldDef } from "@/components/features/admin/AdminEntityWorkspace";
import { enc, rowId, type Row } from "@/lib/api/admin";

/**
 * Entity configs for the generic admin workspace. Every field below mirrors
 * the request-body contract in `admin api.pdf` for that endpoint — no extra
 * fields are sent. Reference dropdowns load from `/admin/references/{kind}`.
 */

const idOf = (row: Row): string => enc(rowId(row) || String(row.id ?? ""));

export const STATUS_OPTIONS = [
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];

export const statusFilter: FieldDef = {
  key: "status",
  label: "Status",
  type: "select",
  options: [
    { value: "", label: "All statuses" },
    ...STATUS_OPTIONS,
  ],
};

const reasonField: FieldDef = { key: "reason", label: "Reason", required: true, placeholder: "Reason" };

/* -------------------------------------------------------------------------- */
/* Access control                                                              */
/* -------------------------------------------------------------------------- */

export const accessGroupsConfig: EntityConfig = {
  title: "Access Groups",
  description: "Door access groups (PDF #9–14).",
  endpoint: "/access-control/groups",
  fields: [
    { key: "code", label: "Code", required: true, placeholder: "DEMO01" },
    { key: "name", label: "Name", required: true, placeholder: "Example Access Control" },
    { key: "description", label: "Description", type: "textarea" },
    { key: "status", label: "Status", type: "select", options: STATUS_OPTIONS, defaultValue: "active" },
    { key: "door_public_ids", label: "Door Public IDs", type: "json", help: 'JSON array, e.g. ["01J…"]' },
  ],
  filters: [statusFilter],
};

export const accessPoliciesConfig: EntityConfig = {
  title: "Access Policies",
  description: "Allow/deny access policies (PDF #15–20).",
  endpoint: "/access-control/policies",
  fields: [
    { key: "code", label: "Code", required: true },
    { key: "name", label: "Name", required: true },
    {
      key: "effect",
      label: "Effect",
      type: "select",
      required: true,
      options: [
        { value: "allow", label: "Allow" },
        { value: "deny", label: "Deny" },
      ],
    },
    { key: "description", label: "Description", type: "textarea" },
    { key: "priority", label: "Priority", type: "number" },
    { key: "access_schedule_public_id", label: "Schedule Public ID", placeholder: "01J…" },
    { key: "group_public_ids", label: "Group Public IDs", type: "json", help: 'JSON array, e.g. ["01J…"]' },
    { key: "status", label: "Status", type: "select", options: STATUS_OPTIONS, defaultValue: "active" },
  ],
};

export const accessSchedulesConfig: EntityConfig = {
  title: "Access Schedules",
  description: "Time-window schedules for access policies (PDF #21–26).",
  endpoint: "/access-control/schedules",
  fields: [
    { key: "code", label: "Code", required: true },
    { key: "name", label: "Name", required: true },
    { key: "timezone", label: "Timezone", required: true, defaultValue: "Asia/Kolkata" },
    { key: "days_of_week", label: "Days of Week (0–6)", type: "json", required: true, defaultValue: "[1]", help: "JSON array, e.g. [1,2,3,4,5]" },
    { key: "start_time", label: "Start Time", type: "time", required: true },
    { key: "end_time", label: "End Time", type: "time", required: true },
    { key: "valid_from", label: "Valid From", type: "date" },
    { key: "valid_until", label: "Valid Until", type: "date" },
    { key: "status", label: "Status", type: "select", options: STATUS_OPTIONS, defaultValue: "active" },
  ],
};

export const employeeAccessAssignmentsConfig: EntityConfig = {
  title: "Employee Access Assignments",
  description: "Assign access groups/policies to employees (PDF #5–8).",
  endpoint: "/access-control/employee-assignments",
  fields: [
    { key: "employee_public_id", label: "Employee", type: "text", required: true, reference: "employees", placeholder: "Select employee" },
    { key: "access_group_public_id", label: "Access Group", reference: "access-groups", placeholder: "Select group" },
    { key: "access_policy_public_id", label: "Access Policy", placeholder: "Policy public ID" },
    { key: "starts_at", label: "Starts At", type: "datetime-local" },
    { key: "ends_at", label: "Ends At", type: "datetime-local" },
    { key: "reason", label: "Reason", type: "textarea" },
  ],
  filters: [
    {
      key: "status",
      label: "Status",
      type: "select",
      options: [
        { value: "", label: "All statuses" },
        { value: "active", label: "Active" },
        { value: "revoked", label: "Revoked" },
        { value: "expired", label: "Expired" },
      ],
    },
  ],
  editable: false,
  deletable: false,
  rowActions: [
    {
      label: "Revoke",
      tone: "danger",
      confirm: "Revoke this access assignment?",
      path: (row) => `/access-control/employee-assignments/${idOf(row)}/revoke`,
    },
  ],
};

/* -------------------------------------------------------------------------- */
/* API clients (#90–97)                                                        */
/* -------------------------------------------------------------------------- */

export const apiClientsConfig: EntityConfig = {
  title: "API Clients",
  description: "OAuth clients for mobile/web integrations (PDF #90–97). The client secret is shown once on create/rotate.",
  endpoint: "/api-clients",
  fields: [
    { key: "name", label: "Name", required: true },
    {
      key: "client_type",
      label: "Client Type",
      type: "select",
      required: true,
      omitOnUpdate: true,
      options: [
        { value: "mobile", label: "Mobile" },
        { value: "web", label: "Web" },
        { value: "confidential", label: "Confidential" },
        { value: "public", label: "Public" },
      ],
    },
    {
      key: "grant_type",
      label: "Grant Type",
      type: "select",
      required: true,
      omitOnUpdate: true,
      options: [
        { value: "pkce", label: "PKCE" },
        { value: "client_credentials", label: "Client Credentials" },
        { value: "authorization_code", label: "Authorization Code" },
        { value: "refresh_token", label: "Refresh Token" },
      ],
    },
    { key: "tenant_id", label: "Tenant ID", type: "number", omitOnUpdate: true },
    { key: "company_id", label: "Company ID", type: "number" },
    { key: "is_confidential", label: "Confidential Client", type: "boolean", omitOnUpdate: true },
    { key: "redirect_uris", label: "Redirect URIs", type: "json", help: 'JSON array, e.g. ["https://app.example/callback"]' },
    { key: "allowed_scopes", label: "Allowed Scopes", type: "json", help: 'JSON array, e.g. ["read"]' },
    { key: "ip_allowlist", label: "IP Allowlist", type: "json", help: 'JSON array, e.g. ["203.0.113.1"]' },
    { key: "access_token_ttl_seconds", label: "Access Token TTL (seconds)", type: "number" },
    { key: "refresh_token_ttl_seconds", label: "Refresh Token TTL (seconds)", type: "number" },
    { key: "rotate_refresh_tokens", label: "Rotate Refresh Tokens", type: "boolean" },
    { key: "expires_at", label: "Expires At", type: "datetime-local" },
    { key: "metadata", label: "Metadata", type: "json" },
  ],
  columns: [
    { key: "name", label: "Name" },
    { key: "client_type", label: "Type" },
    { key: "grant_type", label: "Grant" },
    { key: "status", label: "Status" },
    { key: "last_used_at", label: "Last Used" },
  ],
  rowActions: [
    { label: "Rotate Secret", confirm: "Rotate the client secret? The old secret stops working.", path: (row) => `/api-clients/${idOf(row)}/rotate-secret` },
    {
      label: "Revoke",
      tone: "danger",
      fields: [reasonField],
      path: (row) => `/api-clients/${idOf(row)}/revoke`,
    },
  ],
};

/* -------------------------------------------------------------------------- */
/* Contractors (#27–45)                                                        */
/* -------------------------------------------------------------------------- */

export const contractorsConfig: EntityConfig = {
  title: "Contractors",
  description: "Contractor companies (PDF #36–40). Super admins must scope by tenant_id.",
  endpoint: "/admin/contractors",
  fields: [
    { key: "contractor_code", label: "Contractor Code", required: true },
    { key: "legal_name", label: "Legal Name", required: true },
    { key: "company_public_id", label: "Company", reference: "companies" },
    { key: "tax_id", label: "Tax ID" },
    { key: "contact", label: "Contact", type: "json", help: "JSON object, e.g. {\"person\":\"…\",\"phone\":\"…\"}" },
    { key: "contract_start", label: "Contract Start", type: "date", required: true },
    { key: "contract_end", label: "Contract End", type: "date" },
    {
      key: "compliance_status",
      label: "Compliance Status",
      type: "select",
      options: [
        { value: "pending", label: "Pending" },
        { value: "compliant", label: "Compliant" },
        { value: "non_compliant", label: "Non-compliant" },
      ],
    },
    { key: "status", label: "Status", type: "select", options: STATUS_OPTIONS, defaultValue: "active" },
  ],
  columns: [
    { key: "contractor_code", label: "Code" },
    { key: "legal_name", label: "Legal Name" },
    { key: "contract_start", label: "Start" },
    { key: "contract_end", label: "End" },
    { key: "compliance_status", label: "Compliance" },
    { key: "status", label: "Status" },
  ],
  deleteFields: [reasonField],
  linkAction: { label: "Workers & Assignments", href: (row) => `/contractors/${idOf(row)}` },
  rowActions: [
    {
      label: "History",
      method: "GET",
      showResponse: true,
      path: (row) => `/admin/contractors/${idOf(row)}/history`,
    },
  ],
};

export const contractorAssignmentFields: FieldDef[] = [
  { key: "location_public_id", label: "Location", required: true, reference: "locations" },
  { key: "company_public_id", label: "Company", reference: "companies" },
  { key: "department_public_id", label: "Department", reference: "departments" },
  { key: "supervisor_employee_public_id", label: "Supervisor", reference: "employees" },
  { key: "work_order_ref", label: "Work Order Ref", required: true },
  { key: "valid_from", label: "Valid From", type: "datetime-local", required: true },
  { key: "valid_to", label: "Valid To", type: "datetime-local", required: true },
  { key: "shift_restrictions", label: "Shift Restrictions", type: "json" },
  { key: "status", label: "Status", type: "select", options: STATUS_OPTIONS, defaultValue: "active" },
];

export const contractorWorkersConfig: EntityConfig = {
  title: "Workers",
  description: "Contractor workers (PDF #44–45, #31–35).",
  endpoint: "/admin/contractors/{parent}/workers",
  itemEndpoint: "/admin/contractor-workers",
  fields: [
    { key: "full_name", label: "Full Name", required: true },
    { key: "worker_code", label: "Worker Code", required: true },
    { key: "mobile", label: "Mobile" },
    { key: "email", label: "Email", type: "email" },
    { key: "trade_code", label: "Trade Code" },
    { key: "valid_from", label: "Valid From", type: "datetime-local", required: true },
    { key: "valid_to", label: "Valid To", type: "datetime-local" },
    {
      key: "employment_status",
      label: "Employment Status",
      type: "select",
      options: [
        { value: "active", label: "Active" },
        { value: "inactive", label: "Inactive" },
      ],
    },
    { key: "background_status", label: "Background Status" },
    { key: "safety_status", label: "Safety Status" },
  ],
  deleteFields: [reasonField],
  rowActions: [
    {
      label: "History",
      method: "GET",
      showResponse: true,
      path: (row) => `/admin/contractor-workers/${idOf(row)}/history`,
    },
    {
      label: "Assign",
      fields: contractorAssignmentFields,
      path: (row) => `/admin/contractor-workers/${idOf(row)}/assignments`,
    },
  ],
};

export const contractorAssignmentsConfig: EntityConfig = {
  title: "Assignments",
  description: "Work assignments for this contractor (PDF #41–42, #27–30).",
  endpoint: "/admin/contractors/{parent}/assignments",
  itemEndpoint: "/admin/contractor-assignments",
  fields: contractorAssignmentFields,
  deleteFields: [reasonField],
  rowActions: [
    {
      label: "History",
      method: "GET",
      showResponse: true,
      path: (row) => `/admin/contractor-assignments/${idOf(row)}/history`,
    },
  ],
};

/* -------------------------------------------------------------------------- */
/* Cost centres, employment types, holidays, leave, shifts                     */
/* -------------------------------------------------------------------------- */

export const costCentresConfig: EntityConfig = {
  title: "Cost Centres",
  description: "Cost centres (PDF #136–141).",
  endpoint: "/cost-centres",
  fields: [
    { key: "tenant_id", label: "Tenant ID", type: "number", required: true, omitOnUpdate: true },
    { key: "code", label: "Code", required: true },
    { key: "name", label: "Name", required: true },
    { key: "company_id", label: "Company", type: "number", reference: "companies", referenceValue: "id" },
    { key: "legal_entity_id", label: "Legal Entity", type: "number", reference: "legal-entities", referenceValue: "id" },
    { key: "business_unit_id", label: "Business Unit", type: "number", reference: "business-units", referenceValue: "id" },
    { key: "plant_id", label: "Plant", type: "number", reference: "plants", referenceValue: "id" },
    { key: "branch_id", label: "Branch", type: "number", reference: "branches", referenceValue: "id" },
    { key: "location_id", label: "Location", type: "number", reference: "locations", referenceValue: "id" },
    { key: "department_id", label: "Department", type: "number", reference: "departments", referenceValue: "id" },
    { key: "external_payroll_code", label: "External Payroll Code" },
    { key: "status", label: "Status", type: "select", options: STATUS_OPTIONS, defaultValue: "active" },
    { key: "effective_from", label: "Effective From", type: "date" },
    { key: "effective_to", label: "Effective To", type: "date" },
    { key: "settings", label: "Settings", type: "json" },
  ],
  filters: [statusFilter],
};

export const plantsConfig: EntityConfig = {
  title: "Plants",
  description: "Plants (PDF #349–354).",
  endpoint: "/plants",
  fields: [
    { key: "tenant_id", label: "Tenant ID", type: "number", required: true, omitOnUpdate: true },
    { key: "code", label: "Code", required: true },
    { key: "name", label: "Name", required: true },
    { key: "timezone", label: "Timezone", defaultValue: "Asia/Kolkata" },
    { key: "company_id", label: "Company", type: "number", reference: "companies", referenceValue: "id" },
    { key: "legal_entity_id", label: "Legal Entity", type: "number", reference: "legal-entities", referenceValue: "id" },
    { key: "business_unit_id", label: "Business Unit", type: "number", reference: "business-units", referenceValue: "id" },
    { key: "status", label: "Status", type: "select", options: STATUS_OPTIONS, defaultValue: "active" },
    { key: "effective_from", label: "Effective From", type: "date" },
    { key: "effective_to", label: "Effective To", type: "date" },
    { key: "settings", label: "Settings", type: "json" },
  ],
  filters: [statusFilter],
};

export const employmentTypesConfig: EntityConfig = {
  title: "Employment Types",
  description: "Employment types (PDF #239–244).",
  endpoint: "/employment-types",
  fields: [
    { key: "code", label: "Code", required: true },
    { key: "name", label: "Name", required: true },
    { key: "employment_class", label: "Employment Class", required: true },
    { key: "tenant_id", label: "Tenant ID", type: "number", omitOnUpdate: true },
    { key: "company_id", label: "Company", type: "number", reference: "companies", referenceValue: "id" },
    { key: "description", label: "Description", type: "textarea" },
    { key: "payroll_eligible", label: "Payroll Eligible", type: "boolean" },
    { key: "attendance_required", label: "Attendance Required", type: "boolean" },
    { key: "benefits_eligible", label: "Benefits Eligible", type: "boolean" },
    { key: "overtime_eligible", label: "Overtime Eligible", type: "boolean" },
    { key: "default_probation_days", label: "Default Probation (days)", type: "number" },
    { key: "notice_period_days", label: "Notice Period (days)", type: "number" },
    { key: "max_term_days", label: "Max Term (days)", type: "number" },
    { key: "sort_order", label: "Sort Order", type: "number" },
    { key: "status", label: "Status", type: "select", options: STATUS_OPTIONS, defaultValue: "active" },
    { key: "effective_from", label: "Effective From", type: "date" },
    { key: "effective_to", label: "Effective To", type: "date" },
    { key: "settings", label: "Settings", type: "json" },
  ],
  filters: [statusFilter],
};

export const holidaysConfig: EntityConfig = {
  title: "Holidays",
  description: "Company holidays (PDF #263–264).",
  endpoint: "/holidays",
  fields: [
    { key: "holiday_date", label: "Date", type: "date", required: true },
    { key: "name", label: "Name", required: true },
    { key: "description", label: "Description", type: "textarea" },
    { key: "tenant_id", label: "Tenant ID", type: "number" },
  ],
  editable: false,
  deletable: false,
};

export const leaveTypesConfig: EntityConfig = {
  title: "Leave Types",
  description: "Leave types (PDF #270–271, list/create only).",
  endpoint: "/leave/types",
  fields: [
    { key: "code", label: "Code", required: true },
    { key: "name", label: "Name", required: true },
    { key: "annual_quota", label: "Annual Quota (days)", type: "number", required: true },
    { key: "description", label: "Description", type: "textarea" },
    { key: "is_paid", label: "Paid Leave", type: "boolean" },
    { key: "requires_approval", label: "Requires Approval", type: "boolean" },
    { key: "tenant_id", label: "Tenant ID", type: "number" },
  ],
  editable: false,
  deletable: false,
};

export const leaveRequestsConfig: EntityConfig = {
  title: "Leave Requests",
  description: "Leave requests (PDF #265–269). Check eligibility with “Preview balance” on the Leave page.",
  endpoint: "/leave/requests",
  fields: [
    { key: "employee_public_id", label: "Employee", required: true, reference: "employees" },
    { key: "leave_type_public_id", label: "Leave Type", required: true, reference: "leave-types" },
    { key: "start_date", label: "Start Date", type: "date", required: true },
    { key: "end_date", label: "End Date", type: "date", required: true },
    { key: "days", label: "Days", type: "number", required: true },
    { key: "reason", label: "Reason", type: "textarea", required: true },
    { key: "tenant_id", label: "Tenant ID", type: "number" },
  ],
  editable: false,
  deletable: false,
  rowActions: [
    {
      label: "Approve",
      confirm: "Approve this leave request?",
      fields: [
        { key: "record_version", label: "Record Version", type: "number", required: true },
        { key: "decision_note", label: "Decision Note", type: "textarea" },
      ],
      buildBody: (_row, values) => ({
        record_version: Number(values.record_version ?? 1),
        ...(values.decision_note ? { decision_note: values.decision_note } : {}),
      }),
      path: (row) => `/leave/requests/${idOf(row)}/approve`,
      showIf: (row) => row.status === "pending",
    },
    {
      label: "Reject",
      tone: "danger",
      fields: [
        { key: "record_version", label: "Record Version", type: "number", required: true },
        { key: "decision_note", label: "Decision Note", type: "textarea" },
      ],
      buildBody: (_row, values) => ({
        record_version: Number(values.record_version ?? 1),
        ...(values.decision_note ? { decision_note: values.decision_note } : {}),
      }),
      path: (row) => `/leave/requests/${idOf(row)}/reject`,
      showIf: (row) => row.status === "pending",
    },
  ],
};

export const shiftsConfig: EntityConfig = {
  title: "Shifts",
  description: "Shift definitions (PDF #374–375, #378–380).",
  endpoint: "/shifts",
  fields: [
    { key: "code", label: "Code", required: true },
    { key: "name", label: "Name", required: true },
    { key: "start_time", label: "Start Time", type: "time", required: true },
    { key: "end_time", label: "End Time", type: "time", required: true },
    { key: "tenant_id", label: "Tenant ID", type: "number", omitOnUpdate: true },
    { key: "break_minutes", label: "Break (minutes)", type: "number" },
    { key: "grace_minutes", label: "Grace (minutes)", type: "number" },
    { key: "crosses_midnight", label: "Crosses Midnight", type: "boolean" },
    { key: "weekly_off_days", label: "Weekly Off Days", type: "json", help: "JSON array, e.g. [0,6] (0=Sunday)" },
    { key: "status", label: "Status", type: "select", options: STATUS_OPTIONS, defaultValue: "active" },
  ],
};

export const shiftAssignmentsConfig: EntityConfig = {
  title: "Shift Assignments",
  description: "Fixed/rotating shift assignments (PDF #376–377).",
  endpoint: "/shifts/assignments",
  fields: [
    { key: "employee_public_id", label: "Employee", required: true, reference: "employees" },
    { key: "shift_public_id", label: "Shift", required: true, reference: "shifts" },
    { key: "effective_from", label: "Effective From", type: "date", required: true },
    { key: "alternate_shift", label: "Alternate Shift (rotating)", reference: "shifts", placeholder: "Select alternate shift" },
    { key: "rotation_days", label: "Rotation (days)", type: "number" },
    { key: "effective_to", label: "Effective To", type: "date" },
    { key: "weekly_off_days", label: "Weekly Off Days", type: "json", help: "JSON array, e.g. [0,6]" },
    { key: "tenant_id", label: "Tenant ID", type: "number" },
  ],
  editable: false,
  deletable: false,
};

/* -------------------------------------------------------------------------- */
/* Users, roles, permissions (#343–348, #365–373, #381–388)                    */
/* -------------------------------------------------------------------------- */

export const usersConfig: EntityConfig = {
  title: "Users",
  description: "Tenant users (PDF #382–388).",
  endpoint: "/users",
  fields: [
    { key: "username", label: "Username", required: true },
    { key: "name", label: "Name", required: true },
    { key: "email", label: "Email", type: "email", required: true },
    { key: "password", label: "Password", type: "password", omitOnUpdate: true },
    { key: "password_confirmation", label: "Confirm Password", type: "password", omitOnUpdate: true },
    { key: "tenant_id", label: "Tenant ID", type: "number" },
    { key: "status", label: "Status", type: "select", options: STATUS_OPTIONS, defaultValue: "active" },
    { key: "role_ids", label: "Role IDs", type: "json", help: "JSON array of role ids, e.g. [1]" },
  ],
  columns: [
    { key: "username", label: "Username" },
    { key: "name", label: "Name" },
    { key: "email", label: "Email" },
    { key: "status", label: "Status" },
    { key: "role_ids", label: "Roles" },
  ],
  filters: [statusFilter],
  rowActions: [
    {
      label: "Require MFA",
      confirm: "Require MFA for this user?",
      method: "PATCH",
      path: (row) => `/users/${idOf(row)}/mfa-assignment`,
      buildBody: () => ({ mfa_required: true }),
    },
    {
      label: "No MFA",
      method: "PATCH",
      path: (row) => `/users/${idOf(row)}/mfa-assignment`,
      buildBody: () => ({ mfa_required: false }),
    },
  ],
};

export const rolesConfig: EntityConfig = {
  title: "Roles",
  description: "Roles (PDF #366–371).",
  endpoint: "/roles",
  fields: [
    { key: "code", label: "Code", required: true, omitOnUpdate: true },
    { key: "name", label: "Name", required: true },
    { key: "description", label: "Description", type: "textarea" },
    {
      key: "scope_level",
      label: "Scope Level",
      type: "select",
      options: [
        { value: "tenant", label: "Tenant" },
        { value: "company", label: "Company" },
        { value: "global", label: "Global" },
      ],
    },
    { key: "is_system", label: "System Role", type: "boolean" },
    { key: "is_assignable", label: "Assignable", type: "boolean" },
    { key: "priority", label: "Priority", type: "number" },
    { key: "tenant_id", label: "Tenant ID", type: "number", omitOnUpdate: true },
    { key: "status", label: "Status", type: "select", options: STATUS_OPTIONS, defaultValue: "active" },
  ],
  filters: [statusFilter],
};

export const permissionsConfig: EntityConfig = {
  title: "Permissions",
  description: "Permissions (PDF #343–348).",
  endpoint: "/permissions",
  fields: [
    { key: "code", label: "Code", required: true },
    { key: "name", label: "Name", required: true },
    { key: "module", label: "Module", required: true },
    { key: "action", label: "Action", required: true },
    { key: "description", label: "Description", type: "textarea" },
    { key: "tenant_id", label: "Tenant ID", type: "number" },
    { key: "status", label: "Status", type: "select", options: STATUS_OPTIONS, defaultValue: "active" },
  ],
  filters: [statusFilter],
};

/* -------------------------------------------------------------------------- */
/* Payroll (#296–342)                                                          */
/* -------------------------------------------------------------------------- */

export const payrollComponentsConfig: EntityConfig = {
  title: "Payroll Components",
  description: "Earning/deduction components (PDF #299–304).",
  endpoint: "/payroll/components",
  fields: [
    { key: "code", label: "Code", required: true },
    { key: "name", label: "Name", required: true },
    {
      key: "type",
      label: "Type",
      type: "select",
      required: true,
      options: [
        { value: "earning", label: "Earning" },
        { value: "deduction", label: "Deduction" },
      ],
    },
    {
      key: "calculation_type",
      label: "Calculation Type",
      type: "select",
      required: true,
      options: [
        { value: "fixed", label: "Fixed" },
        { value: "percentage", label: "Percentage" },
        { value: "formula", label: "Formula" },
      ],
    },
    { key: "default_value", label: "Default Value", type: "number", required: true },
    { key: "is_taxable", label: "Taxable", type: "boolean" },
    { key: "is_statutory", label: "Statutory", type: "boolean" },
    { key: "configuration", label: "Configuration", type: "json" },
  ],
};

export const payrollSalaryStructuresConfig: EntityConfig = {
  title: "Salary Structures",
  description: "Salary structures (PDF #336–340).",
  endpoint: "/payroll/salary-structures",
  fields: [
    { key: "code", label: "Code", required: true },
    { key: "name", label: "Name", required: true },
    { key: "description", label: "Description", type: "textarea" },
    { key: "currency", label: "Currency", defaultValue: "INR" },
    {
      key: "components",
      label: "Components",
      type: "json",
      required: true,
      defaultValue: '[{"component_id":1,"value":1}]',
      help: 'JSON array, e.g. [{"component_id":1,"value":50000}]',
    },
  ],
};

export const payrollSalaryAssignmentsConfig: EntityConfig = {
  title: "Salary Assignments",
  description: "Assign salary structures to employees (PDF #331–335).",
  endpoint: "/payroll/salary-assignments",
  fields: [
    { key: "employee_id", label: "Employee", type: "number", required: true, reference: "employees", referenceValue: "id" },
    { key: "salary_structure_id", label: "Salary Structure ID", type: "number", required: true },
    { key: "annual_ctc", label: "Annual CTC", type: "number", required: true },
    { key: "monthly_gross", label: "Monthly Gross", type: "number", required: true },
    { key: "effective_from", label: "Effective From", type: "date", required: true },
    { key: "effective_to", label: "Effective To", type: "date" },
  ],
  deletable: false,
  rowActions: [
    {
      label: "End",
      fields: [{ key: "effective_to", label: "Effective To", type: "date", required: true }],
      path: (row) => `/payroll/salary-assignments/${idOf(row)}/end`,
    },
  ],
};

export const payrollAdjustmentsConfig: EntityConfig = {
  title: "Payroll Adjustments",
  description: "One-off payroll adjustments (PDF #296–298).",
  endpoint: "/payroll/adjustments",
  fields: [
    { key: "employee_id", label: "Employee", type: "number", required: true, reference: "employees", referenceValue: "id" },
    { key: "component_id", label: "Component ID", type: "number", required: true },
    { key: "effective_date", label: "Effective Date", type: "date", required: true },
    { key: "amount", label: "Amount", type: "number", required: true },
    { key: "reason", label: "Reason", required: true },
  ],
  editable: false,
};

export const payrollLoansConfig: EntityConfig = {
  title: "Loans",
  description: "Employee loans (PDF #307–311).",
  endpoint: "/payroll/loans",
  fields: [
    { key: "employee_id", label: "Employee", type: "number", required: true, reference: "employees", referenceValue: "id" },
    { key: "loan_type", label: "Loan Type", required: true },
    { key: "principal", label: "Principal", type: "number", required: true },
    { key: "installment_amount", label: "Installment Amount", type: "number", required: true },
    { key: "installments_total", label: "Installments Total", type: "number", required: true },
    { key: "start_date", label: "Start Date", type: "date", required: true },
  ],
  editable: false,
  deletable: false,
  rowActions: [
    {
      label: "Approve",
      confirm: "Approve this loan application?",
      path: (row) => `/payroll/loans/${idOf(row)}/approve`,
      showIf: (row) => row.status === "pending",
    },
    {
      label: "Repayment",
      fields: [
        { key: "amount", label: "Amount", type: "number", required: true },
        { key: "paid_on", label: "Paid On", type: "date" },
      ],
      buildBody: (_row, values) => ({
        amount: Number(values.amount ?? 0),
        ...(values.paid_on ? { paid_on: values.paid_on } : {}),
      }),
      path: (row) => `/payroll/loans/${idOf(row)}/repayments`,
    },
    { label: "Details", method: "GET", showResponse: true, path: (row) => `/payroll/loans/${idOf(row)}` },
  ],
};

export const payrollPaymentsConfig: EntityConfig = {
  title: "Payments",
  description: "Payslip payments (PDF #312–315).",
  endpoint: "/payroll/payments",
  fields: [
    { key: "payslip_id", label: "Payslip ID", type: "number", required: true },
    { key: "payment_mode", label: "Payment Mode", required: true, placeholder: "bank_transfer" },
    { key: "amount", label: "Amount", type: "number", required: true },
    { key: "payment_reference", label: "Payment Reference" },
  ],
  editable: false,
  deletable: false,
  rowActions: [
    {
      label: "Mark Paid",
      fields: [
        { key: "payment_reference", label: "Payment Reference", required: true },
        { key: "paid_on", label: "Paid On", type: "date", required: true },
      ],
      path: (row) => `/payroll/payments/${idOf(row)}/mark-paid`,
    },
    {
      label: "Mark Failed",
      tone: "danger",
      fields: [{ key: "remarks", label: "Remarks", required: true }],
      path: (row) => `/payroll/payments/${idOf(row)}/fail`,
    },
  ],
};

export const payrollPayslipsConfig: EntityConfig = {
  title: "Payslips",
  description: "Generated payslips (PDF #316–317).",
  endpoint: "/payroll/payslips",
  fields: [],
  readOnly: true,
  columns: [
    { key: "id", label: "ID" },
    { key: "employee_id", label: "Employee" },
    { key: "payroll_run_id", label: "Run" },
    { key: "gross_total", label: "Gross" },
    { key: "deduction_total", label: "Deductions" },
    { key: "net_total", label: "Net" },
  ],
  rowActions: [
    { label: "Details", method: "GET", showResponse: true, path: (row) => `/payroll/payslips/${idOf(row)}` },
  ],
};

export const payrollPeriodsConfig: EntityConfig = {
  title: "Payroll Periods",
  description: "Payroll periods (PDF #318–321).",
  endpoint: "/payroll/periods",
  fields: [
    { key: "name", label: "Name", required: true, placeholder: "December 2026" },
    { key: "start_date", label: "Start Date", type: "date", required: true },
    { key: "end_date", label: "End Date", type: "date", required: true },
    { key: "payment_date", label: "Payment Date", type: "date" },
  ],
  deletable: false,
};

export const payrollRunsConfig: EntityConfig = {
  title: "Payroll Runs",
  description: "Payroll processing runs (PDF #324–330).",
  endpoint: "/payroll/runs",
  fields: [
    { key: "payroll_period_id", label: "Period ID", type: "number", required: true },
    { key: "run_number", label: "Run Number", required: true, placeholder: "RUN-2026-12" },
  ],
  editable: false,
  deletable: false,
  rowActions: [
    { label: "Calculate", confirm: "Calculate this payroll run?", path: (row) => `/payroll/runs/${idOf(row)}/calculate` },
    {
      label: "Approve",
      confirm: "Approve this payroll run?",
      path: (row) => `/payroll/runs/${idOf(row)}/approve`,
      buildBody: () => ({ return_to_review: false }),
    },
    { label: "Finalize", confirm: "Finalize this payroll run?", path: (row) => `/payroll/runs/${idOf(row)}/finalize` },
    { label: "Cancel", tone: "danger", confirm: "Cancel this payroll run?", path: (row) => `/payroll/runs/${idOf(row)}/cancel` },
    { label: "Details", method: "GET", showResponse: true, path: (row) => `/payroll/runs/${idOf(row)}` },
  ],
};

/* -------------------------------------------------------------------------- */
/* Devices: models, credentials, events, firmware (#50–55, #154–167, #160–161)*/
/* -------------------------------------------------------------------------- */

export const deviceModelsConfig: EntityConfig = {
  title: "Device Models",
  description: "Device model catalog (PDF #162–167).",
  endpoint: "/device-models",
  fields: [
    { key: "manufacturer", label: "Manufacturer", required: true },
    { key: "model_code", label: "Model Code", required: true },
    { key: "display_name", label: "Display Name", required: true },
    { key: "soc_family", label: "SoC Family", required: true },
    { key: "android_min_api", label: "Android Min API", type: "number", required: true },
    { key: "ram_mb", label: "RAM (MB)", type: "number", required: true },
    { key: "storage_mb", label: "Storage (MB)", type: "number", required: true },
    { key: "capabilities_json", label: "Capabilities", type: "json", help: "JSON object/array" },
    { key: "secure_boot_required", label: "Secure Boot Required", type: "boolean", required: true },
    { key: "hardware_key_required", label: "Hardware Key Required", type: "boolean" },
    { key: "support_status", label: "Support Status", defaultValue: "active" },
    { key: "support_ends_on", label: "Support Ends On", type: "date" },
    { key: "tenant_id", label: "Tenant ID", type: "number" },
  ],
  columns: [
    { key: "manufacturer", label: "Manufacturer" },
    { key: "model_code", label: "Model Code" },
    { key: "display_name", label: "Display Name" },
    { key: "soc_family", label: "SoC Family" },
    { key: "android_min_api", label: "Android API" },
  ],
};

export const deviceCredentialsConfig: EntityConfig = {
  title: "Device Credentials",
  description: "Device certificates/keys (PDF #154–159). X.509 needs a thumbprint; key credentials need public_key_pem.",
  endpoint: "/device-credentials",
  fields: [
    { key: "api_client_id", label: "API Client", type: "number", required: true, reference: "api-clients", referenceValue: "id" },
    { key: "device_public_id", label: "Device", required: true, reference: "devices" },
    {
      key: "credential_type",
      label: "Credential Type",
      type: "select",
      required: true,
      options: [
        { value: "x509", label: "X.509" },
        { value: "key", label: "Key" },
      ],
    },
    { key: "algorithm", label: "Algorithm", required: true },
    { key: "certificate_thumbprint", label: "Certificate Thumbprint" },
    { key: "public_key_pem", label: "Public Key (PEM)", type: "textarea" },
    { key: "key_version", label: "Key Version", type: "number" },
    { key: "attestation_hash", label: "Attestation Hash" },
    { key: "expires_at", label: "Expires At", type: "datetime-local" },
    { key: "company_id", label: "Company ID", type: "number" },
    { key: "metadata", label: "Metadata", type: "json" },
  ],
  deletable: false,
  rowActions: [
    { label: "Revoke", tone: "danger", fields: [reasonField], path: (row) => `/device-credentials/${idOf(row)}/revoke` },
    {
      label: "Rotate",
      fields: [
        { key: "api_client_id", label: "API Client ID", type: "number", required: true },
        {
          key: "credential_type",
          label: "Credential Type",
          type: "select",
          required: true,
          options: [
            { value: "x509", label: "X.509" },
            { value: "key", label: "Key" },
          ],
        },
        { key: "algorithm", label: "Algorithm", required: true },
        { key: "reason", label: "Reason", required: true },
        { key: "certificate_thumbprint", label: "Certificate Thumbprint" },
        { key: "public_key_pem", label: "Public Key (PEM)", type: "textarea" },
      ],
      path: (row) => `/device-credentials/${idOf(row)}/rotate`,
    },
  ],
};

export const deviceEventsConfig: EntityConfig = {
  title: "Device Events",
  description: "Device telemetry events (PDF #160–161).",
  endpoint: "/device-events",
  fields: [],
  readOnly: true,
  columns: [
    { key: "device_public_id", label: "Device" },
    { key: "event_type", label: "Event" },
    { key: "severity", label: "Severity" },
    { key: "occurred_at", label: "Occurred" },
    { key: "received_at", label: "Received" },
  ],
  filters: [
    {
      key: "severity",
      label: "Severity",
      type: "select",
      options: [
        { value: "", label: "All severities" },
        { value: "info", label: "Info" },
        { value: "warning", label: "Warning" },
        { value: "error", label: "Error" },
        { value: "critical", label: "Critical" },
      ],
    },
  ],
};

export const firmwareConfig: EntityConfig = {
  title: "Firmware Packages",
  description: "Upload and release firmware packages (PDF #50–55).",
  endpoint: "/admin/firmware-packages",
  multipart: true,
  fields: [
    { key: "device_model_id", label: "Device Model", type: "number", required: true, reference: "device-models", referenceValue: "id" },
    {
      key: "package_type",
      label: "Package Type",
      type: "select",
      required: true,
      options: [
        { value: "firmware", label: "Firmware" },
        { value: "app", label: "App" },
      ],
    },
    { key: "version", label: "Version", required: true },
    { key: "build_number", label: "Build Number", type: "number", required: true },
    {
      key: "release_channel",
      label: "Release Channel",
      type: "select",
      required: true,
      options: [
        { value: "stable", label: "Stable" },
        { value: "beta", label: "Beta" },
      ],
    },
    { key: "signing_key_id", label: "Signing Key ID", required: true },
    { key: "signature", label: "Signature", required: true },
    { key: "minimum_current_version", label: "Minimum Current Version" },
    { key: "android_api_min", label: "Android API Min", type: "number" },
    { key: "release_notes", label: "Release Notes", type: "textarea" },
    { key: "file", label: "Firmware File", type: "file", required: true },
  ],
  editable: false,
  deletable: false,
  rowActions: [
    { label: "Approve", confirm: "Approve this firmware package?", path: (row) => `/admin/firmware-packages/${idOf(row)}/approve` },
    { label: "Release", confirm: "Release this firmware package?", path: (row) => `/admin/firmware-packages/${idOf(row)}/release` },
    {
      label: "Revoke",
      tone: "danger",
      fields: [reasonField],
      path: (row) => `/admin/firmware-packages/${idOf(row)}/revoke`,
    },
  ],
};

/* -------------------------------------------------------------------------- */
/* Employee assignments (#186–193)                                             */
/* -------------------------------------------------------------------------- */

export const employeeAssignmentsConfig: EntityConfig = {
  title: "Employee Assignments",
  description: "Job assignments — department, designation, location, cost centre (PDF #186–193).",
  endpoint: "/employee-assignments",
  fields: [
    { key: "employee_id", label: "Employee ID", type: "number", required: true, omitOnUpdate: true },
    { key: "employment_type_id", label: "Employment Type ID", type: "number", required: true },
    { key: "assignment_kind", label: "Assignment Kind", required: true, placeholder: "primary" },
    { key: "effective_from", label: "Effective From", type: "date", required: true },
    { key: "effective_to", label: "Effective To", type: "date" },
    { key: "company_id", label: "Company ID", type: "number" },
    { key: "legal_entity_id", label: "Legal Entity ID", type: "number" },
    { key: "business_unit_id", label: "Business Unit ID", type: "number" },
    { key: "plant_id", label: "Plant ID", type: "number" },
    { key: "branch_id", label: "Branch ID", type: "number" },
    { key: "location_id", label: "Location ID", type: "number" },
    { key: "department_id", label: "Department ID", type: "number" },
    { key: "cost_centre_id", label: "Cost Centre ID", type: "number" },
    { key: "designation_id", label: "Designation ID", type: "number" },
    { key: "grade_id", label: "Grade ID", type: "number" },
    { key: "employee_category_id", label: "Category ID", type: "number" },
    { key: "employee_group_id", label: "Group ID", type: "number" },
    { key: "is_primary", label: "Primary Assignment", type: "boolean" },
    { key: "position_title_override", label: "Position Title Override" },
    { key: "work_mode", label: "Work Mode", placeholder: "onsite" },
    { key: "fte_percent", label: "FTE %", type: "number" },
    { key: "contracted_hours_per_week", label: "Contracted Hours / Week", type: "number" },
    { key: "payroll_cost_allocation_percent", label: "Payroll Cost Allocation %", type: "number" },
    { key: "external_assignment_reference", label: "External Reference" },
    { key: "contract_start_date", label: "Contract Start", type: "date" },
    { key: "contract_end_date", label: "Contract End", type: "date" },
    { key: "change_reason_code", label: "Change Reason Code" },
    { key: "notes", label: "Notes", type: "textarea" },
    { key: "tenant_id", label: "Tenant ID", type: "number" },
  ],
  deletable: false,
  rowActions: [
    {
      label: "Cancel",
      tone: "danger",
      fields: [{ key: "reason_code", label: "Reason Code", required: true }],
      path: (row) => `/employee-assignments/${idOf(row)}/cancel`,
    },
    {
      label: "End",
      fields: [
        { key: "effective_to", label: "Effective To", type: "date", required: true },
        { key: "reason_code", label: "Reason Code", required: true },
      ],
      path: (row) => `/employee-assignments/${idOf(row)}/end`,
    },
    { label: "History", method: "GET", showResponse: true, path: (row) => `/employee-assignments/${idOf(row)}/history` },
  ],
};

/* -------------------------------------------------------------------------- */
/* Mobile field visits (#291–295)                                              */
/* -------------------------------------------------------------------------- */

export const mobileVisitsConfig: EntityConfig = {
  title: "Field Visits",
  description: "Mobile field-visit assignments (PDF #291–295).",
  endpoint: "/mobile/visits",
  fields: [
    { key: "employee_public_id", label: "Employee", required: true, reference: "employees" },
    { key: "purpose", label: "Purpose", required: true },
    { key: "valid_from", label: "Valid From", type: "datetime-local", required: true },
    { key: "valid_to", label: "Valid To", type: "datetime-local", required: true },
    { key: "location_label", label: "Location Label" },
    { key: "latitude", label: "Latitude", type: "number", help: "Required together with longitude + radius" },
    { key: "longitude", label: "Longitude", type: "number" },
    { key: "radius_meters", label: "Radius (meters)", type: "number" },
    { key: "status", label: "Status", type: "select", options: STATUS_OPTIONS, defaultValue: "active" },
  ],
  deleteFields: [],
  rowActions: [
    { label: "Tracking", method: "GET", showResponse: true, path: (row) => `/mobile/visits/${idOf(row)}/tracking` },
  ],
};

/* -------------------------------------------------------------------------- */
/* Tenants (PDF #1–2: list + detail only — no create endpoint exists)          */
/* -------------------------------------------------------------------------- */

export const tenantsConfig: EntityConfig = {
  title: "Tenants",
  description: "Tenants (PDF #1–2). Tenant creation is not exposed by the backend API.",
  endpoint: "/tenants",
  fields: [],
  readOnly: true,
  columns: [
    { key: "code", label: "Code" },
    { key: "name", label: "Name" },
    { key: "status", label: "Status" },
    { key: "isolation_mode", label: "Isolation" },
    { key: "default_timezone", label: "Timezone" },
    { key: "country_code", label: "Country" },
  ],
  filters: [
    statusFilter,
    {
      key: "isolation_mode",
      label: "Isolation Mode",
      type: "select",
      options: [
        { value: "", label: "All modes" },
        { value: "shared", label: "Shared" },
        { value: "dedicated", label: "Dedicated" },
      ],
    },
  ],
};

/* -------------------------------------------------------------------------- */
/* Locations (PDF #278–283) — backs the rewritten /locations pages             */
/* -------------------------------------------------------------------------- */

export const locationsConfig: EntityConfig = {
  title: "Locations",
  description: "Work locations (PDF #278–283).",
  endpoint: "/locations",
  fields: [
    { key: "code", label: "Code", required: true },
    { key: "name", label: "Name", required: true },
    { key: "location_kind", label: "Location Kind", required: true, placeholder: "office" },
    { key: "country_code", label: "Country Code", required: true, defaultValue: "IN" },
    { key: "timezone", label: "Timezone", required: true, defaultValue: "Asia/Kolkata" },
    { key: "tenant_id", label: "Tenant ID", type: "number", omitOnUpdate: true },
    { key: "company_id", label: "Company", type: "number", reference: "companies", referenceValue: "id" },
    { key: "business_unit_id", label: "Business Unit", type: "number", reference: "business-units", referenceValue: "id" },
    { key: "reference_id", label: "Reference ID" },
    { key: "plant_id", label: "Plant", type: "number", reference: "plants", referenceValue: "id" },
    { key: "branch_id", label: "Branch", type: "number", reference: "branches", referenceValue: "id" },
    { key: "parent_location_id", label: "Parent Location", type: "number", reference: "locations", referenceValue: "id" },
    { key: "address_line_1", label: "Address Line 1" },
    { key: "address_line_2", label: "Address Line 2" },
    { key: "city", label: "City" },
    { key: "state_code", label: "State Code" },
    { key: "postal_code", label: "Postal Code" },
    { key: "latitude", label: "Latitude", type: "number" },
    { key: "longitude", label: "Longitude", type: "number" },
    { key: "default_geofence_radius_m", label: "Geofence Radius (m)", type: "number" },
    { key: "attendance_enabled", label: "Attendance Enabled", type: "boolean" },
    { key: "access_control_enabled", label: "Access Control Enabled", type: "boolean" },
    { key: "status", label: "Status", type: "select", options: STATUS_OPTIONS, defaultValue: "active" },
    { key: "effective_from", label: "Effective From", type: "date" },
    { key: "effective_to", label: "Effective To", type: "date" },
    { key: "settings", label: "Settings", type: "json" },
  ],
  columns: [
    { key: "code", label: "Code" },
    { key: "name", label: "Name" },
    { key: "location_kind", label: "Kind" },
    { key: "city", label: "City" },
    { key: "timezone", label: "Timezone" },
    { key: "status", label: "Status" },
  ],
  filters: [statusFilter],
};

/* -------------------------------------------------------------------------- */
/* Employee sub-resources (PDF #213–238) — factories bound to one employee     */
/* -------------------------------------------------------------------------- */

const recordVersionField: FieldDef = {
  key: "record_version",
  label: "Record Version",
  type: "number",
  required: true,
  help: "Current record_version from the row (View shows it).",
};

export function employeeAddressesConfig(employeeId: string): EntityConfig {
  return {
    title: "Addresses",
    description: "Employee addresses (PDF #213–216).",
    endpoint: `/employees/${enc(employeeId)}/addresses`,
    editMethod: "PATCH",
    fields: [
      {
        key: "address_type",
        label: "Type",
        type: "select",
        required: true,
        options: [
          { value: "residential", label: "Residential" },
          { value: "permanent", label: "Permanent" },
          { value: "office", label: "Office" },
        ],
      },
      { key: "line_1", label: "Line 1", required: true },
      { key: "line_2", label: "Line 2" },
      { key: "label", label: "Label" },
      { key: "landmark", label: "Landmark" },
      { key: "locality", label: "Locality" },
      { key: "city", label: "City", required: true },
      { key: "district", label: "District" },
      { key: "state", label: "State", required: true },
      { key: "postal_code", label: "Postal Code", required: true },
      { key: "country_code", label: "Country Code", required: true, defaultValue: "IN" },
      { key: "latitude", label: "Latitude", type: "number" },
      { key: "longitude", label: "Longitude", type: "number" },
      { key: "is_primary", label: "Primary", type: "boolean" },
      { key: "effective_from", label: "Effective From", type: "date", required: true },
      { key: "effective_to", label: "Effective To", type: "date" },
      { key: "record_version", label: "Record Version", type: "number", help: "Required on edit", omitOnUpdate: false },
    ],
    hideSearch: true,
    deleteFields: [recordVersionField],
    transformBody: (body, mode) => {
      if (mode === "edit" && body.record_version === undefined) body.record_version = 1;
      return body;
    },
  };
}

export function employeeContactsConfig(employeeId: string): EntityConfig {
  return {
    title: "Contacts",
    description: "Employee contacts (PDF #217–218).",
    endpoint: `/employees/${enc(employeeId)}/contacts`,
    fields: [
      {
        key: "contact_kind",
        label: "Kind",
        type: "select",
        required: true,
        options: [
          { value: "phone", label: "Phone" },
          { value: "email", label: "Email" },
        ],
      },
      { key: "usage_code", label: "Usage Code", required: true, placeholder: "personal" },
      { key: "value", label: "Value", required: true },
      { key: "label", label: "Label" },
      { key: "country_calling_code", label: "Calling Code", placeholder: "+91" },
      { key: "extension", label: "Extension" },
      { key: "is_primary", label: "Primary", type: "boolean" },
      { key: "purpose_codes", label: "Purpose Codes", type: "json", help: 'JSON array, e.g. ["attendance"]' },
      { key: "effective_from", label: "Effective From", type: "date", required: true },
      { key: "effective_to", label: "Effective To", type: "date" },
    ],
    hideSearch: true,
    editable: false,
    deletable: false,
  };
}

export function employeeDocumentsConfig(employeeId: string): EntityConfig {
  return {
    title: "Documents",
    description: "Employee documents (PDF #220–228).",
    endpoint: `/employees/${enc(employeeId)}/documents`,
    multipart: true,
    fields: [
      { key: "document", label: "File", type: "file", required: true },
      { key: "document_type_code", label: "Type Code", required: true },
      {
        key: "document_category",
        label: "Category",
        type: "select",
        required: true,
        options: [
          { value: "identity", label: "Identity" },
          { value: "education", label: "Education" },
          { value: "employment", label: "Employment" },
          { value: "other", label: "Other" },
        ],
      },
      { key: "document_number", label: "Document Number" },
      { key: "issuer_name", label: "Issuer Name" },
      { key: "issuer_country_code", label: "Issuer Country", defaultValue: "IN" },
      { key: "issue_date", label: "Issue Date", type: "date" },
      { key: "expiry_date", label: "Expiry Date", type: "date" },
      { key: "valid_from", label: "Valid From", type: "date" },
      { key: "valid_to", label: "Valid To", type: "date" },
      { key: "is_sensitive", label: "Sensitive", type: "boolean" },
      { key: "retention_until", label: "Retention Until", type: "date" },
      { key: "metadata", label: "Metadata", type: "json" },
    ],
    columns: [
      { key: "document_type_code", label: "Type" },
      { key: "document_category", label: "Category" },
      { key: "issue_date", label: "Issued" },
      { key: "expiry_date", label: "Expires" },
      { key: "verification_status", label: "Verification" },
      { key: "status", label: "Status" },
    ],
    deletable: false,
    linkAction: {
      label: "Download",
      href: (row) => `/api/admin/employees/${enc(employeeId)}/documents/${idOf(row)}/download`,
    },
    rowActions: [
      {
        label: "Verify",
        fields: [
          recordVersionField,
          {
            key: "verification_status",
            label: "Verification Status",
            type: "select",
            required: true,
            options: [
              { value: "verified", label: "Verified" },
              { value: "rejected", label: "Rejected" },
              { value: "pending", label: "Pending" },
            ],
          },
          { key: "verification_note", label: "Note", type: "textarea" },
        ],
        buildBody: (_row, values) => ({
          record_version: Number(values.record_version ?? 1),
          verification_status: values.verification_status,
          ...(values.verification_note ? { verification_note: values.verification_note } : {}),
        }),
        path: (row) => `/employees/${enc(employeeId)}/documents/${idOf(row)}/verify`,
      },
      {
        label: "Revoke",
        tone: "danger",
        fields: [recordVersionField, { key: "reason", label: "Reason", type: "textarea" }],
        buildBody: (_row, values) => ({
          record_version: Number(values.record_version ?? 1),
          ...(values.reason ? { reason: values.reason } : {}),
        }),
        path: (row) => `/employees/${enc(employeeId)}/documents/${idOf(row)}/revoke`,
      },
    ],
  };
}

export function employeeEmergencyContactsConfig(employeeId: string): EntityConfig {
  return {
    title: "Emergency Contacts",
    description: "Employee emergency contacts (PDF #229–232).",
    endpoint: `/employees/${enc(employeeId)}/emergency-contacts`,
    editMethod: "PATCH",
    fields: [
      { key: "contact_name", label: "Contact Name", required: true },
      { key: "relationship_code", label: "Relationship", required: true, placeholder: "father" },
      { key: "phone", label: "Phone", required: true },
      { key: "alternate_phone", label: "Alternate Phone" },
      { key: "email", label: "Email", type: "email" },
      { key: "address_note", label: "Address Note" },
      { key: "priority", label: "Priority", type: "number" },
      { key: "is_primary", label: "Primary", type: "boolean" },
      { key: "effective_from", label: "Effective From", type: "date", required: true },
      { key: "effective_to", label: "Effective To", type: "date" },
      { key: "record_version", label: "Record Version", type: "number", help: "Required on edit (see View)" },
    ],
    deleteFields: [recordVersionField],
    transformBody: (body, mode) => {
      if (mode === "edit" && body.record_version === undefined) body.record_version = 1;
      return body;
    },
  };
}
