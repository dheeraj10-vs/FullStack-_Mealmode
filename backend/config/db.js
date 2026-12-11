const mongoose = require("mongoose");
const crypto = require("node:crypto");

let connectionPromise;

const connectDB = async () => {
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is not configured");
  }

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (connectionPromise) {
    return connectionPromise;
  }

  try {
    connectionPromise = mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 10000,
      family: 4,
    });

    const conn = await connectionPromise;
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    connectionPromise = undefined;
    const uri = process.env.MONGO_URI || "";
    const credentialsEnd = uri.indexOf("@");
    const pathStart = uri.indexOf("/", credentialsEnd);
    const queryStart = uri.indexOf("?", pathStart);
    const credentials = uri.slice(0, credentialsEnd + 1);
    const hosts = uri
      .slice(credentialsEnd + 1, pathStart)
      .split(",")
      .sort()
      .join(",");
    const path = uri.slice(pathStart, queryStart === -1 ? undefined : queryStart);
    const query = uri.slice(queryStart + 1).split("&").sort().join("&");
    const normalizedUri = `${credentials}${hosts}${path}${query ? `?${query}` : ""}`;
    const uriFingerprint = crypto
      .createHash("sha256")
      .update(normalizedUri)
      .digest("hex")
      .slice(0, 12);
    console.error(
      `MongoDB URI diagnostic: length=${process.env.MONGO_URI?.length || 0}, fingerprint=${uriFingerprint}`
    );
    throw error;
  }
};

module.exports = connectDB;
