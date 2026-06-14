import { useState, useEffect } from "react";
import API from "../api/axiosInstance";
import {
  Plus,
  Trash2,
  Calendar,
  FileText,
  CheckCircle2,
  Mail,
  ShoppingBag,
} from "lucide-react";

export default function Invoices() {
  const [customers, setCustomers] = useState([]);
  const [catalogItems, setCatalogItems] = useState([]);

  // Form State Values
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [isRecurring, setIsRecurring] = useState(false);
  const [frequency, setFrequency] = useState("Monthly");

  // 📨 Control Flag: Tracks whether backend triggers Nodemailer dispatch pipelines
  const [sendEmail, setSendEmail] = useState(true);

  // Line Item Grid Allocation Arrays
  const [invoiceItems, setInvoiceItems] = useState([
    {
      productId: "",
      quantity: 1,
      price: 0,
      gstRate: 0,
      taxableAmount: 0,
      gstAmount: 0,
      totalAmount: 0,
    },
  ]);

  // View Control Feedback Banners
  const [formSuccess, setFormSuccess] = useState("");
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const COMPANY_STATE = "West Bengal";

  // Bootstrap dependency lookups
  useEffect(() => {
    const fetchFormParameters = async () => {
      try {
        const [customerRes, itemsRes] = await Promise.all([
          API.get("/customers"),
          API.get("/items"),
        ]);
        setCustomers(Array.isArray(customerRes.data) ? customerRes.data : []);
        setCatalogItems(Array.isArray(itemsRes.data) ? itemsRes.data : []);
      } catch (err) {
        console.error("Error pooling form parameters:", err);
        setFormError(
          "Failed to resolve backdrop configuration parameter drops.",
        );
      }
    };
    fetchFormParameters();
  }, []);

  // Structural dynamic control mutations
  const appendBlankItemLine = () => {
    setInvoiceItems([
      ...invoiceItems,
      {
        productId: "",
        quantity: 1,
        price: 0,
        gstRate: 0,
        taxableAmount: 0,
        gstAmount: 0,
        totalAmount: 0,
      },
    ]);
  };

  const removeLineItem = (indexToRemove) => {
    if (invoiceItems.length === 1) return;
    setInvoiceItems(invoiceItems.filter((_, idx) => idx !== indexToRemove));
  };

  const updateItemLineProperty = (index, field, value) => {
    const updatedLines = [...invoiceItems];

    if (field === "productId") {
      const selection = catalogItems.find((item) => item._id === value);
      if (selection) {
        updatedLines[index].productId = selection._id;
        updatedLines[index].price = selection.price;
        updatedLines[index].gstRate = selection.gstRate;
      } else {
        updatedLines[index].productId = "";
        updatedLines[index].price = 0;
        updatedLines[index].gstRate = 0;
      }
    } else if (field === "quantity") {
      updatedLines[index].quantity = Math.max(1, Number(value));
    }

    // Process line ledger evaluations instantly
    const qty = updatedLines[index].quantity;
    const rate = updatedLines[index].price;
    const gstRate = updatedLines[index].gstRate;

    const taxable = Number((rate * qty).toFixed(2));
    const gstValue = Number((taxable * (gstRate / 100)).toFixed(2));

    updatedLines[index].taxableAmount = taxable;
    updatedLines[index].gstAmount = gstValue;
    updatedLines[index].totalAmount = Number((taxable + gstValue).toFixed(2));

    setInvoiceItems(updatedLines);
  };

  // Compile operational aggregations summary block
  const compileInvoiceSummary = () => {
    const customerProfile = customers.find((c) => c._id === selectedCustomerId);
    const isSameState =
      customerProfile?.billingAddress?.state?.trim().toLowerCase() ===
      COMPANY_STATE.toLowerCase();

    let totalTaxableAmount = 0;
    let totalGST = 0;

    invoiceItems.forEach((line) => {
      totalTaxableAmount += line.taxableAmount;
      totalGST += line.gstAmount;
    });

    const cgst = isSameState ? Number((totalGST / 2).toFixed(2)) : 0;
    const sgst = isSameState ? Number((totalGST / 2).toFixed(2)) : 0;
    const igst = !isSameState ? Number(totalGST.toFixed(2)) : 0;
    const grandTotal = Number((totalTaxableAmount + totalGST).toFixed(2));

    return {
      totalTaxableAmount: Number(totalTaxableAmount.toFixed(2)),
      totalCGST: cgst,
      totalSGST: sgst,
      totalIGST: igst,
      totalGST: Number(totalGST.toFixed(2)),
      grandTotal: grandTotal,
    };
  };

  const currentSummary = compileInvoiceSummary();

  const handleGenerateInvoice = async (e) => {
    e.preventDefault();
    setFormError("");
    setFormSuccess("");

    const targetCustomer = customers.find((c) => c._id === selectedCustomerId);
    if (!targetCustomer)
      return setFormError(
        "Select a core client corporate profile from the dropdown matrix.",
      );
    if (invoiceItems.some((i) => !i.productId))
      return setFormError(
        "Line compilation failed: Ensure all catalog items are populated.",
      );
    if (!dueDate)
      return setFormError("Please select a valid settlement target due date.");

    setIsSubmitting(true);

    const outPayload = {
      customerId: targetCustomer._id,
      dueDate: new Date(dueDate).toISOString(),
      isRecurring: Boolean(isRecurring),

      // 📨 TRANSMIT CHECKBOX VALUE: Instructs backend mail loops to execute or skip
      sendEmailNotification: Boolean(sendEmail),

      itemsInput: invoiceItems.map((i) => ({
        productId: i.productId,
        quantity: i.quantity,
      })),
      customer: {
        customerId: targetCustomer._id,
        name: targetCustomer.name,
        gstin: targetCustomer.gstin.toUpperCase(),
        state: targetCustomer.billingAddress?.state || COMPANY_STATE,
      },
    };

    try {
      await API.post("/invoices", outPayload);
      setFormSuccess(
        sendEmail
          ? "Invoice successfully cataloged and emailed to client!"
          : "Invoice recorded quietly to database indices (Email skipped per request).",
      );

      // Clear form interface metrics back to default definitions
      setSelectedCustomerId("");
      setDueDate("");
      setIsRecurring(false);
      setFrequency("Monthly");
      setSendEmail(true);
      setInvoiceItems([
        {
          productId: "",
          quantity: 1,
          price: 0,
          gstRate: 0,
          taxableAmount: 0,
          gstAmount: 0,
          totalAmount: 0,
        },
      ]);
    } catch (err) {
      console.error("Deep Axis Pipe Exception Error Log:", err);
      setFormError(
        err.response?.data?.message ||
          "Rejection error code returned from backend system validation.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-6 bg-pure-paper min-h-screen space-y-8">

      <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 mb-8 border-b border-zinc-200 gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Create Tax Invoice</h1>
          <p className="text-[13px] text-zinc-500 mt-1">Generate compliant statutory invoices, calculate dynamic GST slabs, and track stock allocation.</p>
        </div>
      </div>
      {/* Dynamic Notifications Banner Block */}
      {formError && (
        <div className="p-4 bg-red-50 text-red-700 rounded-[8px] text-[13px] border border-red-200">
          {formError}
        </div>
      )}
      {formSuccess && (
        <div className="p-4 bg-green-50 text-green-700 rounded-[8px] text-[13px] border border-green-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {formSuccess}
        </div>
      )}

      <form onSubmit={handleGenerateInvoice} className="space-y-8">
        {/* Section A: Configuration Fields Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-cream-canvas/30 p-6 border border-linen-border rounded-[8px]">
          <div>
            <label className="block text-[11px] font-medium text-espresso tracking-wider uppercase mb-1.5">
              Select Client Profile
            </label>
            <select
              required
              value={selectedCustomerId}
              onChange={(e) => setSelectedCustomerId(e.target.value)}
              className="w-full h-10 px-3 text-[13px] bg-pure-paper border border-linen-border rounded-[8px] focus:outline-none focus:border-burnished-gold"
            >
              <option value="">-- Choose Account Entity --</option>
              {customers.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name} [GSTIN: {c.gstin}]
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-espresso tracking-wider uppercase mb-1.5 flex items-center gap-1">
              <Calendar className="w-3 h-3 text-driftwood" /> Due Settlement
              Date
            </label>
            <input
              type="date"
              required
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full h-10 px-3 text-[13px] bg-pure-paper border border-linen-border rounded-[8px] focus:outline-none focus:border-burnished-gold"
            />
          </div>

          <div className="flex flex-col justify-end pb-1">
            <div className="flex gap-6 items-center h-10">
              <label className="flex items-center gap-2 text-[13px] font-medium text-espresso cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isRecurring}
                  onChange={(e) => setIsRecurring(e.target.checked)}
                  className="w-4 h-4 border-linen-border rounded accent-amber-signal cursor-pointer"
                />
                Automated Recurring
              </label>

              {isRecurring && (
                <select
                  value={frequency}
                  onChange={(e) => setFrequency(e.target.value)}
                  className="h-10 px-2 text-[13px] bg-pure-paper border border-linen-border rounded-[8px] text-espresso focus:outline-none"
                >
                  <option value="Monthly">Monthly</option>
                  <option value="Quarterly">Quarterly</option>
                  <option value="Annually">Annually</option>
                </select>
              )}
            </div>
          </div>
        </div>

        {/* Section B: Grid Line Assets Table Compilation */}
        <div className="border border-linen-border rounded-[8px] overflow-hidden bg-pure-paper shadow-sm">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-cream-canvas/40 border-b border-linen-border text-[11px] tracking-wider uppercase text-espresso">
                <th className="p-4 w-[40%]">Item Catalog Asset</th>
                <th className="p-4 w-[15%] text-center">Quantity</th>
                <th className="p-4 w-[15%]">Unit Price (₹)</th>
                <th className="p-4 w-[10%] text-center">GST Slab</th>
                <th className="p-4 w-[15%] text-right">Total (With Tax)</th>
                <th className="p-4 w-[5%] text-center"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-linen-border text-[13px]">
              {invoiceItems.map((row, idx) => (
                <tr
                  key={idx}
                  className="hover:bg-cream-canvas/10 transition-colors"
                >
                  <td className="p-3">
                    <select
                      required
                      value={row.productId}
                      onChange={(e) =>
                        updateItemLineProperty(idx, "productId", e.target.value)
                      }
                      className="w-full h-9 px-2 bg-pure-paper border border-linen-border rounded-[6px] focus:outline-none"
                    >
                      <option value="">-- Choose Product Asset --</option>
                      {catalogItems.map((item) => (
                        <option key={item._id} value={item._id}>
                          {item.name} (Code: {item.hsnCode})
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="p-3">
                    <input
                      type="number"
                      min="1"
                      value={row.quantity}
                      onChange={(e) =>
                        updateItemLineProperty(idx, "quantity", e.target.value)
                      }
                      className="w-20 h-9 mx-auto block text-center bg-pure-paper border border-linen-border rounded-[6px] focus:outline-none"
                    />
                  </td>
                  <td className="p-3 text-espresso font-mono">
                    ₹
                    {row.price.toLocaleString("en-IN", {
                      minimumFractionDigits: 2,
                    })}
                  </td>
                  <td className="p-3 text-center text-driftwood font-mono">
                    {row.gstRate}%
                  </td>
                  <td className="p-3 text-right text-espresso font-mono font-medium">
                    ₹
                    {row.totalAmount.toLocaleString("en-IN", {
                      minimumFractionDigits: 2,
                    })}
                  </td>
                  <td className="p-3 text-center">
                    <button
                      type="button"
                      onClick={() => removeLineItem(idx)}
                      disabled={invoiceItems.length === 1}
                      className="text-driftwood hover:text-red-600 disabled:opacity-30 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="p-3 bg-cream-canvas/20 border-t border-linen-border">
            <button
              type="button"
              onClick={appendBlankItemLine}
              className="flex items-center gap-1.5 text-[12px] text-espresso font-medium hover:text-burnished-gold transition-colors px-3 py-1.5 bg-pure-paper border border-linen-border rounded-[6px] shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" /> Append Item Asset Row
            </button>
          </div>
        </div>

        {/* Section C: Summary Calculations Matrix & Dynamic Dispatch Control Container */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start pt-4">
          {/* Left Block: Dispatch Automation Controls Dashboard */}
          <div className="bg-cream-canvas/30 border border-linen-border rounded-[8px] p-6 space-y-4">
            <h4 className="text-[12px] font-bold text-espresso uppercase tracking-wider flex items-center gap-2 border-b border-linen-border pb-3">
              <Mail className="w-4 h-4 text-espresso" /> Pipeline Dispatch
              Configuration
            </h4>

            {/* 📬 THE DYNAMIC CHECKBOX CONTAINER ELEMENT */}
            <div className="p-4 bg-pure-paper rounded-[8px] border border-linen-border shadow-sm hover:border-burnished-gold/50 transition-all">
              <label className="flex items-start gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  id="sendEmailNotification"
                  name="sendEmailNotification"
                  checked={sendEmail}
                  onChange={(e) => setSendEmail(e.target.checked)}
                  className="w-4 h-4 mt-0.5 rounded text-amber-signal accent-amber-signal border-linen-border cursor-pointer focus:ring-0"
                />
                <div className="flex flex-col">
                  <span className="text-[13px] font-semibold text-espresso">
                    Auto-Email Tax Document Copy
                  </span>
                  <span className="text-[11px] text-driftwood mt-0.5">
                    If enabled, the server will compile a compliance PDF copy
                    and route it directly to the customer's email address upon
                    authorization.
                  </span>
                </div>
              </label>
            </div>
          </div>

          {/* Right Block: Calculation Summary Ledger Card */}
          <div className="bg-cream-canvas/20 border border-linen-border rounded-[8px] divide-y divide-linen-border text-[13px]">
            <div className="p-4 flex justify-between">
              <span className="text-driftwood">Taxable Subtotal Amount</span>
              <span className="font-mono text-espresso">
                ₹
                {currentSummary.totalTaxableAmount.toLocaleString("en-IN", {
                  minimumFractionDigits: 2,
                })}
              </span>
            </div>

            {currentSummary.totalCGST > 0 && (
              <div className="p-4 flex justify-between bg-pure-paper/50">
                <span className="text-driftwood">Central GST (CGST)</span>
                <span className="font-mono text-espresso">
                  ₹
                  {currentSummary.totalCGST.toLocaleString("en-IN", {
                    minimumFractionDigits: 2,
                  })}
                </span>
              </div>
            )}

            {currentSummary.totalSGST > 0 && (
              <div className="p-4 flex justify-between bg-pure-paper/50">
                <span className="text-driftwood">State GST (SGST)</span>
                <span className="font-mono text-espresso">
                  ₹
                  {currentSummary.totalSGST.toLocaleString("en-IN", {
                    minimumFractionDigits: 2,
                  })}
                </span>
              </div>
            )}

            {currentSummary.totalIGST > 0 && (
              <div className="p-4 flex justify-between bg-pure-paper/50">
                <span className="text-driftwood">Integrated GST (IGST)</span>
                <span className="font-mono text-espresso">
                  ₹
                  {currentSummary.totalIGST.toLocaleString("en-IN", {
                    minimumFractionDigits: 2,
                  })}
                </span>
              </div>
            )}

            <div className="p-4 flex justify-between bg-cream-canvas/10">
              <span className="text-driftwood">
                Aggregated Total GST Burden
              </span>
              <span className="font-mono text-espresso">
                ₹
                {currentSummary.totalGST.toLocaleString("en-IN", {
                  minimumFractionDigits: 2,
                })}
              </span>
            </div>

            <div className="p-5 flex justify-between items-center bg-espresso text-pure-paper rounded-b-[7px]">
              <span className="text-[12px] uppercase font-bold tracking-wider">
                Grand Payable Total (INR)
              </span>
              <span className="text-xl font-mono font-bold">
                ₹
                {currentSummary.grandTotal.toLocaleString("en-IN", {
                  minimumFractionDigits: 2,
                })}
              </span>
            </div>
          </div>
        </div>

        {/* Form Submission Action Row */}
        <div className="flex justify-end pt-4">
          <button
            type="submit"
            disabled={isSubmitting}
            className="h-11 px-8 bg-espresso hover:bg-burnished-gold text-pure-paper text-[13px] font-medium tracking-wide rounded-[8px] transition-colors shadow-md disabled:opacity-50 flex items-center gap-2"
          >
            {isSubmitting ? (
              "Executing Transaction Logs..."
            ) : (
              <>
                <FileText className="w-4 h-4" /> Authorize & Mint Tax Invoice
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
