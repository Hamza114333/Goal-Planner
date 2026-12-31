import crypto from 'node:crypto';
import { StorageNotConfiguredError, resolveStore } from './store.mjs';
import { computeWidgetSummary } from './widget-summary.mjs';

export const MAX_PAYLOAD_BYTES = 4 * 1024 * 1024; // 4 MB (under Vercel 4.5 MB limit)

const REQUIRED_ARRAY_FIELDS = [
  'books',
  'hifz',
  'tahajjud',
  'walks',
  'dars',
  'audioBooks',
  'outings',
  'parentVisits',
  'skills',
];

const VALID_REMINDER_FIELDS = new Set(['prayers', 'hifz', 'books', 'habits', 'weight']);
const VALID_WIDGET_KEYS = new Set([
  'overall',
  'prayers',
  'hifz',
  'books',
  'habits',
  'audio',
  'weight',
  'family',
  'skills',
]);
const TIME_HHMM_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function sha256(value) {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

export function jsonResponse(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders,
    },
  });
}

export function checkAuthorization(request, env = process.env) {
  const expected = (env.API_ACCESS_TOKEN || '').trim();
  if (!expected) {
    return { authorized: true, authRequired: false };
  }

  const authHeader = request.headers.get('authorization') || '';
  const bearerMatch = authHeader.match(/^Bearer\s+(.+)$/i);
  const provided = (bearerMatch?.[1] || request.headers.get('x-planner-token') || '').trim();

  if (!provided) {
    return { authorized: false, authRequired: true };
  }

  const authorized = crypto.timingSafeEqual(sha256(provided), sha256(expected));
  return { authorized, authRequired: true };
}

export function validatePlannerPayload(raw) {
  const details = [];

  if (!isPlainObject(raw)) {
    return { valid: false, error: 'Payload must be a JSON object', details: ['root must be an object'] };
  }

  if (raw.version !== 1) {
    details.push('version must equal 1');
  }

  if (typeof raw.year !== 'number' || !Number.isInteger(raw.year) || raw.year < 2020 || raw.year > 2100) {
    details.push('year must be an integer between 2020 and 2100');
  }

  if (typeof raw.ownerName !== 'string' || raw.ownerName.length > 120) {
    details.push('ownerName must be a string up to 120 characters');
  }

  if (!isPlainObject(raw.prayers)) {
    details.push('prayers must be an object');
  }

  for (const field of REQUIRED_ARRAY_FIELDS) {
    if (!Array.isArray(raw[field])) {
      details.push(`${field} must be an array`);
    }
  }

  if (!isPlainObject(raw.weight)) {
    details.push('weight must be an object');
  } else {
    const { startKg, targetKg, logs } = raw.weight;
    if (
      startKg !== null &&
      (typeof startKg !== 'number' || !Number.isFinite(startKg) || startKg <= 0 || startKg > 500)
    ) {
      details.push('weight.startKg must be null or a number between 0 and 500');
    }
    if (typeof targetKg !== 'number' || !Number.isFinite(targetKg) || targetKg <= 0 || targetKg > 500) {
      details.push('weight.targetKg must be a number between 0 and 500');
    }
    if (!Array.isArray(logs)) {
      details.push('weight.logs must be an array');
    }
  }

  if (raw.reminder !== undefined) {
    if (!isPlainObject(raw.reminder)) {
      details.push('reminder must be an object when provided');
    } else {
      const rem = raw.reminder;
      if (typeof rem.enabled !== 'boolean') {
        details.push('reminder.enabled must be a boolean');
      }
      if (typeof rem.time !== 'string' || !TIME_HHMM_RE.test(rem.time)) {
        details.push('reminder.time must be a valid HH:MM 24-hour string');
      }
      if (typeof rem.smartByTime !== 'boolean') {
        details.push('reminder.smartByTime must be a boolean');
      }
      if (typeof rem.browserNotifications !== 'boolean') {
        details.push('reminder.browserNotifications must be a boolean');
      }
      if (
        !Array.isArray(rem.fields) ||
        rem.fields.length === 0 ||
        !rem.fields.every((f) => typeof f === 'string' && VALID_REMINDER_FIELDS.has(f))
      ) {
        details.push('reminder.fields must be a non-empty array of valid reminder step keys');
      }
    }
  }

  if (raw.pinnedWidgets !== undefined) {
    if (
      !Array.isArray(raw.pinnedWidgets) ||
      !raw.pinnedWidgets.every((k) => typeof k === 'string' && VALID_WIDGET_KEYS.has(k))
    ) {
      details.push('pinnedWidgets must be an array of valid widget keys when provided');
    }
  }

  if (raw.updatedAt !== undefined && typeof raw.updatedAt !== 'string') {
    details.push('updatedAt must be a string when provided');
  }

  if (details.length > 0) {
    return {
      valid: false,
      error: 'Invalid planner payload',
      details,
    };
  }

  return {
    valid: true,
    value: {
      ...raw,
      ownerName: raw.ownerName.trim() || 'My 2027 Planner',
      updatedAt: new Date().toISOString(),
    },
  };
}

