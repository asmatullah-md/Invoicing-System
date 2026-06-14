import { useState, useEffect } from "react";
import API from "../api/axiosInstance";
import {
  Search,
  RotateCcw,
  SlidersHorizontal,
  CheckCircle2,
} from "lucide-react";

export default function Payments() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [methodFilter, setMethodFilter] = useState("All");

  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const fetchPaymentLedger = async () => {
    try {
      setLoading(true);
      const { data } = await API.get("/payments");
      setPayments(Array.isArray(data.data) ? data.data : data || []);
    } catch (err) {
      console.error("Error connecting metrics pipeline:", err);
      setErrorMsg(
        "Failed to synchronize historical capital inflows ledger streams.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPaymentLedger();
  }, []);

  const handleProcessRefund = async (paymentId) => {
    if (
      !window.confirm(
        "Authorize payment fallback reversal? This will mark the receipt as Refunded and update the parent invoice balance status.",
      )
    )
      return;

    try {
      setActionLoading(true);
      setErrorMsg("");
      setSuccessMsg("");
      await API.post(`/payments/refund/${paymentId}`);
      setSuccessMsg(
        "Receipt successfully reversed. Capital balancing log updated.",
      );
      fetchPaymentLedger();
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message ||
          "Internal database rejection on handling refund loop.",
      );
    } finally {
      setActionLoading(false);
    }
  };

  const filteredPayments = payments.filter((pay) => {
    const searchString = searchQuery.toLowerCase();

    const parentInvoiceNum = pay.invoiceId?.invoiceNumber?.toLowerCase() || "";
    const clientName = pay.invoiceId?.customer?.name?.toLowerCase() || "";
    const utrRef = pay.transactionReference?.toLowerCase() || "";

    const matchesSearch =
      parentInvoiceNum.includes(searchString) ||
      clientName.includes(searchString) ||
      utrRef.includes(searchString);

    if (methodFilter === "All") return matchesSearch;
    return matchesSearch && pay.paymentMethod === methodFilter;
  });

  return (
    <div className="space-y-8">
      {/* Title Header Section */}
      <div className="border-b border-linen-border pb-5">
        <span className="text-[11px] uppercase font-medium-ledger tracking-caption-wide text-driftwood block mb-1">
          Inflow Registry
        </span>
        <h1 className="text-[36px] font-semibold-ledger tracking-display-tight text-espresso">
          Capital Receipts Ledger
        </h1>
        <p className="text-[14px] text-bark mt-1">
          Trace structural collection sequences, verify electronic UTR
          signatures, and initiate transaction reversals.
        </p>
      </div>

      {errorMsg && (
        <div className="p-4 bg-red-50 text-red-800 border-l-2 border-red-600 rounded-[4px] text-[13px] font-medium-ledger">
          {errorMsg}
        </div>
      )}
      {successMsg && (
        <div className="p-4 bg-green-50 text-green-800 border-l-2 border-green-600 rounded-[4px] text-[13px] font-medium-ledger flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-green-600" /> {successMsg}
        </div>
      )}

      {/* Search & Filtering Bar */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-center bg-cream-canvas/20 p-4 border border-linen-border rounded-[8px]">
        <div className="relative w-full sm:max-w-md">
          <Search
            className="absolute left-3 top-3 w-4 h-4 text-driftwood"
            strokeWidth={2}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-10 pl-9 pr-4 text-[13px] bg-pure-paper border border-linen-border rounded-[8px] text-espresso focus:outline-none focus:border-burnished-gold font-medium-ledger transition-all placeholder:text-bark/50 shadow-ledger-sm"
            placeholder="Search by Invoice, Customer, or UTR ID..."
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto shrink-0 text-espresso text-[13px]">
          <SlidersHorizontal className="w-3.5 h-3.5 text-driftwood" />
          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
            className="h-10 px-3 bg-pure-paper border border-linen-border rounded-[8px] font-medium-ledger text-espresso focus:outline-none w-full sm:w-auto shadow-ledger-sm"
          >
            <option value="All">All Payment Routes</option>
            <option value="UPI">UPI Transfer Logs</option>
            <option value="NEFT">NEFT Bank Inflows</option>
            <option value="RTGS">RTGS Wire Sequences</option>
            <option value="IMPS">IMPS Instant Settlement</option>
            <option value="Cash">Cash Counter Balancing</option>
            <option value="Cheque">Physical Clearing Instruments</option>
          </select>
        </div>
      </div>

      {/* Receipts Data Table */}
      <div className="border border-linen-border rounded-[8px] overflow-hidden bg-pure-paper shadow-ledger-sm">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-cream-canvas/40 border-b border-linen-border text-[11px] font-semibold-ledger tracking-caption-wide uppercase text-espresso h-11">
              <th className="px-4">Date</th>
              <th className="px-4">Target Invoice</th>
              <th className="px-4">Route</th>
              <th className="px-4">UTR/Transaction Reference</th>
              <th className="px-4 text-right">Inflow Amount</th>
              <th className="px-4 text-center">Status</th>
              <th className="px-4 text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-linen-border text-[13px] text-espresso">
            {loading ? (
              <tr>
                <td
                  colSpan="7"
                  className="text-center py-12 text-driftwood font-medium-ledger animate-pulse"
                >
                  Synchronizing system workspace records...
                </td>
              </tr>
            ) : filteredPayments.length === 0 ? (
              <tr>
                <td
                  colSpan="7"
                  className="text-center py-12 text-driftwood font-medium-ledger"
                >
                  No transaction receipts found matching filters.
                </td>
              </tr>
            ) : (
              filteredPayments.map((pay) => {
                const isRefunded = pay.status === "Refunded";
                return (
                  <tr
                    key={pay._id}
                    className={`h-14 hover:bg-cream-canvas/10 transition-colors ${isRefunded ? "opacity-60 bg-zinc-50/50" : ""}`}
                  >
                    <td className="px-4 whitespace-nowrap">
                      <span className="block font-medium-ledger">
                        {new Date(pay.paymentDate).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                    </td>
                    <td className="px-4 font-mono font-bold tracking-tight text-espresso">
                      {pay.invoiceId?.invoiceNumber || (
                        <span className="text-red-500 text-xs font-sans">
                          [Deleted]
                        </span>
                      )}
                      <span className="block text-[11px] font-sans text-bark font-normal truncate max-w-[140px] mt-0.5">
                        {pay.invoiceId?.customer?.name || "—"}
                      </span>
                    </td>
                    <td className="px-4">
                      <span className="px-2 py-0.5 bg-cream-canvas border border-linen-border rounded-[4px] text-[11px] font-mono uppercase">
                        {pay.paymentMethod}
                      </span>
                    </td>
                    <td className="px-4 font-mono text-xs text-bark">
                      {pay.transactionReference || (
                        <span className="text-driftwood italic text-[11px] font-sans">
                          Cash Flow —
                        </span>
                      )}
                    </td>
                    <td className="px-4 text-right font-mono font-bold text-espresso text-[14px]">
                      ₹
                      {pay.amountPaid?.toLocaleString("en-IN", {
                        minimumFractionDigits: 2,
                      })}
                    </td>
                    <td className="px-4 text-center">
                      <span
                        className={`inline-flex px-2 py-0.5 text-[11px] font-medium-ledger uppercase rounded-[4px] border ${
                          isRefunded
                            ? "bg-red-50 text-red-800 border-red-200"
                            : "bg-green-50 text-green-800 border-green-200"
                        }`}
                      >
                        {pay.status}
                      </span>
                    </td>
                    <td className="px-4 text-center">
                      <button
                        type="button"
                        onClick={() => handleProcessRefund(pay._id)}
                        disabled={isRefunded || actionLoading}
                        className="h-8 w-8 inline-flex items-center justify-center rounded-[6px] border border-linen-border text-driftwood hover:text-red-600 hover:border-red-300 transition-all bg-pure-paper cursor-pointer disabled:opacity-30"
                        title={
                          isRefunded ? "Already reversed" : "Reverse Receipt"
                        }
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
