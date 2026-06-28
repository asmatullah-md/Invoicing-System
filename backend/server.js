import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import connectDB from "./config/db.js";
import { processRecurringInvoicesEngine } from "./controllers/invoiceController.js";
import cron from "node-cron";
import swaggerUi from "swagger-ui-express";
import swaggerSpec from "./config/swagger.js";
import dns from 'dns';
dns.setServers(
  [
    "1.1.1.1",
    "8.8.8.8"
  ]
);
dotenv.config();
connectDB();

const app = express();

app.use(cors());
app.use(express.json());
//for production evry midnight
cron.schedule("0 0 * * *", () => {
  processRecurringInvoicesEngine();
});
//for testing
// cron.schedule("*/10 * * * * *", () => {
//   processRecurringInvoicesEngine();
// });

import userRoutes from "./routes/uerRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import customerRoutes from "./routes/customerRoutes.js";
import itemRoutes from "./routes/itemRoutes.js";
import invoiceRoutes from "./routes/invoiceRoutes.js";
import inventoryRoutes from "./routes/inventoryRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js"

app.use("/api/users", userRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/items", itemRoutes);
app.use("/api/invoices", invoiceRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use('/api/dashboard',dashboardRoutes)
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
console.log("📖 API Docs available at http://localhost:5000/api-docs");

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`server running on port ${PORT}`);
});
