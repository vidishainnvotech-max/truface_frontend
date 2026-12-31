import type { Status } from "./common";

export type DeviceType = "facial-reader" | "rfid-reader" | "access-terminal" | "ip-camera" | "biometric-panel";
export type ConnectionType = "ethernet" | "wifi" | "cellular";
export type AuthenticationMode = "hybrid-local-cloud" | "cloud-only" | "local-only";

export interface Device {
  id: string;
  serial: string;
  name: string;
  deviceType: DeviceType;
  model: string;
  tenant: string;
  tenantId: string;
  location: string;
  floor: string;
  ipAddress: string;
  macAddress: string;
  connectionType: ConnectionType;
  httpEndpoint: string;
  deviceSecretKey: string;
  apiEndpoint: string;
  syncInterval: number;
  authenticationMode: AuthenticationMode;
  storageCapacity: string;
  heartbeatMonitoring: boolean;
  autoFirmwareUpdate: boolean;
  firmwareVersion: string;
  status: Status;
  lastSeen: string;
  /** Backend FKs (public ids when known) — populated by the API mapper. */
  companyId?: string;
  gateId?: string;
  /** Backend connection_status (online/offline/error) when known. */
  connectionStatus?: string;
  /** Backend device_model_id, when known. */
  deviceModelId?: string;
}

/**
 * Mirrors PDF #169/#171 device contract exactly:
 * `tenant_id, location_id, device_code, device_name, device_type` plus
 * `device_model_id, company_id, gate_id, serial_number, ip_address,
 * connection_status, last_heartbeat_at, status, settings`.
 * Endpoints/secrets/sync settings have no PDF contract and are not sent.
 */
export interface DeviceFormValues {
  serial: string;
  name: string;
  deviceType: DeviceType;
  /** Numeric device_model_id from /device-models ("" = none). */
  deviceModelId: string;
  tenantId: string;
  /** Optional company public id / numeric id string ("" = none). */
  companyId: string;
  /** Location public id / numeric id string (required on the form). */
  location: string;
  /** Optional gate public id / numeric id string ("" = none). */
  gateId: string;
  ipAddress: string;
  status: string;
  connectionStatus: string;
}

export type DeviceListStatus = "online" | "warning" | "offline";
export type DeviceScanMode = "face-rfid" | "fingerprint" | "rfid-only";

export interface DeviceListItem {
  id: string;
  serial: string;
  name: string;
  location: string;
  typeLabel: DeviceScanMode;
  lastSync: string;
  pendingQueue: number;
  status: DeviceListStatus;
}

export interface DeviceDiagnosticEvent {
  id: string;
  time: string;
  category: "Attendance" | "System Log" | "Security Alert";
  message: string;
  result: "Success" | "Info" | "Warning";
}

export interface DeviceDiagnostics {
  verificationEvents: number;
  pendingQueue: number;
  failedIncidents: number;
  uptime30d: number;
  lastSynced: string;
  firmwareVersion: string;
  deviceTypeLabel: string;
  assignedLocation: string;
  online: boolean;
  events: DeviceDiagnosticEvent[];
}

export interface SyncNodeRow {
  id: string;
  serial: string;
  name: string;
  plant: string;
  pending: number;
  synced: number;
  lastHeartbeat: string;
  progress: number;
  status: "synced" | "syncing" | "failed";
}

export interface SyncCenterStats {
  pendingDevices: number;
  totalTransmitted24h: number;
  failedLogs: number;
  lastFullSync: string;
}
