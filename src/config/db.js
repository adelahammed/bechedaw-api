import "dotenv/config";
import { MongoClient } from "mongodb";

const uri =
  process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017/bechedaw";

export const client = new MongoClient(uri);

export async function connectToMongoDB() {
  try {
    await client.connect();
    console.log("Connected to MongoDB!");
    return client;
  } catch (err) {
    console.error("Failed to connect to MongoDB", err);
    throw err;
  }
}

export const db = client.db("bechedawDB");

export async function disconnectFromMongoDB() {
  await client.close();
}
