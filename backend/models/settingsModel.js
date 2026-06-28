import mongoose from "mongoose";

const settingsSchema = new mongoose.Schema(
  {
    companyName: { type: String, default: "Ultimate Coder PVT LTD" },
    gstin: { type: String, default: "19AAAAA0000A1Z5", uppercase: true },
    address: { type: String, default: "16A, Park Street, Kolkata" },
    state: { type: String, default: "West Bengal" },
    upiVpa: { type: String, default: "mdafnannaushad@okicici" },
  },
  { timestamps: true }
);

const Settings = mongoose.model("Settings", settingsSchema);
export default Settings;