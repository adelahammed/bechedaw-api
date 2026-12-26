import app from "./app.js";
import { connectToMongoDB } from "./config/db.js";
import { ensureIndexes } from "./config/indexes.js";

const port = Number(process.env.PORT ?? 5000);

await connectToMongoDB();
await ensureIndexes();

app.listen(port, () => {
  console.log(`API listening on http://localhost:${port}`);
});
