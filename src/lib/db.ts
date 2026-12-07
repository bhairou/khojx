import mongoose from "mongoose";

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
  resolvedUri?: string;
}

declare global {
  var _khojxMongoose: MongooseCache | undefined;
  var _khojxMemoryServer: { getUri: () => string } | undefined;
}

const cached: MongooseCache = global._khojxMongoose ?? {
  conn: null,
  promise: null,
};

if (!global._khojxMongoose) {
  global._khojxMongoose = cached;
}

function isLocalMongoUri(uri: string): boolean {
  return (
    uri.startsWith("mongodb://127.0.0.1") ||
    uri.startsWith("mongodb://localhost")
  );
}

async function getFallbackMemoryUri(): Promise<string> {
  if (global._khojxMemoryServer) {
    return global._khojxMemoryServer.getUri();
  }

  const { MongoMemoryServer } = await import("mongodb-memory-server");
  const server = await MongoMemoryServer.create({
    instance: { dbName: "khojx" },
  });

  global._khojxMemoryServer = server;
  return server.getUri();
}

export async function connectDB(): Promise<typeof mongoose> {
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  const configuredUri =
    process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/khojx";

  if (!cached.promise) {
    cached.promise = (async () => {
      if (cached.resolvedUri) {
        return mongoose.connect(cached.resolvedUri, {
          bufferCommands: false,
          serverSelectionTimeoutMS: 5000,
        });
      }

      try {
        const conn = await mongoose.connect(configuredUri, {
          bufferCommands: false,
          serverSelectionTimeoutMS: 1800,
          connectTimeoutMS: 1800,
        });
        cached.resolvedUri = configuredUri;
        return conn;
      } catch (primaryErr) {
        if (
          process.env.NODE_ENV !== "production" &&
          isLocalMongoUri(configuredUri)
        ) {
          if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect().catch(() => {});
          }
          const memUri = await getFallbackMemoryUri();
          cached.resolvedUri = memUri;
          return mongoose.connect(memUri, {
            bufferCommands: false,
            serverSelectionTimeoutMS: 5000,
          });
        }
        throw primaryErr;
      }
    })();
  }

  try {
    cached.conn = await cached.promise;
  } catch (error) {
    cached.promise = null;
    throw error;
  }

  return cached.conn;
}
