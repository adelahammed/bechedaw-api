import app from "./app.js";
import { connectToMongoDB } from "./config/db.js";

const port = Number(process.env.PORT ?? 5000);

await connectToMongoDB();

app.listen(port, () => {
  console.log(`API listening on http://localhost:${port}`);
});
