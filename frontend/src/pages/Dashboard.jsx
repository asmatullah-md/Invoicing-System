import { useEffect, useState, useContext } from "react";
import API from "../api/axiosInstance";
import { AuthContext } from "../context/AuthContext";
import {
  TrendingUp,
  ArrowUpRight,
  Clock,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";

export default function Dashboard() {
  const { user } = useContext(AuthContext);
  const [metrics, setMetrics] = useState(null);
  const [recentInvoices, setRecentInvoices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        // Fetch matching analytics concurrently from your aggregate server layers
        const [reportRes, invoiceRes] = await Promise.all([
          API.get("/reports/profit-loss"),
          API.get("/invoices"),
        ]);

        if (reportRes.data?.success) {
          setMetrics(reportRes.data.report);
        }
        // Grab the top 5 most recent entries for the ledger preview
        if (Array.isArray(invoiceRes.data)) {
          setRecentInvoices(invoiceRes.data.slice(0, 5));
        } else if (invoiceRes.data?.invoices) {
          setRecentInvoices(invoiceRes.data.invoices.slice(0, 5));
        }
      } catch (error) {
        console.error("Error synchronizing dashboard metrics ledger:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="h-full flex flex-col justify-center items-center py-20">
        <span className="text-[14px] font-medium-ledger text-driftwood animate-pulse">
          Balancing Ledger Calculations...
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* 1. Welcoming Title Section */}
      <div className="border-b border-linen-border pb-5">
        <span className="text-[12px] uppercase font-medium-ledger tracking-caption-wide text-driftwood block mb-1">
          Operations Core
        </span>
        <h1 className="text-[36px] font-semibold-ledger tracking-display-tight text-espresso">
          Welcome back, {user?.name || "Operator"}.
        </h1>
        <p className="text-[14px] text-bark mt-1">
          Workspace state: active. Reviewing dynamic profit analysis and
          outstanding asset declarations.
        </p>
      </div>

      {/* 2. Runway Metric Tile Display Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Gross Revenue Card */}
        <div className="p-6 bg-pure-paper border border-linen-border rounded-[8px] space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-[12px] font-medium-ledger text-driftwood tracking-caption-wide uppercase">
              Gross Revenue
            </span>
            <TrendingUp className="w-4 h-4 text-driftwood" strokeWidth={1.5} />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-[28px] font-semibold-ledger tracking-display-tight text-espresso">
              ₹{(metrics?.grossRevenue || 0).toLocaleString("en-IN")}
            </span>
            <span className="text-[12px] font-medium-ledger text-terracotta flex items-center gap-0.5">
              <ArrowUpRight className="w-3 h-3" /> Auto
            </span>
          </div>
          <span className="block text-[12px] text-bark">
            Accumulated operational sales value.
          </span>
        </div>

        {/* Operational Net Profit Card */}
        <div className="p-6 bg-pure-paper border border-linen-border rounded-[8px] space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-[12px] font-medium-ledger text-driftwood tracking-caption-wide uppercase">
              Net Profit Margin
            </span>
            <div className="w-2 h-2 rounded-full bg-amber-signal" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-[28px] font-semibold-ledger tracking-display-tight text-espresso">
              ₹{(metrics?.netProfit || 0).toLocaleString("en-IN")}
            </span>
            <span className="text-[12px] font-medium-ledger px-1.5 py-0.5 bg-honey-wash text-espresso rounded-[4px]">
              {(metrics?.profitMarginPercentage || 0).toFixed(1)}% Margin
            </span>
          </div>
          <span className="block text-[12px] text-bark">
            Net returns adjusted against product costs.
          </span>
        </div>

        {/* GST Tax Collected Liability Card */}
        <div className="p-6 bg-pure-paper border border-linen-border rounded-[8px] space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-[12px] font-medium-ledger text-driftwood tracking-caption-wide uppercase">
              Tax Collected Liability
            </span>
            <Clock className="w-4 h-4 text-driftwood" strokeWidth={1.5} />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-[28px] font-semibold-ledger tracking-display-tight text-espresso">
              ₹{(metrics?.taxCollectedLiability || 0).toLocaleString("en-IN")}
            </span>
            <span className="text-[12px] font-regular text-bark">
              Statutory GST Pool
            </span>
          </div>
          <span className="block text-[12px] text-bark">
            Aggregated CGST / SGST / IGST data sums.
          </span>
        </div>
      </div>

      {/* 3. Recent Transaction Ledger Grid Layout */}
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <div>
            <h3 className="text-[20px] font-semibold-ledger tracking-heading-tight text-espresso">
              Recent Journal Entries
            </h3>
            <p className="text-[12px] text-driftwood">
              Latest accounting invoices processed chronologically.
            </p>
          </div>
        </div>

        <div className="overflow-hidden border border-linen-border rounded-[8px] bg-pure-paper">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-cream-canvas border-b border-linen-border text-[11px] font-medium-ledger uppercase tracking-caption-wide text-espresso h-9">
                <th className="px-4">Invoice Reference</th>
                <th className="px-4">Client Contact</th>
                <th className="px-4">Due Target</th>
                <th className="px-4 text-right">Total Payable</th>
                <th className="px-4 text-center">Status Trace</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-linen-border text-[14px]">
              {recentInvoices.length === 0 ? (
                <tr>
                  <td
                    colSpan="5"
                    className="text-center p-8 text-driftwood text-[13px]"
                  >
                    No corporate invoices captured inside this account framework
                    yet.
                  </td>
                </tr>
              ) : (
                recentInvoices.map((inv) => (
                  <tr
                    key={inv._id}
                    className="h-12 hover:bg-cream-canvas/40 transition-colors"
                  >
                    <td className="px-4 font-semibold-ledger text-espresso">
                      {inv.invoiceNumber ||
                        `INV-${inv._id.substring(18).toUpperCase()}`}
                    </td>
                    <td className="px-4 text-bark font-regular">
                      {inv.customerId?.name || "Unlinked Entity Profile"}
                    </td>
                    <td className="px-4 text-driftwood">
                      {new Date(inv.dueDate).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                    <td className="px-4 text-right font-medium-ledger text-espresso">
                      ₹{(inv.totalAmount || 0).toLocaleString("en-IN")}
                    </td>
                    <td className="px-4">
                      <div className="flex items-center justify-center">
                        {inv.status === "Paid" ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-linen-border text-espresso text-[11px] font-medium-ledger rounded-[4px] tracking-caption-wide uppercase">
                            <CheckCircle2 className="w-2.5 h-2.5 text-espresso" />{" "}
                            Settled
                          </span>
                        ) : inv.status === "Cancelled" ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-cream-canvas text-driftwood text-[11px] font-medium-ledger rounded-[4px] tracking-caption-wide uppercase line-through">
                            Voided
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-honey-wash text-espresso text-[11px] font-medium-ledger rounded-[4px] tracking-caption-wide uppercase">
                            <AlertTriangle className="w-2.5 h-2.5 text-burnished-gold" />{" "}
                            Outstanding
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
