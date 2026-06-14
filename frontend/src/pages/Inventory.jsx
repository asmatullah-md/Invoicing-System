import { useState, useEffect } from "react";
import API from "../api/axiosInstance";
import { Search, Package, Plus, AlertTriangle, History, ArrowRightLeft, CheckCircle2 } from "lucide-react";

export default function Inventory() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  // Interaction Log States
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [inventoryLogs, setInventoryLogs] = useState([]);
  const [showMovementForm, setShowMovementForm] = useState(false);
  const [showLogsView, setShowLogsView] = useState(false);

  // Form Field States
  const [transactionType, setTransactionType] = useState("Stock In");
  const [quantity, setQuantity] = useState("");
  const [warehouseName, setWarehouseName] = useState("Main Hub");
  const [reason, setReason] = useState("Supplier Purchase");
  const [notes, setNotes] = useState("");

  const [formSuccess, setFormSuccess] = useState("");
  const [formError, setFormError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const fetchInventoryCatalog = async () => {
    try {
      setLoading(true);
      const { data } = await API.get("/items");
      setItems(Array.isArray(data) ? data : data.data || []);
    } catch (err) {
      console.error("Error reading warehouse records:", err);
      setFormError("Failed to synchronize asset inventory matrix catalog parameters.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInventoryCatalog();
  }, []);

  // Fetch Chronological Inventory Log Tracking
  const handleFetchProductLogs = async (product) => {
    try {
      setSelectedProduct(product);
      const { data } = await API.get(`/inventory/logs/${product._id}`);
      setInventoryLogs(data.data || []);
      setShowLogsView(true);
      setShowMovementForm(false);
      
      // Smooth auto-scroll behavior to jump operator view straight down to the populated logs row
      setTimeout(() => {
        document.getElementById("active-inventory-workspace")?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    } catch (err) {
      setFormError("Failed to query historical stock allocation audit trails.");
    }
  };

  // Submit Stock Movement Data Object Block
  const handleProcessMovementSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    setFormSuccess("");

    if (!quantity || Number(quantity) <= 0) {
      return setFormError("Stock change transaction quantity must be greater than zero.");
    }

    try {
      setActionLoading(true);
      await API.post("/inventory/movement", {
        productId: selectedProduct._id,
        warehouseName,
        transactionType,
        quantity: Number(quantity),
        reason,
        notes: notes.trim()
      });

      setFormSuccess(`Stock level for ${selectedProduct.name} adjusted successfully.`);
      setShowMovementForm(false);
      setQuantity("");
      setNotes("");
      fetchInventoryCatalog();
    } catch (err) {
      setFormError(err.response?.data?.message || "Stock transformation parameters rejected.");
    } finally {
      setActionLoading(false);
    }
  };

  const filteredItems = items.filter((item) => {
    const query = searchQuery.toLowerCase();
    return item.name?.toLowerCase().includes(query) || item.hsnCode?.toLowerCase().includes(query);
  });

  return (
    <div className="space-y-8">
      {/* View Title */}
      <div className="border-b border-linen-border pb-5">
        <span className="text-[11px] uppercase font-medium-ledger tracking-caption-wide text-driftwood block mb-1">
          Stock Registry
        </span>
        <h1 className="text-[36px] font-semibold-ledger tracking-display-tight text-espresso">
          Inventory Control Center
        </h1>
        <p className="text-[14px] text-bark mt-1">
          Track multi-warehouse inventory levels, adjust parameters, and view stock levels dynamically against alert thresholds.
        </p>
      </div>

      {formError && <div className="p-4 bg-red-50 text-red-800 border-l-2 border-red-600 rounded-[4px] text-[13px] font-medium-ledger">{formError}</div>}
      {formSuccess && <div className="p-4 bg-green-50 text-green-800 border-l-2 border-green-600 rounded-[4px] text-[13px] font-medium-ledger flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-green-600" /> {formSuccess}</div>}

      {/* Control Search Configuration Bar */}
      <div className="flex flex-col sm:flex-row gap-4 items-center bg-cream-canvas/20 p-4 border border-linen-border rounded-[8px]">
        <div className="relative w-full sm:max-w-md">
          <Search className="absolute left-3 top-3 w-4 h-4 text-driftwood" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-10 pl-9 pr-4 text-[13px] bg-pure-paper border border-linen-border rounded-[8px] text-espresso focus:outline-none focus:border-burnished-gold font-medium-ledger transition-all placeholder:text-bark/50 shadow-ledger-sm"
            placeholder="Search catalog stocks by title, model descriptor or HSN index..."
          />
        </div>
      </div>

      {/* 🔄 REDESIGNED 1x1 STACK LAYOUT MATRIX */}
      <div className="space-y-8">
        
        {/* Row Block 1: Master Inventory Catalog Table (Full-Width) */}
        <div className="bg-pure-paper border border-linen-border rounded-[8px] overflow-hidden shadow-ledger-sm w-full">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-cream-canvas/40 border-b border-linen-border text-[11px] font-semibold-ledger tracking-caption-wide uppercase text-espresso h-11">
                <th className="px-4">Product Asset Information</th>
                <th className="px-4 text-center">Available Stock</th>
                <th className="px-4 text-center">Threshold Alert Limit</th>
                <th className="px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-linen-border text-[13px] text-espresso">
              {loading ? (
                <tr><td colSpan="4" className="text-center py-12 text-driftwood font-medium-ledger animate-pulse">Syncing warehouse catalog ledger blocks...</td></tr>
              ) : filteredItems.length === 0 ? (
                <tr><td colSpan="4" className="text-center py-12 text-driftwood font-medium-ledger">No active items match your current parameter queries.</td></tr>
              ) : (
                filteredItems.map((item) => {
                  const alertLimit = item.lowStockThreshold || 10;
                  const isLowStock = item.stock <= alertLimit;

                  return (
                    <tr key={item._id} className={`h-14 hover:bg-cream-canvas/5 transition-colors ${isLowStock ? "bg-amber-50/20" : ""}`}>
                      <td className="px-4">
                        <span className="block font-semibold-ledger text-espresso">{item.name}</span>
                        <span className="block text-[11px] text-bark font-mono mt-0.5">HSN Code: {item.hsnCode} | Price: ₹{item.price}</span>
                      </td>
                      <td className="px-4 text-center font-mono font-bold">
                        <span className={`inline-flex px-2 py-0.5 rounded-[4px] font-sans ${isLowStock ? "bg-red-50 text-red-700 font-bold" : "text-espresso"}`}>
                          {item.stock} units
                        </span>
                      </td>
                      <td className="px-4 text-center text-driftwood font-mono">{alertLimit} units</td>
                      <td className="px-4">
                        <div className="flex items-center justify-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedProduct(item);
                              setShowMovementForm(true);
                              setShowLogsView(false);
                              setTransactionType("Stock In");
                              setReason("Supplier Purchase");
                              setTimeout(() => { document.getElementById("active-inventory-workspace")?.scrollIntoView({ behavior: "smooth" }); }, 100);
                            }}
                            className="text-espresso font-medium-ledger text-xs bg-linen-border/50 hover:bg-linen-border px-2.5 py-1 rounded-[6px] transition-all cursor-pointer shadow-xs"
                          >
                            Adjust
                          </button>
                          <button
                            type="button"
                            onClick={() => handleFetchProductLogs(item)}
                            className="text-driftwood hover:text-espresso p-1.5 cursor-pointer rounded-md hover:bg-cream-canvas/30"
                            title="Audit Stock Movement Logs"
                          >
                            <History className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Anchor point element target used for automated view scrolling alignment */}
        <div id="active-inventory-workspace" className="scroll-mt-6"></div>

        {/* Row Block 2: Interactive Operational Workspaces Panels (Loads stacked cleanly below table) */}
        {(showMovementForm || showLogsView) && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start w-full">
            
            {/* Left Multi-Column Segment Block: Dynamic Form / Logs Interface Canvas */}
            <div className="md:col-span-2 w-full">
              
              {/* Conditional Form Element Panel */}
              {showMovementForm && selectedProduct && (
                <div className="bg-pure-paper border border-linen-border rounded-[8px] p-6 shadow-ledger-sm space-y-4">
                  <div className="flex justify-between items-center border-b border-linen-border pb-3">
                    <h3 className="font-semibold-ledger text-base text-espresso uppercase tracking-wider flex items-center gap-2">
                      <ArrowRightLeft className="w-4 h-4 text-driftwood" /> Alter Stock Asset Ledger
                    </h3>
                    <button type="button" onClick={() => setShowMovementForm(false)} className="text-driftwood hover:text-espresso text-xs font-semibold-ledger">Close Panel</button>
                  </div>

                  <div className="text-xs bg-cream-canvas/30 p-3.5 rounded-[6px] border border-linen-border grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <p className="text-bark">Asset Name: <span className="font-semibold-ledger text-espresso">{selectedProduct.name}</span></p>
                    <p className="text-bark sm:text-right">Current Available Stock: <span className="font-mono text-espresso font-bold bg-pure-paper px-2 py-0.5 rounded border border-linen-border/40">{selectedProduct.stock} items</span></p>
                  </div>

                  <form onSubmit={handleProcessMovementSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-[11px] font-medium-ledger text-espresso uppercase mb-1">Direction</label>
                        <select
                          value={transactionType}
                          onChange={(e) => {
                            setTransactionType(e.target.value);
                            setReason(e.target.value === "Stock In" ? "Supplier Purchase" : e.target.value === "Stock Out" ? "Customer Sale" : "Audit Correction");
                          }}
                          className="w-full h-10 px-2 text-[13px] bg-pure-paper border border-linen-border rounded-[6px] text-espresso focus:outline-none focus:border-burnished-gold"
                        >
                          <option value="Stock In">Stock In</option>
                          <option value="Stock Out">Stock Out</option>
                          <option value="Adjustment">Adjustment</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium-ledger text-espresso uppercase mb-1">Quantity Count</label>
                        <input
                          type="number" required min="1" value={quantity}
                          onChange={(e) => setQuantity(e.target.value)}
                          className="w-full h-10 px-3 text-[13px] bg-pure-paper border border-linen-border rounded-[6px] focus:outline-none focus:border-burnished-gold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium-ledger text-espresso uppercase mb-1">Warehouse Location</label>
                        <input
                          type="text" required value={warehouseName}
                          onChange={(e) => setWarehouseName(e.target.value)}
                          className="w-full h-10 px-3 text-[13px] bg-pure-paper border border-linen-border rounded-[6px] focus:outline-none focus:border-burnished-gold"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium-ledger text-espresso uppercase mb-1">Fulfillment Allocation Reason</label>
                      <select
                        value={reason} onChange={(e) => setReason(e.target.value)}
                        className="w-full h-10 px-2 text-[13px] bg-pure-paper border border-linen-border rounded-[6px] text-espresso focus:outline-none focus:border-burnished-gold"
                      >
                        {transactionType === "Stock In" && <option value="Supplier Purchase">Supplier Purchase Intake</option>}
                        {transactionType === "Stock Out" && <option value="Customer Sale">Customer Sale Outflow</option>}
                        <option value="Audit Correction">Audit Inventory Correction</option>
                        <option value="Damaged Goods">Damaged / Expired Asset Goods</option>
                        <option value="Internal Use">Internal Enterprise Operational Use</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium-ledger text-espresso uppercase mb-1">Transaction Log Memo Description</label>
                      <textarea
                        rows="3" value={notes} onChange={(e) => setNotes(e.target.value)}
                        className="w-full p-2.5 text-[13px] bg-pure-paper border border-linen-border rounded-[6px] focus:outline-none focus:border-burnished-gold placeholder:text-bark/40"
                        placeholder="Provide transactional context descriptions parameters..."
                      />
                    </div>

                    <div className="flex justify-end pt-2">
                      <button type="submit" disabled={actionLoading} className="h-11 px-6 bg-espresso text-pure-paper font-semibold-ledger text-xs uppercase tracking-wider rounded-[6px] shadow-sm hover:bg-espresso/90 disabled:opacity-40 cursor-pointer transition-colors">
                        {actionLoading ? "Processing Stock Mutation..." : "Commit Stock Transformation"}
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* Conditional History Logs Audit Roster Panel */}
              {showLogsView && selectedProduct && (
                <div className="bg-pure-paper border border-linen-border rounded-[8px] p-6 shadow-ledger-sm space-y-4">
                  <div className="flex justify-between items-center border-b border-linen-border pb-3">
                    <h3 className="font-semibold-ledger text-base text-espresso uppercase tracking-wider flex items-center gap-1.5">
                      <History className="w-4 h-4 text-driftwood" /> Chronological Audit Roster
                    </h3>
                    <button type="button" onClick={() => setShowLogsView(false)} className="text-driftwood hover:text-espresso text-xs font-semibold-ledger">Close Logs</button>
                  </div>

                  <p className="text-xs text-bark font-mono">Product Target Context: <span className="text-espresso font-semibold-ledger font-sans text-sm">{selectedProduct.name}</span></p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[400px] overflow-y-auto pr-1">
                    {inventoryLogs.length === 0 ? (
                      <p className="text-center text-xs text-driftwood font-medium-ledger py-12 col-span-2">No localized logging entries found matching this product context.</p>
                    ) : (
                      inventoryLogs.map((log, lIdx) => {
                        const typeColors = log.transactionType === "Stock In" ? "bg-green-50 text-green-800 border-green-200" : log.transactionType === "Stock Out" ? "bg-red-50 text-red-800 border-red-200" : "bg-amber-50 text-amber-800 border-amber-200";
                        return (
                          <div key={log._id || lIdx} className="p-4 bg-cream-canvas/10 border border-linen-border rounded-[8px] space-y-2 flex flex-col justify-between shadow-xs">
                            <div className="flex justify-between items-center">
                              <span className={`px-2 py-0.5 text-[11px] font-bold uppercase rounded border ${typeColors}`}>
                                {log.transactionType}
                              </span>
                              <span className="text-[13px] font-mono font-bold text-espresso">
                                {log.quantityChanged > 0 ? `+${log.quantityChanged}` : log.quantityChanged} units
                              </span>
                            </div>
                            <div className="text-[12px] space-y-0.5 text-bark">
                              <p><b>Reason:</b> {log.reason}</p>
                              <p><b>Warehouse:</b> {log.warehouseName}</p>
                              {log.notes && <p className="text-driftwood mt-1.5 p-2 bg-pure-paper rounded border border-linen-border/40 font-mono text-[11px]">Memo: {log.notes}</p>}
                            </div>
                            <div className="flex justify-between text-[10px] text-driftwood/70 pt-2 border-t border-linen-border/40 mt-1">
                              <span>By: {log.performedBy?.name || "Staff Operator"}</span>
                              <span>Post Stock: {log.postMovementStock}</span>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

            </div>

            {/* Right Sticky Summary Sidebar Guide Card (1-Column Span) */}
            <div className="w-full bg-espresso text-pure-paper p-6 rounded-[8px] space-y-4 shadow-ledger-md">
              <h4 className="text-[12px] uppercase tracking-caption-wide font-medium-ledger text-driftwood border-b border-linen-border/20 pb-2">
                Warehouse Safety Rules
              </h4>
              <p className="text-[13px] text-pure-paper/80 leading-relaxed">
                Stock movement operations executed inside this workspace canvas alter current core production items catalog levels immediately. 
              </p>
              <div className="p-3 bg-pure-paper/5 rounded-[6px] border border-pure-paper/10 text-xs text-driftwood leading-normal">
                ⚠️ Negative mutations triggering stock quantities to drop below configured warning limit settings will fire immediate electronic mail auto-dispatches.
              </div>
            </div>

          </div>
        )}

      </div>
    </div>
  );
}