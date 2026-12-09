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

// Fix the specific missing-slash typo from the Render log.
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
  // Reuse an existing connection.
  if (
    cached.conn &&
    mongoose.connection.readyState === 1
  ) {
    return cached.conn;
  }

  // Require an environment variable in production.
  const rawUri = process.env.MONGODB_URI;

  if (!rawUri && process.env.NODE_ENV === "production") {
    throw new Error(
      "MONGODB_URI is missing in production environment."
    );
  }

  const configuredUri = normalizeMongoUri(
    rawUri || "mongodb://127.0.0.1:27017/khojx"
  );

  if (!configuredUri.startsWith("mongodb://") &&
      !configuredUri.startsWith("mongodb+srv://")) {
    throw new Error("Invalid MongoDB connection URI.");
  }

  if (rawUri && configuredUri !== rawUri) {
    console.warn(
      "MongoDB URI corrected: missing slash before /khojx."
    );
  }

  // Reuse an ongoing connection attempt.
  if (!cached.promise) {
    cached.promise = (async () => {
      try {
        console.log("Connecting to MongoDB...");

        const conn = await mongoose.connect(
          configuredUri,
          {
            bufferCommands: false,
            serverSelectionTimeoutMS: 10000,
            connectTimeoutMS: 10000,
          }
        );

        console.log("MongoDB connected successfully.");

        return conn;
      } catch (primaryError) {
        console.error(
          "MongoDB connection failed:",
          primaryError
        );

        // Memory fallback is only for local development.
        if (
          process.env.NODE_ENV !== "production" &&
          isLocalMongoUri(configuredUri)
        ) {
          console.warn(
            "Trying MongoDB Memory Server for local development..."
          );

          if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect().catch(() => {});
          }

          const memoryUri = await getFallbackMemoryUri();

          const conn = await mongoose.connect(memoryUri, {
            bufferCommands: false,
            serverSelectionTimeoutMS: 10000,
          });

          console.log(
            "MongoDB Memory Server connected."
          );

          return conn;
        }

        throw primaryError;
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