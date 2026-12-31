import fs from 'node:fs';
import path from 'node:path';
import { MongoClient } from 'mongodb';
import { attachDatabasePool } from '@vercel/functions';

export const DEFAULT_DB_NAME = 'goplanner';
export const DEFAULT_COLLECTION_NAME = 'planner_documents';
export const DEFAULT_PLANNER_ID = 'default';

let cachedClient = null;
let cachedClientUri = '';
let cachedConnectPromise = null;

export class StorageNotConfiguredError extends Error {
  constructor(
    message = 'External database is not configured. Set MONGODB_URI to your MongoDB connection string.'
  ) {
    super(message);
    this.name = 'StorageNotConfiguredError';
    this.code = 'STORAGE_NOT_CONFIGURED';
  }
}

export function resolveMongoUri(env = process.env) {
  return (env.MONGODB_URI || '').trim();
}

export function extractDbNameFromUri(uri) {
  if (!uri) return '';
  // Works for mongodb://host1,host2/dbname?opts and mongodb+srv://host/dbname?opts
  const afterScheme = uri.replace(/^mongodb(\+srv)?:\/\//i, '');
  const slashIndex = afterScheme.indexOf('/');
  if (slashIndex === -1) return '';
  const pathPart = afterScheme.slice(slashIndex + 1).split('?')[0].trim();
  return decodeURIComponent(pathPart);
}

export function resolveDbName(uri, env = process.env) {
  const explicit = (env.MONGODB_DB || '').trim();
  if (explicit) return explicit;
  const fromUri = extractDbNameFromUri(uri);
  if (fromUri) return fromUri;
  return DEFAULT_DB_NAME;
}

export function resolveCollectionName(env = process.env) {
  const name = (env.MONGODB_COLLECTION || DEFAULT_COLLECTION_NAME).trim();
  return name || DEFAULT_COLLECTION_NAME;
}

export function resolveDocId(env = process.env) {
  const id = (env.PLANNER_DOC_ID || DEFAULT_PLANNER_ID).trim();
  return id || DEFAULT_PLANNER_ID;
}

export async function getOrCreateMongoClient(env = process.env) {
  const uri = resolveMongoUri(env);
  if (!uri) {
    throw new StorageNotConfiguredError();
  }

  if (cachedClient && cachedClientUri === uri) {
    if (cachedConnectPromise) {
      await cachedConnectPromise;
    }
    return cachedClient;
  }

  const client = new MongoClient(uri, {
    maxPoolSize: Number(env.MONGODB_MAX_POOL_SIZE || 5),
    serverSelectionTimeoutMS: 10_000,
    connectTimeoutMS: 10_000,
  });

  if (env.VERCEL || env.VERCEL_ENV) {
    try {
      attachDatabasePool(client);
    } catch {
      // Safe fallback when invoked outside Vercel Fluid compute runtime
    }
  }

  cachedClient = client;
  cachedClientUri = uri;
  cachedConnectPromise = client.connect().catch((err) => {
    if (cachedClient === client) {
      cachedClient = null;
      cachedClientUri = '';
      cachedConnectPromise = null;
    }
    throw err;
  });

  await cachedConnectPromise;
  return client;
}

export async function closeCachedMongoClient() {
  if (cachedClient) {
    const toClose = cachedClient;
    cachedClient = null;
    cachedClientUri = '';
    cachedConnectPromise = null;
    await toClose.close();
  }
}

export function createMongoStore({
  clientProvider,
  dbName = DEFAULT_DB_NAME,
  collectionName = DEFAULT_COLLECTION_NAME,
  docId = DEFAULT_PLANNER_ID,
}) {
  async function getCollection() {
    const client = await clientProvider();
    return client.db(dbName).collection(collectionName);
  }

  return {
    type: 'mongodb',
    databaseName: dbName,
    collectionName,

    async ping() {
      const start = Date.now();
      const client = await clientProvider();
      await client.db(dbName).command({ ping: 1 });
      return {
        ok: true,
        latencyMs: Date.now() - start,
        database: dbName,
      };
    },

    async read() {
      const collection = await getCollection();
      const doc = await collection.findOne({ _id: docId });
      if (!doc || !doc.payload) {
        return { exists: false, data: null, updatedAt: null };
      }
      const updatedAt =
        doc.updatedAt instanceof Date
          ? doc.updatedAt.toISOString()
          : typeof doc.updatedAt === 'string'
          ? doc.updatedAt
          : null;
      return {
        exists: true,
        data: doc.payload,
        updatedAt,
      };
    },

    async write(data) {
      const collection = await getCollection();
      const savedAt = typeof data.updatedAt === 'string' ? data.updatedAt : new Date().toISOString();
      const payload = { ...data, updatedAt: savedAt };
      await collection.updateOne(
        { _id: docId },
        {
          $set: {
            version: Number(data.version) || 1,
            payload,
            updatedAt: savedAt,
          },
        },
        { upsert: true }
      );
      return { ok: true, savedAt };
    },
  };
}

export function createLocalFileStore({ dataFile }) {
  const dataDir = path.dirname(dataFile);

  function ensureDataDir() {
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
  }

  return {
    type: 'disk',

    async ping() {
      ensureDataDir();
      return { ok: true, latencyMs: 0 };
    },

    async read() {
      if (!fs.existsSync(dataFile)) {
        return { exists: false, data: null, updatedAt: null };
      }
      const raw = fs.readFileSync(dataFile, 'utf-8');
      const parsed = JSON.parse(raw);
      return {
        exists: true,
        data: parsed,
        updatedAt: typeof parsed?.updatedAt === 'string' ? parsed.updatedAt : null,
      };
    },

    async write(data) {
      ensureDataDir();
      const savedAt = typeof data.updatedAt === 'string' ? data.updatedAt : new Date().toISOString();
      const payload = { ...data, updatedAt: savedAt };
      const tmpFile = `${dataFile}.${process.pid}.${Date.now()}.tmp`;
      fs.writeFileSync(tmpFile, JSON.stringify(payload, null, 2), 'utf-8');
      fs.renameSync(tmpFile, dataFile);
      return { ok: true, savedAt };
    },
  };
}

export function createUnconfiguredStore() {
  return {
    type: 'unconfigured',
    async ping() {
      return { ok: false, latencyMs: null };
    },
    async read() {
      throw new StorageNotConfiguredError();
    },
    async write() {
      throw new StorageNotConfiguredError();
    },
  };
}

export function resolveStore({
  env = process.env,
  dataFile,
  allowLocalDiskFallback = false,
  mongoClient,
} = {}) {
  const docId = resolveDocId(env);
  const collectionName = resolveCollectionName(env);
  const uri = resolveMongoUri(env);
  const dbName = resolveDbName(uri, env);

  if (mongoClient) {
    return createMongoStore({
      clientProvider: async () => mongoClient,
      dbName,
      collectionName,
      docId,
    });
  }

  if (uri) {
    return createMongoStore({
      clientProvider: () => getOrCreateMongoClient(env),
      dbName,
      collectionName,
      docId,
    });
  }

  if (allowLocalDiskFallback && dataFile) {
    return createLocalFileStore({ dataFile });
  }

  return createUnconfiguredStore();
}
