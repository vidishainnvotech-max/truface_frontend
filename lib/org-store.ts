"use client";

import * as React from "react";
import { fetchOrgRows, orgSeedData } from "@/lib/mock-org-data";
import { createCompany, deleteCompany, listCompanies, updateCompany } from "@/lib/api/companies";
import {
  createLegalEntity,
  deleteLegalEntity,
  listLegalEntities,
  updateLegalEntity,
} from "@/lib/api/legal-entities";
import {
  createBusinessUnit,
  deleteBusinessUnit,
  listBusinessUnits,
  updateBusinessUnit,
} from "@/lib/api/business-units";
import { createBranch, deleteBranch, listBranches, updateBranch } from "@/lib/api/branches";
import { createBuilding, deleteBuilding, listBuildings, updateBuilding } from "@/lib/api/buildings";
import { createLocation, deleteLocation, listLocations, updateLocation } from "@/lib/api/locations";
import { createFloor, deleteFloor, listFloors, updateFloor } from "@/lib/api/floors";
import { createZone, deleteZone, listZones, updateZone } from "@/lib/api/zones";
import { createGate, deleteGate, listGates, updateGate } from "@/lib/api/gates";
import { createDoor, deleteDoor, listDoors, updateDoor } from "@/lib/api/doors";
import { createDepartment, deleteDepartment, listDepartments, updateDepartment } from "@/lib/api/departments";
import { createGrade, deleteGrade, listGrades, updateGrade } from "@/lib/api/grades";
import {
  createDesignation,
  deleteDesignation,
  listDesignations,
  updateDesignation,
} from "@/lib/api/designations";
import { orgEntityConfigs } from "@/config/organization";
import type { OrgEntityKey, OrgRow, OrgRowsByEntity } from "@/types/organization";
import type { OrgRenderCtx } from "@/config/organization";

/**
 * Client-side store for organization rows, shared by the architecture page
 * and the per-record detail pages (both live in different routes, so local
 * component state would be lost on navigation).
 *
 * Companies, legal entities, business units, branches, locations,
 * departments, buildings, floors, zones, gates, doors, grades and
 * designations are backed by the real API — all tables load in parallel as
 * `GET /{entity}?tenant_id={n}` (the numeric tenant id from the session,
 * never the public id). The remaining entity tables use the local in-memory
 * store until their endpoints land.
 */

const entityKeys = Object.keys(orgSeedData) as OrgEntityKey[];

const emptyRows = (): OrgRowsByEntity =>
  Object.fromEntries(entityKeys.map((k) => [k, []])) as unknown as OrgRowsByEntity;

/** Stable placeholder so not-ready renders don't churn identities. */
const EMPTY_ROWS = emptyRows();

/** Entity tables list-loaded from the API in one parallel round-trip. */
const API_LISTS: Partial<
  Record<OrgEntityKey, (tenantKey: string, tenantNumericId?: number | null) => Promise<OrgRow[]>>
> = {
  companies: (k, n) => listCompanies(k, n),
  legal_entities: (k, n) => listLegalEntities(k, n),
  business_units: (k, n) => listBusinessUnits(k, n),
  branches: (k, n) => listBranches(k, n),
  locations: (k, n) => listLocations(k, n),
  buildings: (k, n) => listBuildings(k, n),
  floors: (k, n) => listFloors(k, n),
  zones: (k, n) => listZones(k, n),
  gates: (k, n) => listGates(k, n),
  doors: (k, n) => listDoors(k, n),
  departments: (k, n) => listDepartments(k, n),
  grades: (k, n) => listGrades(k, n),
  designations: (k, n) => listDesignations(k, n),
};

/** Entities persisted through the real API (create/update/delete). */
export const API_BACKED_ENTITIES: OrgEntityKey[] = [
  "companies",
  "legal_entities",
  "business_units",
  "branches",
  "locations",
  "buildings",
  "floors",
  "zones",
  "gates",
  "doors",
  "departments",
  "grades",
  "designations",
];

const API_SAVES: Partial<
  Record<
    OrgEntityKey,
    {
      create: (tenantKey: string, row: OrgRow, tenantNumericId?: number | null) => Promise<OrgRow>;
      update: (tenantKey: string, publicId: string, row: OrgRow, tenantNumericId?: number | null) => Promise<OrgRow>;
      remove: (publicId: string) => Promise<void>;
    }
  >
