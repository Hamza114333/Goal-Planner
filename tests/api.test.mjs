import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import {
  MAX_PAYLOAD_BYTES,
  handleDataRequest,
  handleHealthRequest,
  handleWidgetRequest,
  validatePlannerPayload,
} from '../api/_lib/planner-api.mjs';
import { computeWidgetSummary } from '../api/_lib/widget-summary.mjs';
import {
  createLocalFileStore,
  createMongoStore,
  extractDbNameFromUri,
  resolveDbName,
} from '../api/_lib/store.mjs';

function makeValidPlannerPayload(overrides = {}) {
  return {
    version: 1,
    year: 2027,
    ownerName: 'Test 2027 Planner',
    books: [],
    prayers: {},
    hifz: [],
    tahajjud: [],
    walks: [],
    dars: [],
    audioBooks: [],
    weight: {
      startKg: 85,
      targetKg: 75,
      logs: [],
    },
    outings: [],
    parentVisits: [],
    skills: [],
    updatedAt: '2027-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function createMockMongoClient({ failPing = false } = {}) {
  const docs = new Map();
  const operations = [];

  return {
    docs,
    operations,
    db(dbName) {
      return {
        async command(cmd) {
          operations.push({ type: 'command', dbName, cmd });
          if (failPing) {
            throw new Error('MongoDB unreachable');
          }
          return { ok: 1 };
        },
        collection(collectionName) {
          return {
            async findOne(filter) {
              operations.push({ type: 'findOne', dbName, collectionName, filter });
              return docs.get(filter._id) || null;
            },
            async updateOne(filter, update, options) {
              operations.push({ type: 'updateOne', dbName, collectionName, filter, update, options });
              const nextDoc = {
                _id: filter._id,
                ...(update.$set || {}),
              };
              docs.set(filter._id, nextDoc);
              return { acknowledged: true, upsertedCount: 1 };
            },
          };
        },
      };
    },
  };
}

test('extractDbNameFromUri and resolveDbName default cleanly to goplanner', () => {
  assert.equal(
    extractDbNameFromUri(
      'mongodb://user:pass@h1:27017,h2:27017/goplanner?ssl=true&replicaSet=rs0&authSource=admin'
    ),
    'goplanner'
  );
  assert.equal(extractDbNameFromUri('mongodb+srv://user:pass@cluster.example.net/customdb?w=majority'), 'customdb');
  assert.equal(extractDbNameFromUri('mongodb://user:pass@localhost:27017'), '');

  assert.equal(
    resolveDbName('mongodb://user:pass@h1:27017/alhrsh?ssl=true', { MONGODB_DB: 'goplanner' }),
    'goplanner'
  );
  assert.equal(resolveDbName('mongodb://user:pass@h1:27017', {}), 'goplanner');
  assert.equal(resolveDbName('mongodb://user:pass@h1:27017/myplanner?ssl=true', {}), 'myplanner');
});

test('validatePlannerPayload accepts valid payload and rejects malformed ones', () => {
  const valid = validatePlannerPayload(makeValidPlannerPayload());
  assert.equal(valid.valid, true);
  assert.equal(valid.value.ownerName, 'Test 2027 Planner');

  assert.equal(validatePlannerPayload(null).valid, false);
  assert.equal(validatePlannerPayload([]).valid, false);

  const badVersion = validatePlannerPayload(makeValidPlannerPayload({ version: 2 }));
  assert.equal(badVersion.valid, false);
  assert.ok(badVersion.details.some((d) => d.includes('version')));

  const badYear = validatePlannerPayload(makeValidPlannerPayload({ year: 1999 }));
  assert.equal(badYear.valid, false);

  const badArrays = validatePlannerPayload(makeValidPlannerPayload({ books: 'not-an-array' }));
  assert.equal(badArrays.valid, false);

  const badWeight = validatePlannerPayload(
    makeValidPlannerPayload({ weight: { startKg: -5, targetKg: 0, logs: 'bad' } })
  );
  assert.equal(badWeight.valid, false);
  assert.ok(badWeight.details.length >= 3);

  const validWithExtras = validatePlannerPayload(
    makeValidPlannerPayload({
      reminder: {
        enabled: true,
        time: '20:30',
        smartByTime: true,
        browserNotifications: false,
        fields: ['prayers', 'hifz', 'books', 'habits', 'weight'],
      },
      pinnedWidgets: ['overall', 'prayers', 'hifz'],
    })
  );
  assert.equal(validWithExtras.valid, true);

  const emptyWidgets = validatePlannerPayload(makeValidPlannerPayload({ pinnedWidgets: [] }));
  assert.equal(emptyWidgets.valid, true);

  const badReminder = validatePlannerPayload(
    makeValidPlannerPayload({
      reminder: {
        enabled: true,
        time: '25:99',
        smartByTime: true,
        browserNotifications: false,
        fields: ['unknown'],
      },
    })
  );
  assert.equal(badReminder.valid, false);
  assert.ok(badReminder.details.some((d) => d.includes('reminder.time')));
  assert.ok(badReminder.details.some((d) => d.includes('reminder.fields')));

  const badWidgets = validatePlannerPayload(
    makeValidPlannerPayload({ pinnedWidgets: ['overall', 'not_real'] })
  );
  assert.equal(badWidgets.valid, false);
  assert.ok(badWidgets.details.some((d) => d.includes('pinnedWidgets')));
});

test('health endpoint handles unconfigured, healthy MongoDB, degraded MongoDB, and invalid methods', async () => {
  const unconfiguredRes = await handleHealthRequest(new Request('http://localhost/api/health'), {
    env: {},
    allowLocalDiskFallback: false,
  });
  assert.equal(unconfiguredRes.status, 200);
  const unconfiguredJson = await unconfiguredRes.json();
  assert.equal(unconfiguredJson.status, 'needs_database');
  assert.equal(unconfiguredJson.storage, 'unconfigured');
  assert.equal(unconfiguredJson.database.configured, false);

  const mockClient = createMockMongoClient();
  const mongoStore = createMongoStore({
    clientProvider: async () => mockClient,
    dbName: 'goplanner',
  });
  const okRes = await handleHealthRequest(new Request('http://localhost/api/health'), {
    env: { API_ACCESS_TOKEN: 'secret-token' },
    store: mongoStore,
  });
  assert.equal(okRes.status, 200);
  const okJson = await okRes.json();
  assert.equal(okJson.status, 'healthy');
  assert.equal(okJson.storage, 'mongodb');
  assert.equal(okJson.database.connected, true);
  assert.equal(okJson.database.name, 'goplanner');
  assert.equal(okJson.authRequired, true);
  assert.equal(typeof okJson.database.latencyMs, 'number');

  const failingStore = createMongoStore({
    clientProvider: async () => createMockMongoClient({ failPing: true }),
    dbName: 'goplanner',
  });
  const degradedRes = await handleHealthRequest(new Request('http://localhost/api/health'), {
    env: {},
    store: failingStore,
  });
  assert.equal(degradedRes.status, 503);
  const degradedJson = await degradedRes.json();
  assert.equal(degradedJson.ok, false);
  assert.equal(degradedJson.status, 'degraded');
  assert.equal(degradedJson.database.connected, false);

  const badMethod = await handleHealthRequest(new Request('http://localhost/api/health', { method: 'POST' }), {
    env: {},
    store: mongoStore,
  });
  assert.equal(badMethod.status, 405);
  assert.equal(badMethod.headers.get('allow'), 'GET, HEAD');
});

test('data endpoint supports MongoDB CRUD, validation, size caps, methods, and auth', async () => {
  const mockClient = createMockMongoClient();
  const store = createMongoStore({
    clientProvider: async () => mockClient,
    dbName: 'goplanner',
    collectionName: 'planner_documents',
    docId: 'default',
  });

  // Unconfigured returns 503
  const unconfigured = await handleDataRequest(new Request('http://localhost/api/data'), {
    env: {},
    allowLocalDiskFallback: false,
  });
  assert.equal(unconfigured.status, 503);

  // Empty read
  const emptyRes = await handleDataRequest(new Request('http://localhost/api/data'), { env: {}, store });
  assert.equal(emptyRes.status, 200);
  const emptyJson = await emptyRes.json();
  assert.equal(emptyJson.exists, false);
  assert.equal(emptyJson.data, null);
  assert.equal(emptyJson.storage, 'mongodb');

  // POST valid payload
  const payload = makeValidPlannerPayload({
    ownerName: 'Hamza 2027',
    books: [{ id: 'b1', month: 1, title: 'Sample', author: 'Author', totalPages: 200, color: '#0F6E56', logs: [] }],
  });
  const postRes = await handleDataRequest(
    new Request('http://localhost/api/data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
    { env: {}, store }
  );
  assert.equal(postRes.status, 200);
  const postJson = await postRes.json();
  assert.equal(postJson.ok, true);
  assert.equal(postJson.storage, 'mongodb');

  // Verify MongoDB upsert operation targeted goplanner.planner_documents
  const upsertOp = mockClient.operations.find((op) => op.type === 'updateOne');
  assert.equal(upsertOp.dbName, 'goplanner');
  assert.equal(upsertOp.collectionName, 'planner_documents');
  assert.equal(upsertOp.filter._id, 'default');
  assert.equal(upsertOp.options.upsert, true);

  // GET round-trip
  const readRes = await handleDataRequest(new Request('http://localhost/api/data'), { env: {}, store });
  assert.equal(readRes.status, 200);
  const readJson = await readRes.json();
  assert.equal(readJson.exists, true);
  assert.equal(readJson.data.ownerName, 'Hamza 2027');
  assert.equal(readJson.data.books.length, 1);

  // PUT update
  const putRes = await handleDataRequest(
    new Request('http://localhost/api/data', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(makeValidPlannerPayload({ ownerName: 'Updated via PUT' })),
    }),
    { env: {}, store }
  );
  assert.equal(putRes.status, 200);

  // Invalid JSON
  const badJsonRes = await handleDataRequest(
    new Request('http://localhost/api/data', { method: 'POST', body: '{bad json' }),
    { env: {}, store }
  );
  assert.equal(badJsonRes.status, 400);

  // Invalid schema
  const badSchemaRes = await handleDataRequest(
    new Request('http://localhost/api/data', {
      method: 'POST',
      body: JSON.stringify({ version: 99 }),
    }),
    { env: {}, store }
  );
  assert.equal(badSchemaRes.status, 400);
  const badSchemaJson = await badSchemaRes.json();
  assert.ok(Array.isArray(badSchemaJson.details));

  // Oversized payload
  const bigRes = await handleDataRequest(
    new Request('http://localhost/api/data', {
      method: 'POST',
      headers: { 'Content-Length': String(MAX_PAYLOAD_BYTES + 10) },
      body: '{}',
    }),
    { env: {}, store }
  );
  assert.equal(bigRes.status, 413);

  // Unsupported method
  const deleteRes = await handleDataRequest(new Request('http://localhost/api/data', { method: 'DELETE' }), {
    env: {},
    store,
  });
  assert.equal(deleteRes.status, 405);
  assert.equal(deleteRes.headers.get('allow'), 'GET, POST, PUT');

  // Optional API_ACCESS_TOKEN enforcement
  const authEnv = { API_ACCESS_TOKEN: 'my-super-secret' };
  const unauthRes = await handleDataRequest(new Request('http://localhost/api/data'), { env: authEnv, store });
  assert.equal(unauthRes.status, 401);

  const wrongTokenRes = await handleDataRequest(
    new Request('http://localhost/api/data', {
      headers: { Authorization: 'Bearer wrong' },
    }),
    { env: authEnv, store }
  );
  assert.equal(wrongTokenRes.status, 401);

  const bearerOkRes = await handleDataRequest(
    new Request('http://localhost/api/data', {
      headers: { Authorization: 'Bearer my-super-secret' },
    }),
    { env: authEnv, store }
  );
  assert.equal(bearerOkRes.status, 200);

  const headerOkRes = await handleDataRequest(
    new Request('http://localhost/api/data', {
      headers: { 'x-planner-token': 'my-super-secret' },
    }),
    { env: authEnv, store }
  );
  assert.equal(headerOkRes.status, 200);
});

test('widget summary endpoint computes accurate metrics and enforces auth', async () => {
  const sample = makeValidPlannerPayload({
    ownerName: 'Hamza 2027',
    books: [
      {
        id: 'b1',
        month: 1,
        title: 'Book 1',
        author: 'A',
        totalPages: 200,
        color: '#0F6E56',
        logs: [{ id: 'l1', date: '2027-01-05', pagesAdded: 200 }],
      },
    ],
    prayers: {
      '2027-01-01': { fajr: 'jamaah', dhuhr: 'prayed', asr: 'jamaah', maghrib: 'prayed', isha: 'jamaah' },
    },
    hifz: [
      {
        id: 'h1',
        slot: 1,
        paraNumber: 30,
        title: 'Amma',
        pages: Array(18).fill('memorized'),
        notes: '',
      },
    ],
    weight: {
      startKg: 85,
      targetKg: 75,
      logs: [{ id: 'w1', date: '2027-01-10', weightKg: 80 }],
    },
    tahajjud: [{ id: 't1', date: '2027-01-01' }],
    walks: [{ id: 'wk1', date: '2027-01-01' }],
    dars: [{ id: 'd1', date: '2027-01-02' }],
  });

  const computed = computeWidgetSummary(sample, new Date('2027-01-01T10:00:00Z'));
  assert.equal(computed.booksCompleted, 1);
  assert.equal(computed.pagesRead, 200);
  assert.equal(computed.prayersPercent, 100);
  assert.equal(computed.jamaahCount, 3);
  assert.equal(computed.hifzPages, 18);
  assert.equal(computed.hifzPercent, 10);
  assert.equal(computed.weightCurrentKg, 80);
  assert.equal(computed.weightPercent, 50);
  assert.equal(computed.tahajjudNights, 1);
  assert.equal(computed.walkDays, 1);
  assert.equal(computed.darsSessions, 1);

  const mockClient = createMockMongoClient();
  const store = createMongoStore({
    clientProvider: async () => mockClient,
    dbName: 'goplanner',
  });
  await store.write(sample);

  const res = await handleWidgetRequest(new Request('http://localhost/api/widget'), { env: {}, store });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.ok, true);
  assert.equal(body.exists, true);
  assert.equal(body.summary.booksCompleted, 1);

  const unauth = await handleWidgetRequest(new Request('http://localhost/api/widget'), {
    env: { API_ACCESS_TOKEN: 'secret-xyz' },
    store,
  });
  assert.equal(unauth.status, 401);

  const badMethod = await handleWidgetRequest(
    new Request('http://localhost/api/widget', { method: 'POST' }),
    { env: {}, store }
  );
  assert.equal(badMethod.status, 405);
});

