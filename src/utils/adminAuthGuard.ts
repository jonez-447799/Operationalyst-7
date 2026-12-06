/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Timing-Safe Admin Key Guard & Plant-Level RBAC Verifier (Phase 8 / OP-14).
 * Fail-closed: zero hardcoded fallback keys permitted.
 * Uses SHA-256 hashing + crypto.timingSafeEqual for constant-time credential verification.
 */

import crypto from 'crypto';

export type PlantRbacRole = 'owner' | 'ops_head' | 'auditor' | 'viewer';
export type PlantRbacPermission = 'read' | 'write' | 'reset';

export interface PlantRbacTokenRule {
  role: PlantRbacRole;
  plants: string[];
}

export interface AdminKeyVerificationResult {
  authenticated: boolean;
  authorized: boolean;
  isDefaultDevKey: boolean;
  customAdminKeyConfigured: boolean;
}

export interface PlantRbacVerificationResult {
  authorized: boolean;
  role: PlantRbacRole | 'founder_admin' | null;
  allowedPlants: string[];
  statusCode: 200 | 401 | 403;
  reason?: string;
}

const PLANT_ROLE_CAPABILITIES: Record<PlantRbacRole, Record<PlantRbacPermission, boolean>> = {
  owner: { read: true, write: true, reset: true },
  ops_head: { read: true, write: true, reset: false },
  auditor: { read: true, write: false, reset: false },
  viewer: { read: true, write: false, reset: false },
};

/**
 * Constant-time comparison between two strings by hashing both with SHA-256
 * (producing fixed 32-byte Buffers) and calling crypto.timingSafeEqual.
 */
export function constantTimeSha256Equal(expected: string, provided: string): boolean {
  const expectedBuf = crypto.createHash('sha256').update(expected, 'utf8').digest();
  const providedBuf = crypto.createHash('sha256').update(provided, 'utf8').digest();
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

/**
 * Fail-closed constant-time admin key verification.
 * Returns authenticated=false whenever ADMIN_ACCESS_KEY (or configuredEnvKey) is unset or blank.
 */
export function verifyAdminKey(
  providedKey: unknown,
  options?: {
    configuredEnvKey?: string;
    nodeEnv?: string;
  }
): AdminKeyVerificationResult {
  const envKeyRaw =
    options?.configuredEnvKey !== undefined
      ? options.configuredEnvKey
      : process.env.ADMIN_ACCESS_KEY;
  const customKey = typeof envKeyRaw === 'string' ? envKeyRaw.trim() : '';
  const customAdminKeyConfigured = customKey.length > 0;

  if (!customAdminKeyConfigured || typeof providedKey !== 'string') {
    return {
      authenticated: false,
      authorized: false,
      isDefaultDevKey: false,
      customAdminKeyConfigured,
    };
  }

  const trimmedProvided = providedKey.trim();
  if (trimmedProvided.length === 0) {
    return {
      authenticated: false,
      authorized: false,
      isDefaultDevKey: false,
      customAdminKeyConfigured,
    };
  }

  const authenticated = constantTimeSha256Equal(customKey, trimmedProvided);

  return {
    authenticated,
    authorized: authenticated,
    isDefaultDevKey: false,
    customAdminKeyConfigured,
  };
}

function parsePlantRbacTokenRules(rawJson?: string): Array<[string, PlantRbacTokenRule]> {
  const source = rawJson !== undefined ? rawJson : process.env.PLANT_RBAC_TOKENS_JSON;
  if (!source || !source.trim()) return [];
  try {
    const parsed = JSON.parse(source) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return [];
    const entries: Array<[string, PlantRbacTokenRule]> = [];
    for (const [token, ruleRaw] of Object.entries(parsed)) {
      if (!token.trim() || !ruleRaw || typeof ruleRaw !== 'object') continue;
      const obj = ruleRaw as Record<string, unknown>;
      const roleRaw = String(obj.role || '').trim() as PlantRbacRole;
      if (!(roleRaw in PLANT_ROLE_CAPABILITIES)) continue;
      const plantsRaw = Array.isArray(obj.plants)
        ? obj.plants.map((p) => String(p).trim().toLowerCase()).filter(Boolean)
        : [];
      if (plantsRaw.length === 0) continue;
      entries.push([token.trim(), { role: roleRaw, plants: plantsRaw }]);
    }
    return entries;
  } catch {
    return [];
  }
}

/**
 * OP-14 Plant-Level RBAC Enforcement.
 * Accepts either Founder ADMIN_ACCESS_KEY or a configured plant-scoped RBAC token
 * from PLANT_RBAC_TOKENS_JSON via x-plant-token / x-admin-key / Authorization: Bearer.
 */
export function verifyPlantRbacAccess(
  credentials: {
    adminKey?: unknown;
    plantToken?: unknown;
  },
  options: {
    plantId?: string;
    permission: PlantRbacPermission;
    configuredEnvKey?: string;
    configuredPlantTokensJson?: string;
  }
): PlantRbacVerificationResult {
  const adminCheck = verifyAdminKey(credentials.adminKey, {
    configuredEnvKey: options.configuredEnvKey,
  });
  if (adminCheck.authenticated) {
    return {
      authorized: true,
      role: 'founder_admin',
      allowedPlants: ['*'],
      statusCode: 200,
    };
  }

  const providedToken =
    typeof credentials.plantToken === 'string' && credentials.plantToken.trim()
      ? credentials.plantToken.trim()
      : typeof credentials.adminKey === 'string' && credentials.adminKey.trim()
        ? credentials.adminKey.trim()
        : '';

  if (!providedToken) {
    return {
      authorized: false,
      role: null,
      allowedPlants: [],
      statusCode: 401,
      reason: 'Unauthorized: Valid Founder x-admin-key or x-plant-token is required.',
    };
  }

  const tokenRules = parsePlantRbacTokenRules(options.configuredPlantTokensJson);
  let matchedRule: PlantRbacTokenRule | null = null;
  for (const [candidateToken, rule] of tokenRules) {
    if (constantTimeSha256Equal(candidateToken, providedToken)) {
      matchedRule = rule;
      break;
    }
  }

  if (!matchedRule) {
    return {
      authorized: false,
      role: null,
      allowedPlants: [],
      statusCode: 401,
      reason: 'Unauthorized: Invalid or unconfigured plant access credential.',
    };
  }

  const targetPlant = options.plantId?.trim().toLowerCase();
  const hasPlantScope =
    matchedRule.plants.includes('*') ||
    !targetPlant ||
    targetPlant === 'global' ||
    matchedRule.plants.includes(targetPlant);

  if (!hasPlantScope) {
    return {
      authorized: false,
      role: matchedRule.role,
      allowedPlants: matchedRule.plants,
      statusCode: 403,
      reason: `Forbidden: Role '${matchedRule.role}' is not scoped to plant '${targetPlant}'.`,
    };
  }

  if (!PLANT_ROLE_CAPABILITIES[matchedRule.role][options.permission]) {
    return {
      authorized: false,
      role: matchedRule.role,
      allowedPlants: matchedRule.plants,
      statusCode: 403,
      reason: `Forbidden: Role '${matchedRule.role}' lacks '${options.permission}' permission on plant '${targetPlant || 'global'}'.`,
    };
  }

  return {
    authorized: true,
    role: matchedRule.role,
    allowedPlants: matchedRule.plants,
    statusCode: 200,
  };
}
