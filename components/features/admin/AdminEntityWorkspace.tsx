"use client";

import * as React from "react";
import { Eye, Pencil, Plus, RotateCw, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input, fieldBase, fieldSizes } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { Switch } from "@/components/ui/Switch";
import { Pagination } from "@/components/ui/Pagination";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/Table";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { useToast } from "@/components/ui/Toast";
import { cn } from "@/lib/utils";
import { ApiError } from "@/lib/api/errors";
import {
  adminFetch,
  adminGet,
  adminList,
  buildQuery,
  enc,
  referenceOptions,
  rowId,
  type Query,
  type Row,
} from "@/lib/api/admin";

/* -------------------------------------------------------------------------- */
/* Config types                                                                */
/* -------------------------------------------------------------------------- */

export type FieldType =
  | "text"
  | "email"
  | "password"
  | "number"
  | "date"
  | "datetime-local"
  | "time"
  | "select"
  | "boolean"
  | "json"
  | "textarea"
  | "file";

export interface SelectOptionDef {
  value: string | number;
  label: string;
}

export interface FieldDef {
  key: string;
  label: string;
  type?: FieldType;
  required?: boolean;
  options?: SelectOptionDef[];
  /** Backend reference kind (`/admin/references/{kind}`) — loads a dropdown. */
  reference?: string;
  /** Which id the reference dropdown submits: `public_id` (default) or numeric `id`. */
  referenceValue?: "public_id" | "id";
  placeholder?: string;
  help?: string;
  defaultValue?: unknown;
  /** Skip this field when editing (e.g. `code` on update endpoints). */
  omitOnUpdate?: boolean;
  /** Send null instead of omitting when empty. */
  allowNull?: boolean;
}

export interface RowActionDef {
  label: string;
  method?: string;
  path: (row: Row) => string;
  query?: (row: Row) => Query;
  /** Extra prompt fields collected before calling (e.g. a revoke `reason`). */
  fields?: FieldDef[];
  buildBody?: (row: Row, values: Record<string, unknown>) => Row | undefined;
  confirm?: string;
  tone?: "primary" | "danger";
  showIf?: (row: Row) => boolean;
  /** Show a modal with the JSON response (defaults to toast only). */
  showResponse?: boolean;
}

export interface ColumnDef {
  key: string;
  label: string;
}

export interface EntityConfig {
  title: string;
  description?: string;
  /** Backend base path, may contain `{parent}` replaced by the `parentId` prop. */
  endpoint: string | ((parentId: string) => string);
  /** Base path for single-record get/update/delete. Defaults to `endpoint`. */
  itemEndpoint?: string | ((parentId: string) => string);
  /** HTTP method for edits. Defaults to PUT; some PDF endpoints are PATCH-only. */
  editMethod?: string;
  fields: FieldDef[];
  columns?: ColumnDef[];
  /** Extra select filters (sent as query params). */
  filters?: FieldDef[];
  searchParam?: string;
  hideSearch?: boolean;
  readOnly?: boolean;
  creatable?: boolean;
  editable?: boolean;
  deletable?: boolean;
  /** Fields collected in a prompt modal before a DELETE is sent (e.g. `reason`). */
  deleteFields?: FieldDef[];
  multipart?: boolean;
  query?: Query;
  rowActions?: RowActionDef[];
  linkAction?: { label: string; href: (row: Row) => string };
  transformBody?: (body: Row, mode: "create" | "edit", row?: Row) => Row;
  emptyHint?: string;
}

export interface AdminEntityWorkspaceProps {
  config: EntityConfig;
  embedded?: boolean;
  parentId?: string;
  /** Extra query params merged into every request (e.g. tenant scoping). */
  extraQuery?: Query;
}

type FormMode = "create" | "edit";

function resolvePath(path: EntityConfig["endpoint"], parentId: string): string {
  const raw = typeof path === "function" ? path(parentId) : path;
  return raw.replaceAll("{parent}", encodeURIComponent(parentId));
}

function defaultFieldValue(field: FieldDef): unknown {
  if (field.defaultValue !== undefined) return field.defaultValue;
  if (field.type === "boolean") return false;
  if (field.type === "json") return "";
  return "";
}