test('local file store persists atomically in isolated temp directory', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'goal-planner-store-'));
  try {
    const dataFile = path.join(tmpDir, 'planner-2027.json');
    const store = createLocalFileStore({ dataFile });

    const initial = await store.read();
    assert.equal(initial.exists, false);

    const payload = makeValidPlannerPayload({ ownerName: 'Local Disk Test' });
    const saved = await store.write(payload);
    assert.equal(saved.ok, true);

    const loaded = await store.read();
    assert.equal(loaded.exists, true);
    assert.equal(loaded.data.ownerName, 'Local Disk Test');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('spawned server.mjs serves API, PWA manifest, service worker, and SPA fallback', async () => {
  const tmpDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'goal-planner-srv-data-'));
  const tmpDistDir = fs.mkdtempSync(path.join(os.tmpdir(), 'goal-planner-srv-dist-'));
  fs.writeFileSync(path.join(tmpDistDir, 'index.html'), '<!doctype html><html><body>Goal Planner</body></html>');
  fs.writeFileSync(
    path.join(tmpDistDir, 'manifest.webmanifest'),
    JSON.stringify({ name: 'Goal Planner', display: 'standalone' })
  );
  fs.writeFileSync(path.join(tmpDistDir, 'sw.js'), '// sw');

  const child = spawn(process.execPath, [path.resolve('server.mjs')], {
    env: {
      ...process.env,
      PORT: '0',
      HOST: '127.0.0.1',
      DATA_DIR: tmpDataDir,
      DIST_DIR: tmpDistDir,
      MONGODB_URI: '',
      API_ACCESS_TOKEN: '',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  try {
    const baseUrl = await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('server.mjs startup timed out')), 5000);
      let stdout = '';
      child.stdout.on('data', (chunk) => {
        stdout += chunk.toString();
        const match = stdout.match(/http:\/\/127\.0\.0\.1:(\d+)/);
        if (match) {
          clearTimeout(timeout);
          resolve(`http://127.0.0.1:${match[1]}`);
        }
      });
      child.on('exit', (code) => {
        clearTimeout(timeout);
        reject(new Error(`server.mjs exited early with code ${code}`));
      });
    });

    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = await healthRes.json();
    assert.equal(healthJson.storage, 'disk');
    assert.equal(healthJson.status, 'healthy');

    const emptyRes = await fetch(`${baseUrl}/api/data`);
    assert.equal(emptyRes.status, 200);
    assert.equal((await emptyRes.json()).exists, false);

    const saveRes = await fetch(`${baseUrl}/api/data`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(makeValidPlannerPayload({ ownerName: 'HTTP E2E Test' })),
    });
    assert.equal(saveRes.status, 200);

    const loadedRes = await fetch(`${baseUrl}/api/data`);
    const loadedJson = await loadedRes.json();
    assert.equal(loadedJson.exists, true);
    assert.equal(loadedJson.data.ownerName, 'HTTP E2E Test');

    const manifestRes = await fetch(`${baseUrl}/manifest.webmanifest`);
    assert.equal(manifestRes.status, 200);
    assert.match(manifestRes.headers.get('content-type') || '', /application\/manifest\+json/);

    const swRes = await fetch(`${baseUrl}/sw.js`);
    assert.equal(swRes.status, 200);
    assert.match(swRes.headers.get('cache-control') || '', /no-cache/);

    const spaRes = await fetch(`${baseUrl}/dashboard`);
    assert.equal(spaRes.status, 200);
    assert.match(await spaRes.text(), /Goal Planner/);

    const widgetRes = await fetch(`${baseUrl}/api/widget`);
    assert.equal(widgetRes.status, 200);
    const widgetJson = await widgetRes.json();
    assert.equal(widgetJson.ok, true);
    assert.equal(widgetJson.summary.hifzTotal, 180);
    assert.equal(widgetJson.summary.booksTotal, 12);
  } finally {
    child.kill();
    await new Promise((resolve) => child.once('exit', resolve));
    fs.rmSync(tmpDataDir, { recursive: true, force: true });
    fs.rmSync(tmpDistDir, { recursive: true, force: true });
  }
});