export async function handleHealthRequest(request, options = {}) {
  const method = request.method.toUpperCase();
  if (method !== 'GET' && method !== 'HEAD') {
    return jsonResponse({ ok: false, error: 'Method Not Allowed' }, 405, { Allow: 'GET, HEAD' });
  }

  const env = options.env || process.env;
  const authRequired = Boolean((env.API_ACCESS_TOKEN || '').trim());
  const store = options.store || resolveStore(options);
  const timestamp = new Date().toISOString();

  if (store.type === 'mongodb') {
    try {
      const ping = await store.ping();
      const body = {
        ok: true,
        status: 'healthy',
        service: 'goal-planner-api',
        storage: 'mongodb',
        database: {
          configured: true,
          connected: true,
          name: ping.database || store.databaseName || 'goplanner',
          latencyMs: ping.latencyMs,
        },
        authRequired,
        timestamp,
      };
      return method === 'HEAD'
        ? new Response(null, { status: 200, headers: { 'Cache-Control': 'no-store' } })
        : jsonResponse(body, 200);
    } catch (err) {
      console.error('Health check MongoDB ping failed:', err?.code || err?.name || err?.message || err);
      const body = {
        ok: false,
        status: 'degraded',
        service: 'goal-planner-api',
        storage: 'mongodb',
        database: {
          configured: true,
          connected: false,
          name: store.databaseName || 'goplanner',
          error: 'Could not connect to external MongoDB database',
        },
        authRequired,
        timestamp,
      };
      return method === 'HEAD'
        ? new Response(null, { status: 503, headers: { 'Cache-Control': 'no-store' } })
        : jsonResponse(body, 503);
    }
  }

  if (store.type === 'disk') {
    const body = {
      ok: true,
      status: 'healthy',
      service: 'goal-planner-api',
      storage: 'disk',
      database: {
        configured: false,
        connected: false,
      },
      authRequired,
      timestamp,
    };
    return method === 'HEAD'
      ? new Response(null, { status: 200, headers: { 'Cache-Control': 'no-store' } })
      : jsonResponse(body, 200);
  }

  const body = {
    ok: true,
    status: 'needs_database',
    service: 'goal-planner-api',
    storage: 'unconfigured',
    database: {
      configured: false,
      connected: false,
      message: 'Set MONGODB_URI to your external MongoDB connection string.',
    },
    authRequired,
    timestamp,
  };
  return method === 'HEAD'
    ? new Response(null, { status: 200, headers: { 'Cache-Control': 'no-store' } })
    : jsonResponse(body, 200);
}

export async function handleDataRequest(request, options = {}) {
  const method = request.method.toUpperCase();
  const env = options.env || process.env;

  if (method !== 'GET' && method !== 'POST' && method !== 'PUT') {
    return jsonResponse({ ok: false, error: 'Method Not Allowed' }, 405, {
      Allow: 'GET, POST, PUT',
    });
  }

  const auth = checkAuthorization(request, env);
  if (!auth.authorized) {
    return jsonResponse(
      {
        ok: false,
        error: 'Unauthorized: valid API access token required',
        code: 'AUTH_REQUIRED',
      },
      401
    );
  }

  const store = options.store || resolveStore(options);

  if (method === 'GET') {
    if (store.type === 'unconfigured') {
      return jsonResponse(
        {
          ok: false,
          error: 'External database is not configured. Set MONGODB_URI in your environment variables.',
          code: 'STORAGE_NOT_CONFIGURED',
          storage: 'unconfigured',
        },
        503
      );
    }

    try {
      const result = await store.read();
      return jsonResponse(
        {
          exists: result.exists,
          data: result.data,
          updatedAt: result.updatedAt,
          storage: store.type,
        },
        200
      );
    } catch (err) {
      if (err instanceof StorageNotConfiguredError) {
        return jsonResponse(
          { ok: false, error: err.message, code: err.code, storage: 'unconfigured' },
          503
        );
      }
      console.error('Failed to read planner data:', err?.code || err?.message || err);
      return jsonResponse({ ok: false, error: 'Failed to read planner data' }, 500);
    }
  }

  // POST / PUT
  const declaredLength = Number(request.headers.get('content-length') || 0);
  if (declaredLength > MAX_PAYLOAD_BYTES) {
    return jsonResponse(
      { ok: false, error: `Payload exceeds maximum size of ${MAX_PAYLOAD_BYTES} bytes` },
      413
    );
  }

  let rawText = '';
  try {
    rawText = await request.text();
  } catch {
    return jsonResponse({ ok: false, error: 'Failed to read request body' }, 400);
  }

  if (Buffer.byteLength(rawText, 'utf8') > MAX_PAYLOAD_BYTES) {
    return jsonResponse(
      { ok: false, error: `Payload exceeds maximum size of ${MAX_PAYLOAD_BYTES} bytes` },
      413
    );
  }

  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return jsonResponse({ ok: false, error: 'Invalid JSON payload' }, 400);
  }

  const validation = validatePlannerPayload(parsed);
  if (!validation.valid) {
    return jsonResponse(
      {
        ok: false,
        error: validation.error,
        details: validation.details,
      },
      400
    );
  }

  if (store.type === 'unconfigured') {
    return jsonResponse(
      {
        ok: false,
        error: 'External database is not configured. Set DATABASE_URL in your environment variables.',
        code: 'STORAGE_NOT_CONFIGURED',
        storage: 'unconfigured',
      },
      503
    );
  }

  try {
    const saved = await store.write(validation.value);
    return jsonResponse(
      {
        ok: true,
        savedAt: saved.savedAt,
        storage: store.type,
      },
      200
    );
  } catch (err) {
    if (err instanceof StorageNotConfiguredError) {
      return jsonResponse(
        { ok: false, error: err.message, code: err.code, storage: 'unconfigured' },
        503
      );
    }
    console.error('Failed to save planner data:', err?.code || err?.message || err);
    return jsonResponse({ ok: false, error: 'Failed to save planner data' }, 500);
  }
}

