import { useState, useEffect } from "react";
import API from "../api/axiosInstance";
import {
  Search,
  FileText,
  Download,
  CheckCircle,
  AlertCircle,
  XCircle,
  Clock,
  CreditCard,
  History,
  RefreshCcw,
  Bell,
  Eye,
  SlidersHorizontal,
  ChevronRight,
} from "lucide-react";

export default function InvoiceManagement() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  // Interaction Modals States
  const [activeInvoice, setActiveInvoice] = useState(null);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [paymentHistory, setPaymentHistory] = useState([]);

  // Payment Tracking Form Fields
  const [amountPaid, setAmountPaid] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("UPI");
  const [transactionReference, setTransactionReference] = useState("");
  const [notes, setNotes] = useState("");

  // Feedback Notifications States
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const fetchInvoices = async () => {
    try {
      setLoading(true);
      const { data } = await API.get("/invoices");
      setInvoices(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Error syncing invoice logs:", err);
      setErrorMsg("Failed to synchronize corporate invoice logs.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvoices();
  }, []);

  // Trigger Native PDF Binary Stream Download Gateway
  const handleDownloadPDF = async (id, invoiceNum) => {
    try {
      const response = await API.get(`/invoices/${id}/download`, {
        responseType: "blob",
      });
      const fileUrl = window.URL.createObjectURL(
        new Blob([response.data], { type: "application/pdf" }),
      );
      const downloadAnchor = document.createElement("a");
      downloadAnchor.href = fileUrl;
      downloadAnchor.setAttribute("download", `${invoiceNum}.pdf`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
    } catch (error) {
      setErrorMsg("Failed to initialize PDF binary document stream download.");
    }
  };

  // Flag and Void Invoice to Cancelled Status Index
  const handleCancelInvoice = async (id) => {
    if (
      !window.confirm(
        "Are you sure you want to permanently cancel this invoice? This will roll back stock levels automatically.",
      )
    )
      return;
    try {
      setActionLoading(true);
      await API.patch(`/invoices/${id}/cancel`);
      setSuccessMsg(
        "Invoice transaction voided cleanly. Inventory numbers reverted.",
      );
      fetchInvoices();
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message ||
          "Failed to cancel target invoice ledger entry.",
      );
    } finally {
      setActionLoading(false);
    }
  };

  // Dispatch Automated Mail Notification Reminders
  const handleTriggerReminder = async (id) => {
    try {
      setActionLoading(true);
      await API.post(`/payments/reminder/${id}`);
      setSuccessMsg(
        "Payment reminder notice dispatched directly to registered address.",
      );
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message ||
          "Internal transmission failure on reminder dispatch.",
      );
    } finally {
      setActionLoading(false);
    }
  };

  // Fetch Chronological Transaction Logs
  const handleViewHistory = async (invoice) => {
    try {
      setActiveInvoice(invoice);
      const { data } = await API.get(`/payments/history/${invoice._id}`);
      setPaymentHistory(Array.isArray(data) ? data : data.payments || []);
      setShowHistory(true);
      setShowPaymentForm(false);
    } catch (error) {
      setErrorMsg("Failed to query localized transaction history profiles.");
    }
  };

  // Commit Payment Collection Entity
  const handleRecordPaymentSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (paymentMethod !== "Cash" && !transactionReference.trim()) {
      return setErrorMsg(
        "Electronic payment methods require a transaction reference string.",
      );
    }

    try {
      setActionLoading(true);
      await API.post("/payments/record", {
        invoiceId: activeInvoice._id,
        amountPaid: Number(amountPaid),
        paymentMethod,
        transactionReference:
          paymentMethod === "Cash" ? undefined : transactionReference.trim(),
        notes: notes.trim(),
        collectedBy: "6a2083cb15983efc20ddf9b7",
      });

      setSuccessMsg(
        `Collection receipt of ₹${Number(amountPaid).toFixed(2)} posted cleanly.`,
      );
      setShowPaymentForm(false);
      setAmountPaid("");
      setTransactionReference("");
      setNotes("");
      fetchInvoices();
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message ||
          "Rejection occurred during collection routing.",
      );
    } finally {
      setActionLoading(false);
    }
  };

  // Filter Pipeline
  const filteredInvoices = invoices.filter((inv) => {
    const searchString = searchQuery.toLowerCase();
    const matchesSearch =
      inv.invoiceNumber?.toLowerCase().includes(searchString) ||
      inv.customer?.name?.toLowerCase().includes(searchString) ||
      inv.customer?.gstin?.toLowerCase().includes(searchString);

    if (statusFilter === "All") return matchesSearch;
    return matchesSearch && inv.status === statusFilter;
  });

  return (
    <div className="max-w-6xl mx-auto p-6 md:p-10 bg-zinc-50/50 min-h-screen font-sans antialiased space-y-6">
      {/* Page Header Architecture */}
      <div className="border-b border-zinc-200 pb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
          Invoices & Capital Payments Ledger
        </h1>
        <p className="text-[13px] text-zinc-500 mt-1">
          Audit multi-tenant accounts receivable channels, capture collection
          installments, and run compliance reporting overrides.
        </p>
      </div>

      {/* Operations Feedback Banners */}
      {errorMsg && (
        <div className="p-4 bg-red-50 text-red-800 rounded-lg text-sm border border-red-100 shadow-xs flex items-center gap-2">
          <span>⚠️</span>
          {errorMsg}
        </div>
      )}
      {successMsg && (
        <div className="p-4 bg-emerald-50 text-emerald-800 rounded-lg text-sm border border-emerald-100 shadow-xs flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-emerald-600" />
          {successMsg}
        </div>
      )}

      {/* Control Configuration Bar */}
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search className="absolute left-3 top-3 w-4 h-4 text-zinc-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-10 pl-9 pr-4 text-[13px] bg-white border border-zinc-200 rounded-lg text-zinc-800 focus:outline-none focus:border-zinc-500 transition-all shadow-2xs"
            placeholder="Search by invoice context string, customer entity, or GSTIN..."
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
          <SlidersHorizontal className="w-3.5 h-3.5 text-zinc-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 px-3 text-[13px] bg-white border border-zinc-200 rounded-lg text-zinc-700 font-medium focus:outline-none w-full sm:w-auto"
          >
            <option value="All">All Status Filters</option>
            <option value="Unpaid">Unpaid Statements</option>
            <option value="Partially Paid">Partially Paid Records</option>
            <option value="Paid">Fully Paid Logs</option>
            <option value="Cancelled">Cancelled/Voided Entries</option>
          </select>
        </div>
      </div>

      {/* Dynamic Workspace Panels Stacked Inline */}
      {showPaymentForm && activeInvoice && (
        <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm space-y-4 animate-fadeIn w-full">
          <div className="flex justify-between items-center border-b border-zinc-100 pb-3">
            <h3 className="font-semibold text-sm text-zinc-900 uppercase tracking-wider flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-zinc-400" /> Capture Payment
            </h3>
            <button
              type="button"
              onClick={() => setShowPaymentForm(false)}
              className="text-zinc-400 hover:text-zinc-700 text-xs font-medium bg-zinc-100 px-2.5 py-1 rounded-md"
            >
              Close Panel
            </button>
          </div>

          <div className="text-xs bg-zinc-50 p-3 rounded-lg border border-zinc-100 flex flex-col sm:flex-row sm:gap-6 space-y-1 sm:space-y-0">
            <p className="text-zinc-500">
              Invoice Target String:{" "}
              <span className="font-mono text-zinc-800 font-semibold">
                {activeInvoice.invoiceNumber}
              </span>
            </p>
            <p className="text-zinc-500">
              Total Invoice Amount:{" "}
              <span className="font-mono text-zinc-800 font-semibold">
                ₹{activeInvoice.summary?.grandTotal}
              </span>
            </p>
          </div>

          <form onSubmit={handleRecordPaymentSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-[11px] font-semibold text-zinc-400 uppercase mb-1">
                  Collection Amount (INR)
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  step="0.01"
                  value={amountPaid}
                  onChange={(e) => setAmountPaid(e.target.value)}
                  className="w-full h-9 px-3 text-[13px] bg-zinc-50 border border-zinc-200 rounded-lg text-zinc-800 focus:outline-none focus:border-zinc-400"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-zinc-400 uppercase mb-1">
                  Payment Method Route
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full h-9 px-2 text-[13px] bg-zinc-50 border border-zinc-200 rounded-lg text-zinc-800 focus:outline-none"
                >
                  <option value="UPI">UPI Payment Transfer</option>
                  <option value="NEFT">NEFT Bank Settlement</option>
                  <option value="RTGS">RTGS Wire Transfer</option>
                  <option value="IMPS">IMPS Instant Transfer</option>
                  <option value="Cash">Cash Ledger Inflow</option>
                  <option value="Cheque">Physical Cheque Instrument</option>
                </select>
              </div>

              {paymentMethod !== "Cash" && (
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 uppercase mb-1">
                    Transaction Ref / UTR String
                  </label>
                  <input
                    type="text"
                    required
                    value={transactionReference}
                    onChange={(e) => setTransactionReference(e.target.value)}
                    className="w-full h-9 px-3 text-[13px] bg-zinc-50 border border-zinc-200 rounded-lg text-zinc-800 font-mono uppercase focus:outline-none"
                    placeholder="e.g. UPI0012930419"
                  />
                </div>
              )}
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-zinc-400 uppercase mb-1">
                Internal Ledger Notes
              </label>
              <textarea
                rows="2"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full p-2.5 text-[13px] bg-zinc-50 border border-zinc-200 rounded-lg text-zinc-800 focus:outline-none"
                placeholder="Provide description updates..."
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={actionLoading}
                className="w-full sm:w-auto h-9 px-6 bg-zinc-900 hover:bg-zinc-800 text-white font-semibold uppercase tracking-wider text-xs rounded-lg shadow-sm transition-colors disabled:opacity-40"
              >
                {actionLoading ? "Processing..." : "Post Receipt Entry"}
              </button>
            </div>
          </form>
        </div>
      )}

      {showHistory && activeInvoice && (
        <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm space-y-4 animate-fadeIn w-full">
          <div className="flex justify-between items-center border-b border-zinc-100 pb-3">
            <h3 className="font-semibold text-sm text-zinc-900 uppercase tracking-wider flex items-center gap-2">
              <History className="w-4 h-4 text-zinc-400" /> Payment History
            </h3>
            <button
              type="button"
              onClick={() => setShowHistory(false)}
              className="text-zinc-400 hover:text-zinc-700 text-xs font-medium bg-zinc-100 px-2.5 py-1 rounded-md"
            >
              Close Panel
            </button>
          </div>

          <div className="text-xs bg-zinc-50 p-2.5 border border-zinc-100 rounded-md">
            <p className="text-zinc-500 font-mono">
              Trace Tracker Ref:{" "}
              <span className="font-semibold text-zinc-800">
                {activeInvoice.invoiceNumber}
              </span>
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 max-h-[300px] overflow-y-auto pr-1">
            {paymentHistory.length === 0 ? (
              <p className="col-span-full text-center text-xs text-zinc-400 font-medium py-4">
                No payment collections matched against this statement object.
              </p>
            ) : (
              paymentHistory.map((pay, pIdx) => (
                <div
                  key={pay._id || pIdx}
                  className="p-3 bg-zinc-50/50 border border-zinc-200/60 rounded-lg space-y-1 text-xs"
                >
                  <div className="flex justify-between font-semibold text-zinc-900">
                    <span>
                      ₹
                      {pay.amountPaid?.toLocaleString("en-IN", {
                        minimumFractionDigits: 2,
                      })}
                    </span>
                    <span className="text-zinc-400 font-mono uppercase text-[10px]">
                      {pay.paymentMethod}
                    </span>
                  </div>
                  {pay.transactionReference && (
                    <p className="text-[11px] font-mono text-zinc-500 tracking-wide uppercase">
                      UTR: {pay.transactionReference}
                    </p>
                  )}
                  <div className="flex justify-between items-center text-[10px] text-zinc-400 pt-1 border-t border-zinc-100/60 mt-1">
                    <span>
                      {new Date(pay.paymentDate).toLocaleDateString("en-IN")}
                    </span>
                    <span className="text-emerald-700 font-medium">
                      {pay.status}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>

          {activeInvoice.status !== "Paid" &&
            activeInvoice.status !== "Cancelled" && (
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => handleTriggerReminder(activeInvoice._id)}
                  disabled={actionLoading}
                  className="w-full sm:w-auto h-9 px-4 border border-zinc-200 hover:bg-zinc-50 text-zinc-700 font-semibold text-xs uppercase tracking-wider rounded-lg transition-all flex items-center justify-center gap-2 disabled:opacity-40"
                >
                  <Bell className="w-3.5 h-3.5" /> Dispatch Payment Reminder
                  Mail
                </button>
              </div>
            )}
        </div>
      )}

      {/* Main Table View Component Block (Full Width Row) */}
      <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden shadow-sm w-full">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[650px]">
            <thead>
              <tr className="bg-zinc-50 border-b border-zinc-200 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                <th className="py-3 px-4">Invoice Ref / Date</th>
                <th className="py-3 px-4">Customer Balance Profile</th>
                <th className="py-3 px-4 text-right">Grand Total</th>
                <th className="py-3 px-4 text-center">Settlement Status</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 text-[13px]">
              {loading ? (
                <tr>
                  <td
                    colSpan="5"
                    className="text-center py-10 text-zinc-400 animate-pulse font-medium"
                  >
                    Syncing active matrix ledgers...
                  </td>
                </tr>
              ) : filteredInvoices.length === 0 ? (
                <tr>
                  <td
                    colSpan="5"
                    className="text-center py-10 text-zinc-400 font-medium"
                  >
                    No records found matching lookup parameters.
                  </td>
                </tr>
              ) : (
                filteredInvoices.map((inv) => {
                  const statusColors =
                    {
                      Paid: "bg-emerald-50 text-emerald-800 border-emerald-200",
                      "Partially Paid":
                        "bg-amber-50 text-amber-800 border-amber-200",
                      Unpaid: "bg-zinc-100 text-zinc-800 border-zinc-200",
                      Cancelled: "bg-red-50 text-red-800 border-red-100",
                    }[inv.status] || "bg-zinc-100 text-zinc-800";

                  return (
                    <tr
                      key={inv._id}
                      className="hover:bg-zinc-50/40 transition-colors"
                    >
                      <td className="p-4">
                        <span className="block font-semibold text-zinc-900 font-mono tracking-tight">
                          {inv.invoiceNumber}
                        </span>
                        <span className="block text-[11px] text-zinc-400 mt-0.5">
                          {new Date(inv.createdAt).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                      </td>
                      <td className="p-4">
                        <span className="block font-medium text-zinc-800 truncate max-w-[240px]">
                          {inv.customer?.name}
                        </span>
                        <span className="block text-[11px] font-mono text-zinc-400 uppercase mt-0.5">
                          GST: {inv.customer?.gstin}
                        </span>
                      </td>
                      <td className="p-4 text-right font-mono font-semibold text-zinc-900">
                        ₹
                        {inv.summary?.grandTotal?.toLocaleString("en-IN", {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td className="p-4 text-center">
                        <span
                          className={`inline-flex px-2.5 py-0.5 text-xs font-medium border rounded-full ${statusColors}`}
                        >
                          {inv.status}
                        </span>
                      </td>
                      <td className="p-4">
                        <div className="flex justify-center items-center gap-3">
                          <button
                            type="button"
                            onClick={() =>
                              handleDownloadPDF(inv._id, inv.invoiceNumber)
                            }
                            className="text-zinc-500 hover:text-zinc-900 transition-colors"
                            title="Download Official PDF"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                          {inv.status !== "Cancelled" &&
                            inv.status !== "Paid" && (
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveInvoice(inv);
                                  setShowPaymentForm(true);
                                  setShowHistory(false);
                                  setAmountPaid(inv.summary?.grandTotal);
                                }}
                                className="text-zinc-600 hover:text-zinc-900 font-medium text-xs bg-zinc-100 hover:bg-zinc-200 px-2.5 py-1 rounded-md transition-all"
                                title="Post Settlement Receipt"
                              >
                                Collect
                              </button>
                            )}
                          <button
                            type="button"
                            onClick={() => handleViewHistory(inv)}
                            className="text-zinc-500 hover:text-zinc-900 transition-colors"
                            title="View Transaction Audit Trail"
                          >
                            <History className="w-4 h-4" />
                          </button>
                          {inv.status !== "Cancelled" && (
                            <button
                              type="button"
                              onClick={() => handleCancelInvoice(inv._id)}
                              className="text-zinc-400 hover:text-red-600 transition-colors"
                              title="Void Entry"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Quick Stats Panel (Reconfigured as Full Width Footer Summary row) */}
      <div className="bg-zinc-900 text-white rounded-xl p-6 shadow-md flex flex-col md:flex-row justify-between items-start md:items-center gap-4 w-full">
        <div className="space-y-1">
          <h4 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            Ledger Summary Metrics
          </h4>
          <p className="text-[11px] text-zinc-400 max-w-xl leading-relaxed">
            Instantly manage and track balances. Click on the <b>Collect</b>{" "}
            button next to any line record to apply a partial installment
            receipt or close out open customer balances.
          </p>
        </div>
        <div className="flex gap-6 shrink-0 bg-zinc-800/50 p-3 rounded-lg border border-zinc-800 text-sm font-mono">
          <div className="flex flex-col">
            <span className="text-[11px] uppercase text-zinc-500 font-sans font-medium">
              Total Roster Size
            </span>
            <span className="font-semibold text-zinc-100">
              {invoices.length} Invoices
            </span>
          </div>
          <div className="w-[1px] bg-zinc-700/60 self-stretch"></div>
          <div className="flex flex-col">
            <span className="text-[11px] uppercase text-zinc-500 font-sans font-medium">
              Pending Payments
            </span>
            <span className="font-semibold text-amber-400">
              {
                invoices.filter(
                  (i) => i.status === "Unpaid" || i.status === "Partially Paid",
                ).length
              }{" "}
              Items
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