> = {
  companies: { create: createCompany, update: updateCompany, remove: deleteCompany },
  legal_entities: { create: createLegalEntity, update: updateLegalEntity, remove: deleteLegalEntity },
  business_units: { create: createBusinessUnit, update: updateBusinessUnit, remove: deleteBusinessUnit },
  branches: { create: createBranch, update: updateBranch, remove: deleteBranch },
  locations: { create: createLocation, update: updateLocation, remove: deleteLocation },
  buildings: { create: createBuilding, update: updateBuilding, remove: deleteBuilding },
  floors: { create: createFloor, update: updateFloor, remove: deleteFloor },
  zones: { create: createZone, update: updateZone, remove: deleteZone },
  gates: { create: createGate, update: updateGate, remove: deleteGate },
  doors: { create: createDoor, update: updateDoor, remove: deleteDoor },
  departments: { create: createDepartment, update: updateDepartment, remove: deleteDepartment },
  grades: { create: createGrade, update: updateGrade, remove: deleteGrade },
  designations: { create: createDesignation, update: updateDesignation, remove: deleteDesignation },
};

export interface OrgStoreSnapshot {
  /** Tenant public id (ULID) — the org rows are scoped to this tenant. */
  tenantKey: string | null;
  /** Numeric tenant id used for the API round-trip (session/login tenant id). */
  tenantNumericId: number | null;
  rows: OrgRowsByEntity | null;
  /** Load error message (e.g. companies list failure) — null when clean. */
  error: string | null;
}

const INITIAL: OrgStoreSnapshot = { tenantKey: null, tenantNumericId: null, rows: null, error: null };

let state: OrgStoreSnapshot = INITIAL;
const listeners = new Set<() => void>();
let seq = 0;
let inflight: Promise<void> | null = null;
let inflightTenant: string | null = null;

function emit() {
  for (const listener of listeners) listener();
}