export async function handleWidgetRequest(request, options = {}) {
  const method = request.method.toUpperCase();
  if (method !== 'GET' && method !== 'HEAD') {
    return jsonResponse({ ok: false, error: 'Method Not Allowed' }, 405, { Allow: 'GET, HEAD' });
  }

  const env = options.env || process.env;
  const auth = checkAuthorization(request, env);
  if (!auth.authorized) {
    return jsonResponse(
      {
        ok: false,
        error: 'Unauthorized: valid API access token required',
        code: 'AUTH_REQUIRED',
      },
      401
    );
  }

  const store = options.store || resolveStore(options);
  if (store.type === 'unconfigured') {
    return jsonResponse(
      {
        ok: false,
        error: 'External database is not configured. Set MONGODB_URI in your environment variables.',
        code: 'STORAGE_NOT_CONFIGURED',
        storage: 'unconfigured',
      },
      503
    );
  }

  try {
    const result = await store.read();
    const summary = computeWidgetSummary(result.exists ? result.data : {});
    if (method === 'HEAD') {
      return new Response(null, { status: 200, headers: { 'Cache-Control': 'no-store' } });
    }
    return jsonResponse(
      {
        ok: true,
        exists: result.exists,
        storage: store.type,
        summary,
      },
      200
    );
  } catch (err) {
    if (err instanceof StorageNotConfiguredError) {
      return jsonResponse(
        { ok: false, error: err.message, code: err.code, storage: 'unconfigured' },
        503
      );
    }
    console.error('Failed to read widget summary:', err?.code || err?.message || err);
    return jsonResponse({ ok: false, error: 'Failed to read widget summary' }, 500);
  }
}

export async function nodeRequestToWebRequest(req, origin = 'http://localhost') {
  const method = (req.method || 'GET').toUpperCase();
  const url = new URL(req.url || '/', origin);
  const headers = new Headers();

  for (const [key, value] of Object.entries(req.headers || {})) {
    if (value === undefined) continue;
    if (Array.isArray(value)) {
      for (const item of value) headers.append(key, item);
    } else {
      headers.set(key, value);
    }
  }

  if (method === 'GET' || method === 'HEAD') {
    return new Request(url, { method, headers });
  }

  const chunks = [];
  let totalBytes = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += buf.length;
    if (totalBytes > MAX_PAYLOAD_BYTES + 1024) {
      const err = new Error('Payload too large');
      err.code = 'PAYLOAD_TOO_LARGE';
      throw err;
    }
    chunks.push(buf);
  }

  return new Request(url, {
    method,
    headers,
    body: Buffer.concat(chunks),
  });
}

export async function sendWebResponseToNode(res, webResponse) {
  res.statusCode = webResponse.status;
  webResponse.headers.forEach((value, key) => {
    res.setHeader(key, value);
  });
  if (webResponse.body === null) {
    res.end();
    return;
  }
  const buf = Buffer.from(await webResponse.arrayBuffer());
  res.end(buf);
}
