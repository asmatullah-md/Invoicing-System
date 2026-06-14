import { useState, useEffect } from "react";
import API from "../api/axiosInstance";
import { TrendingUp, ShieldCheck, PieChart, FileSpreadsheet, CheckCircle2 } from "lucide-react";

export default function Reports() {
  const [summaryTotals, setSummaryTotals] = useState({
    grandTaxableAmount: 0,
    grandCGST: 0,
    grandSGST: 0,
    grandIGST: 0,
    grandTotalRevenue: 0,
  });
  const [taxSlabs, setTaxSlabs] = useState([]);
  const [b2bLedger, setB2BLedger] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const fetchFinancialReports = async () => {
    try {
      setLoading(true);
      setErrorMsg("");
      
      // 🔍 Re-using your exact pre-existing backend controller endpoints
      const [gstRes, b2bRes] = await Promise.all([
        API.get("/invoices/reports/gst-summary"),
        API.get("/invoices/reports/b2b-export")
      ]);

      if (gstRes.data?.success) {
        setSummaryTotals(gstRes.data.summaryTotals);
        setTaxSlabs(gstRes.data.taxSlabBreakdown || []);
      }
      
      if (b2bRes.data?.success) {
        setB2BLedger(b2bRes.data.data || []);
      }
    } catch (err) {
      console.error("Error aggregating report indices:", err);
      setErrorMsg("Failed to synchronize pre-compiled statutory reporting metrics.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFinancialReports();
  }, []);

  const handleExportCSV = () => {
    try {
      if (b2bLedger.length === 0) return setErrorMsg("No ledger data available to export.");
      
      let csvContent = "data:text/csv;charset=utf-8,Customer Name,GSTIN,Place of Supply,Invoices,Taxable Value,GST,Total Value\n";
      b2bLedger.forEach(row => {
        csvContent += `"${row.customerName}",${row.customerGSTIN},"${row.placeOfSupply}",${row.invoiceCount},${row.totalTaxableValue},${row.totalGST},${row.totalInvoiceValue}\n`;
      });

      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", `B2B_Filing_Ledger_${new Date().getFullYear()}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      setSuccessMsg("GSTR-1 compliant ledger downloaded successfully.");
    } catch (err) {
      setErrorMsg("Failed to generate CSV export file.");
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-3">
        <div className="w-6 h-6 border-2 border-espresso border-t-transparent rounded-full animate-spin"></div>
        <p className="text-xs font-medium-ledger text-driftwood">Assembling financial ledgers...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      
      {/* Title Header */}
      <div className="border-b border-linen-border pb-5">
        <span className="text-[11px] uppercase font-medium-ledger tracking-caption-wide text-driftwood block mb-1">
          Fiscal Auditing
        </span>
        <h1 className="text-[36px] font-semibold-ledger tracking-display-tight text-espresso">
          Reports & Financial Ledgers
        </h1>
        <p className="text-[14px] text-bark mt-1">
          Review dynamic gross revenue statements, statutory tax liabilities, and itemized GST slab summaries.
        </p>
      </div>

      {errorMsg && <div className="p-4 bg-red-50 text-red-800 border-l-2 border-red-600 rounded-[4px] text-[13px] font-medium-ledger">{errorMsg}</div>}
      {successMsg && <div className="p-4 bg-green-50 text-green-800 border-l-2 border-green-600 rounded-[4px] text-[13px] font-medium-ledger flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-green-600" /> {successMsg}</div>}

      {/* 🔄 1x1 STACK LAYOUT MATRIX */}
      <div className="space-y-6 w-full">
        
        {/* Card 1: Gross Revenue Metric Summary */}
        <div className="bg-pure-paper border border-linen-border rounded-[8px] p-6 shadow-ledger-sm w-full">
          <div className="flex items-center justify-between border-b border-linen-border pb-3 mb-5">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-driftwood" />
              <h3 className="font-semibold-ledger text-sm text-espresso uppercase tracking-wider">Gross Sales Statement Summary</h3>
            </div>
            <button 
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 text-[12px] text-espresso font-medium-ledger hover:bg-linen-border/30 transition-colors px-3 py-1.5 border border-linen-border rounded-[6px] shadow-sm bg-pure-paper"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-driftwood" /> Export GSTR-1 CSV
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-4 bg-cream-canvas/20 border border-linen-border rounded-[8px] space-y-1">
              <span className="text-[10px] font-bold text-driftwood uppercase tracking-wide">Total Sales Revenue (Gross)</span>
              <span className="font-mono font-bold text-espresso text-xl block">₹{summaryTotals.grandTotalRevenue?.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="p-4 bg-cream-canvas/20 border border-linen-border rounded-[8px] space-y-1">
              <span className="text-[10px] font-bold text-driftwood uppercase tracking-wide">Net Taxable Sales Volume</span>
              <span className="font-mono font-bold text-espresso text-xl block">₹{summaryTotals.grandTaxableAmount?.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="p-4 bg-espresso text-pure-paper rounded-[8px] space-y-1 flex flex-col justify-center shadow-sm">
              <span className="text-[10px] font-bold text-driftwood/70 uppercase tracking-wide">Consolidated Tax Burden</span>
              <span className="font-mono font-bold text-pure-paper text-xl">₹{(summaryTotals.grandCGST + summaryTotals.grandSGST + summaryTotals.grandIGST)?.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
            </div>
          </div>
        </div>

        {/* Card 2: Statutory Tax Pools Overview */}
        <div className="bg-pure-paper border border-linen-border rounded-[8px] p-6 shadow-ledger-sm w-full">
          <div className="flex items-center gap-2 border-b border-linen-border pb-3 mb-5">
            <ShieldCheck className="w-4 h-4 text-driftwood" />
            <h3 className="font-semibold-ledger text-sm text-espresso uppercase tracking-wider">Statutory Tax Pool Balances</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-zinc-50 border border-linen-border/60 rounded-[8px] flex justify-between items-center">
              <span className="text-xs font-semibold-ledger text-bark uppercase">Central GST (CGST)</span>
              <span className="font-mono font-bold text-espresso">₹{summaryTotals.grandCGST?.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="p-4 bg-zinc-50 border border-linen-border/60 rounded-[8px] flex justify-between items-center">
              <span className="text-xs font-semibold-ledger text-bark uppercase">State GST (SGST)</span>
              <span className="font-mono font-bold text-espresso">₹{summaryTotals.grandSGST?.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="p-4 bg-zinc-50 border border-linen-border/60 rounded-[8px] flex justify-between items-center">
              <span className="text-xs font-semibold-ledger text-bark uppercase">Integrated GST (IGST)</span>
              <span className="font-mono font-bold text-espresso">₹{summaryTotals.grandIGST?.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
            </div>
          </div>
        </div>

        {/* Card 3: Itemized GST Slab Table */}
        <div className="bg-pure-paper border border-linen-border rounded-[8px] p-6 shadow-ledger-sm w-full">
          <div className="flex items-center gap-2 border-b border-linen-border pb-3 mb-4">
            <PieChart className="w-4 h-4 text-driftwood" />
            <h3 className="font-semibold-ledger text-sm text-espresso uppercase tracking-wider">Tax Slab Distribution Registry</h3>
          </div>

          <div className="overflow-x-auto border border-linen-border rounded-[6px]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-cream-canvas/30 border-b border-linen-border text-[11px] font-semibold-ledger tracking-caption-wide uppercase text-espresso h-10">
                  <th className="px-4">Tax Slab Rate</th>
                  <th className="px-4 text-right">Taxable Turnover Value</th>
                  <th className="px-4 text-right">CGST Collected</th>
                  <th className="px-4 text-right">SGST Collected</th>
                  <th className="px-4 text-right">IGST Collected</th>
                  <th className="px-4 text-right">Total Pool Collections</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-linen-border text-[13px] font-mono text-espresso">
                {taxSlabs.length === 0 ? (
                  <tr><td colSpan="6" className="text-center py-8 text-driftwood font-sans font-medium-ledger font-normal italic">No active tax collections logged across the system.</td></tr>
                ) : (
                  taxSlabs.map((slab, sIdx) => (
                    <tr key={sIdx} className="h-12 hover:bg-cream-canvas/5 transition-colors">
                      <td className="px-4 font-sans font-bold text-espresso">{slab.gstRateSlab}</td>
                      <td className="px-4 text-right">₹{slab.totalTaxableValue?.toLocaleString("en-IN")}</td>
                      <td className="px-4 text-right text-bark">₹{slab.totalCGST?.toLocaleString("en-IN")}</td>
                      <td className="px-4 text-right text-bark">₹{slab.totalSGST?.toLocaleString("en-IN")}</td>
                      <td className="px-4 text-right text-bark">₹{slab.totalIGST?.toLocaleString("en-IN")}</td>
                      <td className="px-4 text-right font-bold text-espresso">₹{slab.totalGstCollected?.toLocaleString("en-IN")}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>

    </div>
  );
}