function recordValueToForm(field: FieldDef, record: Row): unknown {
  const value = record[field.key];
  if (value === undefined || value === null) return defaultFieldValue(field);
  if (field.type === "boolean") return value === true || value === 1 || value === "1";
  if (field.type === "json") return typeof value === "string" ? value : JSON.stringify(value, null, 2);
  if (Array.isArray(value)) return JSON.stringify(value);
  return value;
}

function coerceForBody(field: FieldDef, value: unknown, files: Record<string, File | undefined>): unknown {
  if (field.type === "file") return files[field.key];
  if (field.type === "boolean") return value === true;
  if (field.type === "number") {
    if (value === "" || value === null || value === undefined) return undefined;
    const n = Number(value);
    return Number.isFinite(n) ? n : undefined;
  }
  if (field.type === "json") {
    if (typeof value === "string" && value.trim()) return JSON.parse(value) as unknown;
    return undefined;
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed === "") return field.allowNull ? null : undefined;
    return trimmed;
  }
  return value ?? undefined;
}

function formatCell(field: FieldDef | undefined, value: unknown): React.ReactNode {
  if (value === null || value === undefined || value === "") return <span className="text-foreground-muted">—</span>;
  if (field?.type === "boolean" || typeof value === "boolean") {
    return value === true || value === 1 || value === "1" ? "Yes" : "No";
  }
  if (typeof value === "object") {
    const text = JSON.stringify(value);
    return <span className="block max-w-[260px] truncate" title={text}>{text}</span>;
  }
  const text = String(value);
  return <span className="block max-w-[280px] truncate" title={text}>{text}</span>;
}

const STATUS_STYLES: Record<string, string> = {
  active: "bg-success-bg text-success",
  present: "bg-success-bg text-success",
  approved: "bg-success-bg text-success",
  clear: "bg-success-bg text-success",
  paid: "bg-success-bg text-success",
  released: "bg-success-bg text-success",
  inactive: "bg-surface-muted text-foreground-muted",
  suspended: "bg-danger-bg text-danger",
  rejected: "bg-danger-bg text-danger",
  failed: "bg-danger-bg text-danger",
  revoked: "bg-danger-bg text-danger",
  cancelled: "bg-danger-bg text-danger",
  canceled: "bg-danger-bg text-danger",
  pending: "bg-warning-bg text-warning",
  draft: "bg-info-bg text-secondary",
};

function StatusPill({ value }: { value: string }) {
  const cls = STATUS_STYLES[value.toLowerCase()] ?? "bg-info-bg text-secondary";
  return (
    <span className={cn("inline-flex rounded-full px-2 py-0.5 text-xs font-medium capitalize", cls)}>{value}</span>
  );
}

/* -------------------------------------------------------------------------- */
/* Field renderer                                                              */
/* -------------------------------------------------------------------------- */

interface FieldRendererProps {
  fields: FieldDef[];
  values: Record<string, unknown>;
  onChange: (key: string, value: unknown) => void;
  files: Record<string, File | undefined>;
  onFile: (key: string, file: File | undefined) => void;
  errors?: Record<string, string[]>;
  disabled?: boolean;
}