export function subscribeOrgStore(callback: () => void): () => void {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

export function getOrgStoreSnapshot(): OrgStoreSnapshot {
  return state;
}

const getServerOrgSnapshot = () => INITIAL;

/**
 * Load all entity tables for a tenant once (idempotent, race-guarded).
 * API-backed tables are fetched in parallel with `?tenant_id={n}` when the
 * numeric id is known; a change in the numeric id triggers a reload so rows
 * always match the tenant the session resolved.
 */
export function ensureOrgRows(
  tenantKey: string,
  opts: { force?: boolean; tenantNumericId?: number | null } = {}
): Promise<void> {
  const numericId = opts.tenantNumericId ?? null;
  if (!opts.force && state.tenantKey === tenantKey && state.rows && state.tenantNumericId === numericId) {
    return Promise.resolve();
  }
  if (inflight && inflightTenant === tenantKey) return inflight;

  const mySeq = ++seq;
  let loadError: string | null = null;
  const onLoadError = (label: string, err: unknown): OrgRow[] => {
    console.error(`Failed to load ${label}:`, err);
    loadError = err instanceof Error ? err.message : `Failed to load ${label}.`;
    return [];
  };
  const next = Promise.all(
    entityKeys.map((k) => {
      const list = API_LISTS[k];
      if (list) return list(tenantKey, numericId).catch((err) => onLoadError(k, err));
      return fetchOrgRows(k, 0);
    })
  )
    .then((results) => {
      if (mySeq !== seq) return;
      state = {
        tenantKey,
        tenantNumericId: numericId,
        rows: Object.fromEntries(entityKeys.map((k, i) => [k, results[i]])) as OrgRowsByEntity,
        error: loadError,
      };
      emit();
    })
    .finally(() => {
      if (mySeq === seq) {
        inflight = null;
        inflightTenant = null;
      }
    });

  inflight = next;
  inflightTenant = tenantKey;
  return next;
}

export function upsertOrgRow(entity: OrgEntityKey, row: OrgRow): void {
  if (!state.rows) return;
  const list = state.rows[entity];
  const sid = String(row.id);
  const exists = list.some((r) => String(r.id) === sid);
  state = {
    ...state,
    rows: {
      ...state.rows,
      [entity]: exists ? list.map((r) => (String(r.id) === sid ? row : r)) : [...list, row],
    },
  };
  emit();
}

export function removeOrgRow(entity: OrgEntityKey, id: unknown): void {
  if (!state.rows) return;
  const sid = String(id);
  state = {
    ...state,
    rows: { ...state.rows, [entity]: state.rows[entity].filter((r) => String(r.id) !== sid) },
  };
  emit();
}

/**
 * Persist an org row. API-backed entities go through the real API (POST
 * create / PUT by public_id) with the numeric tenant id from the store
 * session — the public id is never sent when the numeric id is known.
 * Other entities stay on the local store. Returns the saved row.
 */
export async function saveOrgRow(entity: OrgEntityKey, row: OrgRow, tenantKey: string): Promise<OrgRow> {
  const api = API_SAVES[entity];
  if (api) {
    const tenantNumericId = state.tenantNumericId;
    const publicId = row.public_id ? String(row.public_id) : "";
    const saved = publicId
      ? await api.update(tenantKey, publicId, row, tenantNumericId)
      : await api.create(tenantKey, row, tenantNumericId);
    upsertOrgRow(entity, saved);
    return saved;
  }
  upsertOrgRow(entity, row);
  return row;
}

/** Delete an org row. API-backed entities call their API by public_id. */
export async function deleteOrgRow(entity: OrgEntityKey, row: OrgRow): Promise<void> {
  const api = API_SAVES[entity];
  if (api && row.public_id) {
    await api.remove(String(row.public_id));
  }
  removeOrgRow(entity, row.id);
}

/**
 * Count records in other entity tables that still reference this row through
 * any FK column (ref field). Used to block deleting a parent while children
 * exist — e.g. a location that still has buildings, or a company with sites.
 */
export function countOrgChildren(rows: OrgRowsByEntity, entity: OrgEntityKey, id: unknown): number {
  if (id === null || id === undefined) return 0;
  const sid = String(id);
  let count = 0;
  for (const key of Object.keys(orgEntityConfigs) as OrgEntityKey[]) {
    if (key === entity) continue;
    const refFields = orgEntityConfigs[key].fields.filter((f) => f.ref === entity);
    if (refFields.length === 0) continue;
    for (const row of rows[key]) {
      if (row.deleted_at) continue;
      const linked = refFields.some((f) => {
        const v = row[f.name];
        return v !== null && v !== undefined && v !== "" && String(v) === sid;
      });
      if (linked) count++;
    }
  }
  return count;
}

/** Subscribe a component to the store and kick off loading for the tenant. */
export function useOrgStore(
  tenantKey: string,
  tenantNumericId?: number | null
): { rows: OrgRowsByEntity; loading: boolean; error: string | null; reload: () => void } {
  const snapshot = React.useSyncExternalStore(subscribeOrgStore, getOrgStoreSnapshot, getServerOrgSnapshot);
  const numericId = tenantNumericId ?? null;

  React.useEffect(() => {
    void ensureOrgRows(tenantKey, { tenantNumericId: numericId });
  }, [tenantKey, numericId]);

  const reload = React.useCallback(() => {
    void ensureOrgRows(tenantKey, { force: true, tenantNumericId: numericId });
  }, [tenantKey, numericId]);

  const ready = Boolean(snapshot.rows && snapshot.tenantKey === tenantKey);
  return {
    rows: ready ? (snapshot.rows as OrgRowsByEntity) : EMPTY_ROWS,
    loading: !ready,
    error: ready ? snapshot.error : null,
    reload,
  };
}

/** Resolve foreign keys to `CODE · Name` using a rows snapshot. */
export function createOrgRenderCtx(rows: OrgRowsByEntity): OrgRenderCtx {
  return {
    label: (entity, id) => {
      if (id === null || id === undefined) return "—";
      const sid = String(id);
      const row = rows[entity].find((r) => String(r.id) === sid);
      if (!row) return `#${sid}`;
      const name = row.name ?? row.legal_name ?? "";
      return `${String(row.code ?? "")} · ${String(name)}`.replace(/ · $/, "");
    },
  };
}
