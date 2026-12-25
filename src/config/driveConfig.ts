export interface DriveConfig {
  maxVersions: number;
  requestTimeoutMs: number;
}

export const DRIVE_CONFIG: DriveConfig = {
  maxVersions: 3,
  requestTimeoutMs: 30_000,
};