function FieldRenderer({ fields, values, onChange, files, onFile, errors, disabled }: FieldRendererProps) {
  const [referenceCache, setReferenceCache] = React.useState<Record<string, SelectOptionDef[]>>({});

  React.useEffect(() => {
    let cancelled = false;
    const kinds = Array.from(new Set(fields.map((f) => f.reference).filter(Boolean) as string[]));
    for (const kind of kinds) {
      if (referenceCache[kind]) continue;
      referenceOptions(kind, { active_only: 1 })
        .then((opts) => {
          if (cancelled) return;
          setReferenceCache((prev) => ({ ...prev, [kind]: opts.map((o) => ({ value: o.value, label: o.label })) }));
        })
        .catch(() => {
          if (!cancelled) setReferenceCache((prev) => ({ ...prev, [kind]: [] }));
        });
    }
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fields]);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {fields.map((field) => {
        const value = values[field.key];
        const error = errors?.[field.key]?.[0];
        const label = (
          <span className="text-sm font-medium text-foreground">
            {field.label}
            {field.required && <span className="text-danger"> *</span>}
          </span>
        );

        let control: React.ReactNode;
        if (field.type === "boolean") {
          control = (
            <Switch
              checked={value === true}
              onChange={(checked) => onChange(field.key, checked)}
              label={field.label}
              disabled={disabled}
            />
          );
        } else if (field.type === "select" || (field.reference && field.type !== "number")) {
          const options = field.reference
            ? (referenceCache[field.reference] ?? [])
            : (field.options ?? []);
          control = (
            <Select
              options={options}
              value={(value as string | number | undefined) ?? ""}
              onChange={(v) => onChange(field.key, v)}
              placeholder={field.placeholder ?? `Select ${field.label}`}
              disabled={disabled}
              invalid={Boolean(error)}
            />
          );
        } else if (field.reference && field.type === "number") {
          const options = referenceCache[field.reference] ?? [];
          control = (
            <Select
              options={options}
              value={value === "" || value === undefined ? "" : (value as string | number)}
              onChange={(v) => onChange(field.key, v)}
              placeholder={field.placeholder ?? `Select ${field.label}`}
              disabled={disabled}
              invalid={Boolean(error)}
            />
          );
        } else if (field.type === "json" || field.type === "textarea") {
          control = (
            <textarea
              value={typeof value === "string" ? value : ""}
              onChange={(e) => onChange(field.key, e.target.value)}
              placeholder={field.placeholder}
              disabled={disabled}
              rows={field.type === "json" ? 4 : 3}
              className={cn(fieldBase, fieldSizes.md, "py-2 font-mono text-xs", field.type === "textarea" && "font-sans text-sm")}
            />
          );
        } else if (field.type === "file") {
          control = (
            <Input
              type="file"
              disabled={disabled}
              onChange={(e) => onFile(field.key, e.target.files?.[0])}
            />
          );
        } else {
          control = (
            <Input
              type={field.type === "number" ? "number" : (field.type ?? "text")}
              value={value === undefined || value === null ? "" : String(value)}
              onChange={(e) => onChange(field.key, e.target.value)}
              placeholder={field.placeholder}
              disabled={disabled}
              invalid={Boolean(error)}
            />
          );
        }

        return (
          <div key={field.key} className={cn("space-y-1.5", field.type === "boolean" && "pt-6")}>
            {field.type !== "boolean" && label}
            {control}
            {field.help && <p className="text-xs text-foreground-muted">{field.help}</p>}
            {error && <p className="text-xs text-danger">{error}</p>}
            {field.type === "file" && files[field.key] && (
              <p className="text-xs text-foreground-muted">{files[field.key]?.name}</p>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Workspace                                                                   */
/* -------------------------------------------------------------------------- */

export function AdminEntityWorkspace({ config, embedded = false, parentId = "", extraQuery }: AdminEntityWorkspaceProps) {
  const toast = useToast();
  const [rows, setRows] = React.useState<Row[]>([]);
  const [total, setTotal] = React.useState(0);
  const [page, setPage] = React.useState(1);
  const [perPage, setPerPage] = React.useState(15);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [tick, setTick] = React.useState(0);

  const [searchText, setSearchText] = React.useState("");
  const [appliedSearch, setAppliedSearch] = React.useState("");
  const [filterValues, setFilterValues] = React.useState<Record<string, unknown>>({});

  const [formOpen, setFormOpen] = React.useState(false);
  const [formMode, setFormMode] = React.useState<FormMode>("create");
  const [editingRow, setEditingRow] = React.useState<Row | null>(null);
  const [values, setValues] = React.useState<Record<string, unknown>>({});
  const [files, setFiles] = React.useState<Record<string, File | undefined>>({});
  const [saving, setSaving] = React.useState(false);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string[]> | undefined>(undefined);

  const [viewRow, setViewRow] = React.useState<Row | null>(null);
  const [deleteRow, setDeleteRow] = React.useState<Row | null>(null);
  const [deleteValues, setDeleteValues] = React.useState<Record<string, unknown>>({});
  const [deleteBusy, setDeleteBusy] = React.useState(false);

  const [promptAction, setPromptAction] = React.useState<{ def: RowActionDef; row: Row } | null>(null);
  const [promptValues, setPromptValues] = React.useState<Record<string, unknown>>({});
  const [promptBusy, setPromptBusy] = React.useState(false);
  const [confirmAction, setConfirmAction] = React.useState<{ def: RowActionDef; row: Row } | null>(null);

  const [secretResult, setSecretResult] = React.useState<string | null>(null);

  const basePath = React.useMemo(() => resolvePath(config.endpoint, parentId), [config.endpoint, parentId]);
  const itemBase = React.useMemo(
    () => resolvePath(config.itemEndpoint ?? config.endpoint, parentId),
    [config.itemEndpoint, config.endpoint, parentId]
  );

  const columns: ColumnDef[] = React.useMemo(() => {
    if (config.columns) return config.columns;
    const fromFields = config.fields
      .filter((f) => f.type !== "file" && f.type !== "password")
      .slice(0, 5)
      .map((f) => ({ key: f.key, label: f.label }));
    return fromFields.length ? fromFields : [{ key: "id", label: "ID" }];
  }, [config.columns, config.fields]);

  const fieldByKey = React.useMemo(() => {
    const map = new Map<string, FieldDef>();
    for (const f of config.fields) map.set(f.key, f);
    return map;
  }, [config.fields]);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const query: Query = {
        ...config.query,
        ...extraQuery,
        page,
        per_page: perPage,
      };
      if (!config.hideSearch && appliedSearch) {
        query[config.searchParam ?? "search"] = appliedSearch;
      }
      for (const [key, value] of Object.entries(filterValues)) {
        if (value !== "" && value !== undefined && value !== null) query[key] = value as Query[string];
      }
      const result = await adminList(basePath, query);
      setRows(result.rows);
      setTotal(result.total);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load records.");
      setRows([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [basePath, config.query, config.hideSearch, config.searchParam, extraQuery, page, perPage, appliedSearch, filterValues]);

  React.useEffect(() => {
    void load();
  }, [load, tick]);

  const reload = React.useCallback(() => setTick((t) => t + 1), []);

  const openCreate = () => {
    setFormMode("create");
    setEditingRow(null);
    const initial: Record<string, unknown> = {};
    for (const field of config.fields) initial[field.key] = defaultFieldValue(field);
    setValues(initial);
    setFiles({});
    setFieldErrors(undefined);
    setFormOpen(true);
  };

  const openEdit = async (row: Row) => {
    setFormMode("edit");
    setEditingRow(row);
    setFieldErrors(undefined);
    setFiles({});
    let record = row;
    try {
      const id = rowId(row);
      if (id) record = await adminGet<Row>(`${itemBase}/${enc(id)}`, extraQuery);
    } catch {
      record = row;
    }
    const initial: Record<string, unknown> = {};
    for (const field of config.fields) initial[field.key] = recordValueToForm(field, record);
    setValues(initial);
    setFormOpen(true);
  };

  const buildPayload = (): { body: Row; formData?: FormData } | null => {
    const body: Row = {};
    const formData = config.multipart ? new FormData() : undefined;
    try {
      for (const field of config.fields) {
        if (formMode === "edit" && field.omitOnUpdate) continue;
        const value = coerceForBody(field, values[field.key], files);
        if (field.type === "file") {
          if (value instanceof File) formData?.append(field.key, value);
          continue;
        }
        if (value === undefined && !field.allowNull) continue;
        if (value === undefined && field.allowNull) {
          body[field.key] = null;
          continue;
        }
        if (field.required && (value === undefined || value === null || value === "")) {
          throw new Error(`${field.label} is required.`);
        }
        body[field.key] = value;
        if (formData) {
          if (value !== null && typeof value === "object") formData.append(field.key, JSON.stringify(value));
          else formData.append(field.key, String(value));
        }
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Invalid form values.");
      return null;
    }
    return { body, formData };
  };

  const checkSecret = (response: unknown) => {
    const root = response && typeof response === "object" ? (response as Row) : null;
    const secret = root?.client_secret;
    if (typeof secret === "string" && secret) setSecretResult(secret);
  };

  const handleSave = async () => {
    const built = buildPayload();
    if (!built) return;
    setSaving(true);
    setFieldErrors(undefined);
    try {
      let response: unknown;
      if (formMode === "create") {
        const body = config.transformBody ? config.transformBody(built.body, "create") : built.body;
        response = built.formData
          ? await adminFetch(`${basePath}${buildQuery(extraQuery)}`, { method: "POST", formData: built.formData })
          : await adminFetch(basePath, { method: "POST", body, query: extraQuery });
        toast.success(`${config.title.replace(/s$/, "")} created successfully.`);
      } else {
        const row = editingRow;
        const id = row ? rowId(row) : "";
        if (!id) throw new Error("Missing record id.");
        const body = config.transformBody ? config.transformBody(built.body, "edit", row ?? undefined) : built.body;
        response = built.formData
          ? await adminFetch(`${itemBase}/${enc(id)}${buildQuery(extraQuery)}`, { method: config.editMethod ?? "PUT", formData: built.formData })
          : await adminFetch(`${itemBase}/${enc(id)}`, { method: config.editMethod ?? "PUT", body, query: extraQuery });
        toast.success(`${config.title.replace(/s$/, "")} updated successfully.`);
      }
      checkSecret(response);
      setFormOpen(false);
      reload();
    } catch (err) {
      if (err instanceof ApiError && err.errors) setFieldErrors(err.errors);
      toast.error(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteRow) return;
    setDeleteBusy(true);
    try {
      const id = rowId(deleteRow);
      let body: Row | undefined;
      if (config.deleteFields) {
        body = {};
        for (const field of config.deleteFields) {
          const value = coerceForBody(field, deleteValues[field.key], {});
          if (value !== undefined) body[field.key] = value;
        }
      }
      await adminFetch(`${itemBase}/${enc(id)}`, { method: "DELETE", body, query: extraQuery });
      toast.success(`${config.title.replace(/s$/, "")} deleted successfully.`);
      setDeleteRow(null);
      reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setDeleteBusy(false);
    }
  };

  const runAction = async (def: RowActionDef, row: Row, promptData?: Record<string, unknown>) => {
    try {
      const body = def.buildBody
        ? def.buildBody(row, promptData ?? {})
        : promptData && Object.keys(promptData).length
          ? (promptData as Row)
          : undefined;
      const response = await adminFetch(def.path(row), {
        method: def.method ?? "POST",
        body,
        query: def.query ? def.query(row) : undefined,
      });
      checkSecret(response);
      toast.success(`${def.label} completed.`);
      if (def.showResponse) setViewRow((response && typeof response === "object" ? (response as Row) : { result: response }));
      reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : `${def.label} failed.`);
    }
  };

  const onActionClick = (def: RowActionDef, row: Row) => {
    if (def.fields) {
      const initial: Record<string, unknown> = {};
      for (const f of def.fields) initial[f.key] = defaultFieldValue(f);
      setPromptValues(initial);
      setPromptAction({ def, row });
      return;
    }
    if (def.confirm) {
      setConfirmAction({ def, row });
      return;
    }
    void runAction(def, row);
  };

  const submitPrompt = async () => {
    if (!promptAction) return;
    setPromptBusy(true);
    try {
      const valuesCoerced: Record<string, unknown> = {};
      for (const field of promptAction.def.fields ?? []) {
        valuesCoerced[field.key] = coerceForBody(field, promptValues[field.key], {});
      }
      await runAction(promptAction.def, promptAction.row, valuesCoerced);
      setPromptAction(null);
    } finally {
      setPromptBusy(false);
    }
  };

  const canCreate = !config.readOnly && config.creatable !== false;
  const canEdit = !config.readOnly && config.editable !== false;
  const canDelete = !config.readOnly && config.deletable !== false;
  const hasRowMenu = canEdit || canDelete || (config.rowActions?.length ?? 0) > 0 || config.linkAction;

  return (
    <div className={cn("space-y-4", !embedded && "")}>
      {!embedded && (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-primary">{config.title}</h2>
            {config.description && <p className="text-sm text-foreground-muted">{config.description}</p>}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={reload} leftIcon={<RotateCw className="h-4 w-4" />}>
              Refresh
            </Button>
            {canCreate && (
              <Button size="sm" onClick={openCreate} leftIcon={<Plus className="h-4 w-4" />}>
                Add {config.title.replace(/s$/, "")}
              </Button>
            )}
          </div>
        </div>
      )}

      {(embedded) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-medium text-foreground">{config.title}</p>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={reload} leftIcon={<RotateCw className="h-4 w-4" />}>
              Refresh
            </Button>
            {canCreate && (
              <Button size="sm" onClick={openCreate} leftIcon={<Plus className="h-4 w-4" />}>
                Add
              </Button>
            )}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {!config.hideSearch && (
          <form
            className="relative min-w-[220px] flex-1 sm:max-w-xs"
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              setAppliedSearch(searchText.trim());
            }}
          >
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-muted" />
            <Input
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder={`Search ${config.title.toLowerCase()}…`}
              className="pl-9"
              aria-label={`Search ${config.title}`}
            />
          </form>
        )}
        {config.filters?.map((filter) => (
          <div key={filter.key} className="w-44">
            <Select
              options={filter.options ?? []}
              value={(filterValues[filter.key] as string | number | undefined) ?? ""}
              onChange={(v) => {
                setPage(1);
                setFilterValues((prev) => ({ ...prev, [filter.key]: v }));
              }}
              placeholder={filter.label}
              selectSize="sm"
            />
          </div>
        ))}
        {(appliedSearch || Object.values(filterValues).some(Boolean)) && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSearchText("");
              setAppliedSearch("");
              setFilterValues({});
              setPage(1);
            }}
          >
            Clear
          </Button>
        )}
      </div>

      {error && (
        <div className="flex items-center justify-between rounded-lg border border-danger/30 bg-danger-bg px-4 py-3 text-sm text-danger">
          <span>{error}</span>
          <button type="button" onClick={reload} className="font-semibold underline underline-offset-2">
            Retry
          </button>
        </div>
      )}

      <Table>
        <TableHeader>
          <TableRow>
            {columns.map((col) => (
              <TableHead key={col.key}>{col.label}</TableHead>
            ))}
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            <TableRow>
              <TableCell colSpan={columns.length + 1} className="py-10 text-center text-foreground-muted">
                Loading…
              </TableCell>
            </TableRow>
          ) : rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={columns.length + 1} className="py-10 text-center text-foreground-muted">
                {config.emptyHint ?? `No ${config.title.toLowerCase()} found.`}
              </TableCell>
            </TableRow>
          ) : (
            rows.map((row, idx) => {
              const id = rowId(row) || String(idx);
              return (
                <TableRow key={id}>
                  {columns.map((col) => (
                    <TableCell key={col.key}>
                      {col.key === "status" && typeof row[col.key] === "string" ? (
                        <StatusPill value={row[col.key] as string} />
                      ) : (
                        formatCell(fieldByKey.get(col.key), row[col.key])
                      )}
                    </TableCell>
                  ))}
                  <TableCell>
                    <div className="flex flex-wrap items-center gap-1">
                      <Button variant="ghost" size="sm" onClick={() => setViewRow(row)} leftIcon={<Eye className="h-3.5 w-3.5" />}>
                        View
                      </Button>
                      {canEdit && (
                        <Button variant="ghost" size="sm" onClick={() => void openEdit(row)} leftIcon={<Pencil className="h-3.5 w-3.5" />}>
                          Edit
                        </Button>
                      )}
                      {config.rowActions
                        ?.filter((a) => !a.showIf || a.showIf(row))
                        .map((action) => (
                          <Button
                            key={action.label}
                            variant={action.tone === "danger" ? "link" : "ghost"}
                            size="sm"
                            onClick={() => onActionClick(action, row)}
                          >
                            {action.label}
                          </Button>
                        ))}
                      {config.linkAction && (
                        <Button variant="ghost" size="sm" href={config.linkAction.href(row)}>
                          {config.linkAction.label}
                        </Button>
                      )}
                      {canDelete && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            const initial: Record<string, unknown> = {};
                            for (const f of config.deleteFields ?? []) initial[f.key] = defaultFieldValue(f);
                            setDeleteValues(initial);
                            setDeleteRow(row);
                          }}
                          leftIcon={<Trash2 className="h-3.5 w-3.5 text-danger" />}
                        >
                          Delete
                        </Button>
                      )}
                      {!hasRowMenu && <span className="text-foreground-muted">—</span>}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>

      <Pagination
        page={page}
        pageSize={perPage}
        total={total}
        onPageChange={setPage}
        onPageSizeChange={(size) => {
          setPerPage(size);
          setPage(1);
        }}
        pageSizeOptions={[15, 25, 50, 100]}
      />

      {/* Create / edit */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={`${formMode === "create" ? "Add" : "Edit"} ${config.title.replace(/s$/, "")}`}
        description={config.description}
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setFormOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={() => void handleSave()} loading={saving}>
              {formMode === "create" ? "Create" : "Save changes"}
            </Button>
          </>
        }
      >
        <FieldRenderer
          fields={config.fields.filter((f) => !(formMode === "edit" && f.omitOnUpdate))}
          values={values}
          onChange={(key, value) => setValues((prev) => ({ ...prev, [key]: value }))}
          files={files}
          onFile={(key, file) => setFiles((prev) => ({ ...prev, [key]: file }))}
          errors={fieldErrors}
          disabled={saving}
        />
      </Modal>

      {/* Record detail */}
      <Modal open={viewRow !== null} onClose={() => setViewRow(null)} title={config.title.replace(/s$/, "")} size="lg">
        <pre className="max-h-[60vh] overflow-auto rounded-md bg-surface-muted p-4 text-xs">
          {JSON.stringify(viewRow, null, 2)}
        </pre>
      </Modal>

      {/* Delete */}
      {config.deleteFields ? (
        <Modal
          open={deleteRow !== null}
          onClose={() => setDeleteRow(null)}
          title={`Delete ${config.title.replace(/s$/, "")}`}
          description="This action cannot be undone."
          size="md"
          footer={
            <>
              <Button variant="ghost" onClick={() => setDeleteRow(null)} disabled={deleteBusy}>
                Cancel
              </Button>
              <Button variant="danger" onClick={() => void handleDelete()} loading={deleteBusy}>
                Delete
              </Button>
            </>
          }
        >
          <FieldRenderer
            fields={config.deleteFields}
            values={deleteValues}
            onChange={(key, value) => setDeleteValues((prev) => ({ ...prev, [key]: value }))}
            files={{}}
            onFile={() => {}}
          />
        </Modal>
      ) : (
        <ConfirmDialog
          open={deleteRow !== null}
          onClose={() => setDeleteRow(null)}
          onConfirm={() => void handleDelete()}
          title={`Delete ${config.title.replace(/s$/, "")}?`}
          description="This action cannot be undone."
          confirmLabel="Delete"
          tone="danger"
          loading={deleteBusy}
        />
      )}

      {/* Action prompt */}
      <Modal
        open={promptAction !== null}
        onClose={() => setPromptAction(null)}
        title={promptAction?.def.label}
        size="md"
        footer={
          <>
            <Button variant="ghost" onClick={() => setPromptAction(null)} disabled={promptBusy}>
              Cancel
            </Button>
            <Button onClick={() => void submitPrompt()} loading={promptBusy}>
              Confirm
            </Button>
          </>
        }
      >
        {promptAction && (
          <FieldRenderer
            fields={promptAction.def.fields ?? []}
            values={promptValues}
            onChange={(key, value) => setPromptValues((prev) => ({ ...prev, [key]: value }))}
            files={{}}
            onFile={() => {}}
            disabled={promptBusy}
          />
        )}
      </Modal>

      {/* Action confirm */}
      <ConfirmDialog
        open={confirmAction !== null}
        onClose={() => setConfirmAction(null)}
        onConfirm={async () => {
          if (!confirmAction) return;
          await runAction(confirmAction.def, confirmAction.row);
          setConfirmAction(null);
        }}
        title={confirmAction?.def.label}
        description={confirmAction?.def.confirm}
        confirmLabel={confirmAction?.def.label ?? "Confirm"}
        tone={confirmAction?.def.tone === "danger" ? "danger" : "primary"}
      />

      {/* One-time secret (API client create / rotate) */}
      <Modal
        open={secretResult !== null}
        onClose={() => setSecretResult(null)}
        title="Client secret"
        description="Copy this secret now — it is shown only once."
        size="md"
        footer={
          <Button
            onClick={() => {
              if (secretResult) void navigator.clipboard?.writeText(secretResult);
              toast.success("Secret copied.");
            }}
          >
            Copy secret
          </Button>
        }
      >
        <Input value={secretResult ?? ""} readOnly className="font-mono text-xs" />
      </Modal>
    </div>
  );
}
