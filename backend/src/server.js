import "dotenv/config";
import express from "express";
import cors from "cors";
import { connectDB } from "./config/db.js";
import consentRoutes from "./routes/consentRoutes.js";
import { validateContractDeployment } from "./utils/contract.js";

const app = express();
app.use(cors({ origin: process.env.FRONTEND_ORIGIN?.split(",") ?? true }));
app.use(express.json());
app.get("/", (_req, res) => res.json({ status: "ok", service: "healthcare-consent-api" }));
app.use("/api/consent", consentRoutes);
app.use((err, _req, res, _next) => {
  console.error("Request failed:", err.message);
  res.status(500).json({ error: "Internal server error" });
});

const port = Number(process.env.PORT || 5000);
try {
  await connectDB();
  await validateContractDeployment();
  app.listen(port, () => console.log(`API listening on port ${port}`));
} catch (error) {
  console.error(`Startup failed: ${error.message}`);
  process.exit(1);
}
