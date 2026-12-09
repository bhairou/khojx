import mongoose from "mongoose";

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  var _khojxMongoose: MongooseCache | undefined;
  var _khojxMemoryServer:
    | { getUri: () => string }
    | undefined;
}

const cached: MongooseCache =
  global._khojxMongoose ?? {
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

function normalizeMongoUri(uri: string): string {
  return uri.replace(
    /\.mongodb\.netkhojx(?=[/?]|$)/,
    ".mongodb.net/khojx"
  );
}

async function getFallbackMemoryUri(): Promise<string> {
  if (global._khojxMemoryServer) {
    return global._khojxMemoryServer.getUri();
  }

  const { MongoMemoryServer } = await import(
    "mongodb-memory-server"
  );

  const server = await MongoMemoryServer.create({
    instance: { dbName: "khojx" },
  });

  global._khojxMemoryServer = server;
  return server.getUri();
}

export async function connectDB(): Promise<typeof mongoose> {
  if (
    cached.conn &&
    mongoose.connection.readyState === 1
  ) {
    return cached.conn;
  }

  const rawUri = process.env.MONGODB_URI;

  if (!rawUri && process.env.NODE_ENV === "production") {
    throw new Error("MONGODB_URI is missing in production.");
  }

  const configuredUri = normalizeMongoUri(
    rawUri || "mongodb://127.0.0.1:27017/khojx"
  );

  if (
    !configuredUri.startsWith("mongodb://") &&
    !configuredUri.startsWith("mongodb+srv://")
  ) {
    throw new Error("Invalid MongoDB connection URI.");
  }

  if (!cached.promise) {
    cached.promise = (async () => {
      try {
        console.log("Connecting to MongoDB database: khojx");

        const conn = await mongoose.connect(configuredUri, {
          dbName: "khojx",
          bufferCommands: false,
          serverSelectionTimeoutMS: 10000,
          connectTimeoutMS: 10000,
        });

        console.log("MongoDB connected successfully to khojx.");
        return conn;
      } catch (error) {
        console.error("MongoDB connection failed:", error);

        if (
          process.env.NODE_ENV !== "production" &&
          isLocalMongoUri(configuredUri)
        ) {
          console.warn("Trying local MongoDB Memory Server...");

          if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect().catch(() => {});
          }

          const memoryUri = await getFallbackMemoryUri();

          const conn = await mongoose.connect(memoryUri, {
            dbName: "khojx",
            bufferCommands: false,
            serverSelectionTimeoutMS: 10000,
          });

          console.log("MongoDB Memory Server connected.");
          return conn;
        }

        throw error;
      }
    })();
  }

  try {
    cached.conn = await cached.promise;
    return cached.conn;
  } catch (error) {
    cached.promise = null;
    cached.conn = null;
    throw error;
  }
}