import { useState, useEffect } from "react";
import API from "../api/axiosInstance";
import { ResponsiveContainer, AreaChart, Area, YAxis, XAxis, Tooltip, CartesianGrid } from "recharts";
import { TrendingUp, CreditCard, ShieldCheck, AlertTriangle, FileSpreadsheet, ArrowUpRight, Clock } from "lucide-react";

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const { data: resData } = await API.get("/dashboard/analytics");
      setData(resData);
    } catch (err) {
      console.error("Error connecting analytics pipes:", err);
      setErrorMsg("Failed to synchronize organizational business intelligence streams.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleExportGSTR1 = async () => {
    try {
      const response = await API.get("/invoices/reports/b2b-export");
      const cleanData = response.data?.data || [];
      
      let csvContent = "data:text/csv;charset=utf-8,Customer Name,Customer GSTIN,Place of Supply,Invoice Count,Taxable Value,GST Collected,Total Value\n";
      
      cleanData.forEach(row => {
        csvContent += `"${row.customerName}",${row.customerGSTIN},"${row.placeOfSupply}",${row.invoiceCount},${row.totalTaxableValue},${row.totalGST},${row.totalInvoiceValue}\n`;
      });

      const encodedUri = encodeURI(csvContent);
      const csvAnchor = document.createElement("a");
      csvAnchor.setAttribute("href", encodedUri);
      csvAnchor.setAttribute("download", `GSTR1_B2B_Ledger_${new Date().getFullYear()}.csv`);
      document.body.appendChild(csvAnchor);
      csvAnchor.click();
      csvAnchor.remove();
    } catch (error) {
      setErrorMsg("Failed to extract structural tax tables for file export.");
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <div className="w-8 h-8 border-4 border-zinc-900 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm font-medium text-zinc-500 tracking-wide">Aggregating real-time financial indices...</p>
      </div>
    );
  }

  const kpis = data?.kpis || { totalRevenue: 0, accountsReceivable: 0, taxLiability: 0, lowStockItems: 0, breakdown: { cgst: 0, sgst: 0, igst: 0 } };

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-8 bg-zinc-50/30 min-h-screen font-sans antialiased">
      
      {/* 🏢 Header Banner */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-zinc-200 pb-6 mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-900">Analytics Command Center</h1>
          <p className="text-[13px] text-zinc-500 mt-0.5">Real-time fiscal monitoring, operational health indexes, and automated GST reporting nodes.</p>
        </div>
        
        <button
          onClick={handleExportGSTR1}
          className="h-11 px-5 bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold uppercase tracking-wider rounded-xl transition-all shadow-sm flex items-center gap-2.5 cursor-pointer transform active:scale-98"
        >
          <FileSpreadsheet className="w-4 h-4 text-zinc-400" /> Export GSTR-1 Spreadsheet
        </button>
      </div>

      {errorMsg && (
        <div className="p-4 mb-6 bg-red-50 text-red-800 rounded-xl text-sm border border-red-100 font-medium">
          ⚠️ {errorMsg}
        </div>
      )}

      {/* 📊 2x2 Block Grid Layout Matrix */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        
        {/* KPI 1: Gross Sales Revenue */}
        <div className="bg-white p-6 border border-zinc-200 rounded-2xl shadow-xs flex items-center justify-between hover:border-zinc-300 transition-all">
          <div className="space-y-2">
            <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider block">Gross Revenue</span>
            <span className="text-2xl font-bold font-mono text-zinc-900 block leading-tight">
              ₹{kpis.totalRevenue.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md font-medium">
              <ArrowUpRight className="w-3 h-3" /> +12.4% Active sales
            </span>
          </div>
          <div className="p-3.5 bg-zinc-900 text-white rounded-xl shadow-inner shrink-0 ml-4">
            <TrendingUp className="w-5 h-5 text-emerald-400" />
          </div>
        </div>

        {/* KPI 2: Accounts Receivables Outstanding */}
        <div className="bg-white p-6 border border-zinc-200 rounded-2xl shadow-xs flex items-center justify-between hover:border-zinc-300 transition-all">
          <div className="space-y-2">
            <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider block">Receivables Credit</span>
            <span className="text-2xl font-bold font-mono text-zinc-900 block leading-tight">
              ₹{kpis.accountsReceivable.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] text-amber-600 bg-amber-50 px-2 py-0.5 rounded-md font-medium">
              <Clock className="w-3 h-3" /> Awaiting clearing
            </span>
          </div>
          <div className="p-3.5 bg-zinc-100 text-zinc-800 rounded-xl border border-zinc-200 shrink-0 ml-4">
            <CreditCard className="w-5 h-5 text-zinc-600" />
          </div>
        </div>

        {/* KPI 3: GST Tax Liability Pool */}
        <div className="bg-white p-6 border border-zinc-200 rounded-2xl shadow-xs flex items-center justify-between hover:border-zinc-300 transition-all">
          <div className="space-y-2">
            <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider block">GST Tax Liability</span>
            <span className="text-2xl font-bold font-mono text-zinc-900 block leading-tight">
              ₹{kpis.taxLiability.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md font-medium">
              <ShieldCheck className="w-3 h-3" /> Accrued statutory pool
            </span>
          </div>
          <div className="p-3.5 bg-zinc-100 text-zinc-800 rounded-xl border border-zinc-200 shrink-0 ml-4">
            <ShieldCheck className="w-5 h-5 text-blue-600" />
          </div>
        </div>

        {/* KPI 4: Low Stock System Warnings */}
        <div className={`p-6 border rounded-2xl shadow-xs flex items-center justify-between transition-all ${kpis.lowStockItems > 0 ? "bg-red-50/40 border-red-200" : "bg-white border-zinc-200 hover:border-zinc-300"}`}>
          <div className="space-y-2">
            <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider block">Low Stock Alerts</span>
            <span className={`text-2xl font-bold font-mono block leading-tight ${kpis.lowStockItems > 0 ? "text-red-700" : "text-zinc-900"}`}>
              {kpis.lowStockItems} Items
            </span>
            <span className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md font-medium ${kpis.lowStockItems > 0 ? "text-red-600 bg-red-100/50" : "text-zinc-500 bg-zinc-100"}`}>
              {kpis.lowStockItems > 0 ? "Requires reorder fill" : "Warehouse healthy"}
            </span>
          </div>
          <div className={`p-3.5 rounded-xl border shrink-0 ml-4 ${kpis.lowStockItems > 0 ? "bg-red-100 border-red-200 text-red-700" : "bg-zinc-50 border-zinc-100 text-zinc-400"}`}>
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>

      </div>

      {/* 🔄 1x1 STACK LAYOUT INTERFACE SECTION */}
      <div className="space-y-8">
        
        {/* Row 1: Full-Width Revenue Trend Performance Line Graph Chart */}
        <div className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-sm">
          <div className="mb-6">
            <h3 className="text-sm font-bold text-zinc-900 uppercase tracking-wider">Revenue Performance Index</h3>
            <p className="text-xs text-zinc-400 mt-0.5">Chronological rolling trend mapping out monthly gross sales velocity patterns.</p>
          </div>
          
          <div className="w-full h-80 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.monthlyTrends || []} margin={{ top: 10, right: 10, left: 10, bottom: 5 }}>
                <defs>
                  <linearGradient id="premiumRevenueGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#18181b" stopOpacity={0.08}/>
                    <stop offset="95%" stopColor="#18181b" stopOpacity={0.001}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#f4f4f5" />
                <XAxis dataKey="name" stroke="#a1a1aa" fontSize={11} tickLine={false} axisLine={false} dy={10} />
                <YAxis 
                  stroke="#a1a1aa" 
                  fontSize={11} 
                  tickLine={false} 
                  axisLine={false} 
                  dx={-10}
                  tickFormatter={(val) => `₹${val >= 100000 ? `${(val / 100000).toFixed(1)}L` : val}`} 
                />
                <Tooltip 
                  contentStyle={{ backgroundColor: "#18181b", borderColor: "#18181b", borderRadius: "12px", padding: "10px" }}
                  labelStyle={{ color: "#a1a1aa", fontFamily: "sans-serif", fontSize: "11px" }}
                  itemStyle={{ color: "#ffffff", fontFamily: "sans-serif", fontSize: "13px", fontWeight: "bold" }}
                  formatter={(value) => [`₹${value.toLocaleString("en-IN")}`, "Gross Sales"]}
                />
                <Area type="monotone" dataKey="Revenue" stroke="#18181b" strokeWidth={2} fillOpacity={1} fill="url(#premiumRevenueGradient)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Row 2: Full-Width Statutory Tax Breakdowns Matrix Panel Layout */}
        <div className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-sm">
          <div className="border-b border-zinc-100 pb-4 mb-4">
            <h3 className="text-sm font-bold text-zinc-900 uppercase tracking-wider">Statutory Tax Breakdowns</h3>
            <p className="text-xs text-zinc-400 mt-0.5">Aggregated compliance metrics organized across regular tax pooling tiers.</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
            
            <div className="p-4 bg-zinc-50 border border-zinc-200/60 rounded-xl flex flex-col space-y-1">
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wide">Central Pool (CGST)</span>
              <span className="font-mono font-bold text-zinc-900 text-lg">₹{kpis.breakdown?.cgst?.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
            </div>

            <div className="p-4 bg-zinc-50 border border-zinc-200/60 rounded-xl flex flex-col space-y-1">
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wide">State Pool (SGST)</span>
              <span className="font-mono font-bold text-zinc-900 text-lg">₹{kpis.breakdown?.sgst?.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
            </div>

            <div className="p-4 bg-zinc-50 border border-zinc-200/60 rounded-xl flex flex-col space-y-1">
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wide">Integrated Pool (IGST)</span>
              <span className="font-mono font-bold text-zinc-900 text-lg">₹{kpis.breakdown?.igst?.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
            </div>

          </div>

          {/* Unified Solid Total Aggregates Footer Stripe */}
          <div className="p-4 bg-zinc-900 text-white rounded-xl flex flex-col sm:flex-row justify-between items-center text-center sm:text-left mt-6 shadow-md border border-zinc-800 gap-2">
            <div>
              <span className="text-[10px] uppercase font-bold tracking-widest text-zinc-400 block">Consolidated Tax Collected</span>
              <p className="text-[11px] text-zinc-500 max-w-sm mt-0.5">Compliance fields generated dynamically excluding voided invoice objects.</p>
            </div>
            <span className="text-xl font-bold font-mono text-white">
              ₹{kpis.taxLiability?.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>

      </div>

    </div>
  );
}