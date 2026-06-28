import { useState, useEffect } from "react";
import API from "../api/axiosInstance";
import {
  Search,
  PlusCircle,
  FileEdit,
  Trash2,
  XCircle,
  PackagePlus,
} from "lucide-react";

export default function Items() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form Panel Visibility Layout Controls
  const [showFormPanel, setShowFormPanel] = useState(true);

  // 📝 Form Fields matching backend itemSchema exactly
  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [hsnCode, setHsnCode] = useState("");
  const [category, setCategory] = useState("Pcs");
  const [price, setPrice] = useState("");
  const [gstRate, setGstRate] = useState(18);
  const [stock, setStock] = useState("");
  const [lowStockAlert, setLowStockAlert] = useState(5);

  // Operations Control Tracking States
  const [editingId, setEditingId] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchItems = async () => {
    try {
      const { data } = await API.get("/items");
      setItems(Array.isArray(data) ? data : data.items || []);
    } catch (error) {
      console.error("Error synchronizing items master catalog:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, []);

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    setFormSuccess("");
    setIsSubmitting(true);

    const itemPayload = {
      name: name.trim(),
      sku: sku.trim().toUpperCase(),
      hsnCode: hsnCode.trim(),
      category: category.trim(),
      price: Number(price) || 0,
      gstRate: Number(gstRate),
      stock: Number(stock) || 0,
      lowStockAlert: Number(lowStockAlert) || 5,
    };

    try {
      if (editingId) {
        await API.put(`/items/${editingId}`, itemPayload);
        setFormSuccess(
          "Item modifications committed successfully to master catalog.",
        );
        setEditingId(null);
        setShowFormPanel(false); // Collapse form row area following a clean configuration change
      } else {
        await API.post("/items", itemPayload);
        setFormSuccess(
          "Product registry written cleanly into database clusters.",
        );
      }

      setName("");
      setSku("");
      setHsnCode("");
      setCategory("Pcs");
      setPrice("");
      setGstRate(18);
      setStock("");
      setLowStockAlert(5);
      fetchItems();
    } catch (err) {
      setFormError(
        err.response?.data?.message || "Mongoose validation mapping rejection.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const startEditMode = (item) => {
    setFormError("");
    setFormSuccess("");
    setEditingId(item._id);
    setName(item.name);
    setSku(item.sku);
    setHsnCode(item.hsnCode || "");
    setCategory(item.category || "Pcs");
    setPrice(item.price || "");
    setGstRate(item.gstRate !== undefined ? item.gstRate : 18);
    setStock(item.stock !== undefined ? item.stock : "");
    setLowStockAlert(item.lowStockAlert !== undefined ? item.lowStockAlert : 5);
    setShowFormPanel(true);

    // Smooth auto-scroll interaction lock to header viewport position
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelEditMode = () => {
    setEditingId(null);
    setName("");
    setSku("");
    setHsnCode("");
    setCategory("Pcs");
    setPrice("");
    setGstRate(18);
    setStock("");
    setLowStockAlert(5);
    setFormError("");
  };

  const handleDeleteClick = async (id, itemName) => {
    if (
      !window.confirm(
        `Are you sure you want to permanently delete "${itemName}" from records?`,
      )
    ) {
      return;
    }
    try {
      await API.delete(`/items/${id}`);
      setFormSuccess("Product catalog profile dropped successfully.");
      if (editingId === id) cancelEditMode();
      fetchItems();
    } catch (err) {
      setFormError(
        err.response?.data?.message || "Internal server deletion rejection.",
      );
    }
  };

  const filteredItems = items.filter(
    (item) =>
      item.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.sku?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.hsnCode?.includes(searchQuery),
  );

  return (
    <div className="space-y-8">
      {/* Content Header Banner */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-linen-border pb-5 gap-4">
        <div>
          <span className="text-[12px] uppercase font-medium-ledger tracking-caption-wide text-driftwood block mb-1">
            Stock Registry
          </span>
          <h1 className="text-[36px] font-semibold-ledger tracking-display-tight text-espresso">
            Items Catalog
          </h1>
          <p className="text-[14px] text-bark mt-1">
            Manage product inventory metrics, map structural HSN/SAC profiles,
            and audit fiscal GST tax rates.
          </p>
        </div>

        {!showFormPanel && (
          <button
            type="button"
            onClick={() => {
              cancelEditMode();
              setShowFormPanel(true);
            }}
            className="h-11 px-5 bg-espresso hover:bg-burnished-gold text-pure-paper text-[13px] font-medium-ledger tracking-wide rounded-[8px] transition-all shadow-md flex items-center gap-2 cursor-pointer transform active:scale-98"
          >
            <PackagePlus className="w-4 h-4" /> Open Item Creator Form
          </button>
        )}
      </div>

      {/* Operation Feedback Banners */}
      {formError && (
        <div className="p-4 bg-cream-canvas border-l-2 border-terracotta rounded-[4px] text-[13px] font-medium-ledger">
          ⚠️ {formError}
        </div>
      )}
      {formSuccess && (
        <div className="p-4 bg-linen-border/40 border-l-2 border-espresso rounded-[4px] text-[13px] font-medium-ledger">
          {formSuccess}
        </div>
      )}

      {/* 🔄 1x1 STACK REVERSED VIEW DIRECTION PIPELINE */}
      <div className="space-y-8">
        {/* ROW BLOCK 1: Premium Full-Width Intake Form Component Panel (Stretches cleanly across the top) */}
        {showFormPanel && (
          <div className="bg-pure-paper border border-linen-border rounded-[8px] p-6 shadow-ledger-sm w-full animate-fadeIn">
            <div className="flex justify-between items-center border-b border-linen-border pb-3 mb-5">
              <div>
                <h3 className="text-base font-semibold-ledger text-espresso tracking-heading-tight flex items-center gap-2">
                  <PlusCircle className="w-4 h-4 text-driftwood" />
                  {editingId
                    ? "Update Item Record Parameters"
                    : "Catalog New Product Asset"}
                </h3>
                <p className="text-[12px] text-driftwood mt-0.5">
                  Ensure statutory parameters match your backend schema layout
                  filters.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  cancelEditMode();
                  setShowFormPanel(false);
                }}
                className="text-xs font-semibold-ledger text-espresso bg-linen-border/60 hover:bg-linen-border px-3 h-8 rounded-[6px] transition-all flex items-center gap-1 cursor-pointer"
              >
                <XCircle className="w-3.5 h-3.5" /> Close Panel
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-[11px] font-medium-ledger text-espresso tracking-caption-wide uppercase mb-1.5">
                    Item / Service Identifier Title Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full h-10 px-3 text-[13px] text-espresso bg-pure-paper border border-linen-border rounded-[8px] focus:outline-none focus:border-burnished-gold"
                    placeholder="e.g. ThinkPad X1 Carbon"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-medium-ledger text-espresso tracking-caption-wide uppercase mb-1.5">
                      SKU Identifier
                    </label>
                    <input
                      type="text"
                      required
                      value={sku}
                      onChange={(e) => setSku(e.target.value)}
                      className="w-full h-10 px-3 text-[13px] text-espresso bg-pure-paper border border-linen-border rounded-[8px] focus:outline-none focus:border-burnished-gold font-mono uppercase tracking-wide"
                      placeholder="TP-X1C"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium-ledger text-espresso tracking-caption-wide uppercase mb-1.5">
                      HSN / SAC Code Number
                    </label>
                    <input
                      type="text"
                      required
                      value={hsnCode}
                      onChange={(e) => setHsnCode(e.target.value)}
                      className="w-full h-10 px-3 text-[13px] text-espresso bg-pure-paper border border-linen-border rounded-[8px] focus:outline-none focus:border-burnished-gold font-mono"
                      placeholder="84713010"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-medium-ledger text-espresso tracking-caption-wide uppercase mb-1.5">
                      Base Accounting Category
                    </label>
                    <input
                      type="text"
                      required
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full h-10 px-3 text-[13px] text-espresso bg-pure-paper border border-linen-border rounded-[8px] focus:outline-none focus:border-burnished-gold"
                      placeholder="e.g. Hardware"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium-ledger text-espresso tracking-caption-wide uppercase mb-1.5">
                      Base Retail Price (₹ Base)
                    </label>
                    <input
                      type="number"
                      required
                      min="0"
                      step="0.01"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      className="w-full h-10 px-3 text-[13px] text-espresso bg-pure-paper border border-linen-border rounded-[8px] focus:outline-none focus:border-burnished-gold font-mono font-semibold"
                      placeholder="145000.00"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[11px] font-medium-ledger text-espresso tracking-caption-wide uppercase mb-1.5">
                      GST Rate Slab
                    </label>
                    <select
                      value={gstRate}
                      onChange={(e) => setGstRate(Number(e.target.value))}
                      className="w-full h-10 px-2 text-[13px] text-espresso bg-pure-paper border border-linen-border rounded-[8px] focus:outline-none focus:border-burnished-gold font-semibold-ledger"
                    >
                      <option value={0}>0% Exempt</option>
                      <option value={5}>5% Slab</option>
                      <option value={12}>12% Slab</option>
                      <option value={18}>18% Standard</option>
                      <option value={28}>28% Luxury</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium-ledger text-espresso tracking-caption-wide uppercase mb-1.5">
                      Initial Inflow Stock
                    </label>
                    <input
                      type="number"
                      required
                      min="0"
                      value={stock}
                      onChange={(e) => setStock(e.target.value)}
                      className="w-full h-10 px-3 text-[13px] text-espresso bg-pure-paper border border-linen-border rounded-[8px] focus:outline-none focus:border-burnished-gold"
                      placeholder="10"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium-ledger text-espresso tracking-caption-wide uppercase mb-1.5">
                      Low Stock Alert
                    </label>
                    <input
                      type="number"
                      required
                      min="0"
                      value={lowStockAlert}
                      onChange={(e) => setLowStockAlert(e.target.value)}
                      className="w-full h-10 px-3 text-[13px] text-espresso bg-pure-paper border border-linen-border rounded-[8px] focus:outline-none focus:border-burnished-gold"
                      placeholder="5"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3">
                {editingId && (
                  <button
                    type="button"
                    onClick={cancelEditMode}
                    className="h-11 px-5 border border-linen-border text-espresso font-medium-ledger text-xs uppercase tracking-wider rounded-[8px] hover:bg-zinc-50 cursor-pointer transition-colors"
                  >
                    Discard Changes
                  </button>
                )}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="h-11 px-8 bg-espresso hover:bg-burnished-gold text-pure-paper font-semibold-ledger text-xs uppercase tracking-wider rounded-[8px] shadow-md transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting
                    ? "Writing Record..."
                    : editingId
                      ? "Save System Details"
                      : "Register Item Profile"}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Control Search Configuration Bar Container */}
        <div className="flex flex-col sm:flex-row gap-4 items-center bg-cream-canvas/20 p-4 border border-linen-border rounded-[8px] w-full">
          <div className="relative w-full sm:max-w-md">
            <Search
              className="absolute left-3 top-3 w-4 h-4 text-driftwood"
              strokeWidth={1.75}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-10 pl-9 pr-4 text-[13px] text-espresso bg-pure-paper border border-linen-border rounded-[8px] focus:outline-none focus:border-burnished-gold font-medium-ledger transition-all placeholder:text-bark/50 shadow-ledger-sm"
              placeholder="Search catalog array by Item Label, SKU identifier, or HSN map..."
            />
          </div>
        </div>

        {/* ROW BLOCK 2: Full-Width Master Catalog Data Table Component (Stretches cleanly across the bottom) */}
        <div className="overflow-hidden border border-linen-border rounded-[8px] bg-pure-paper shadow-ledger-sm w-full">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-cream-canvas border-b border-linen-border text-[11px] font-medium-ledger uppercase tracking-caption-wide text-espresso h-11">
                <th className="px-4">Product Details</th>
                <th className="px-4">HSN / SKU</th>
                <th className="px-4 text-right">Pricing Structure</th>
                <th className="px-4 text-center">Tax Slab</th>
                <th className="px-4 text-center">Stock Inventory</th>
                <th className="px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-linen-border text-[13px] text-espresso">
              {loading ? (
                <tr>
                  <td
                    colSpan="6"
                    className="text-center p-12 text-driftwood animate-pulse font-medium-ledger"
                  >
                    Synchronizing Master Stock Ledger...
                  </td>
                </tr>
              ) : filteredItems.length === 0 ? (
                <tr>
                  <td
                    colSpan="6"
                    className="text-center p-12 text-driftwood font-medium-ledger"
                  >
                    No stock units cataloged under this partition.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => {
                  const basePriceVal = item.price || 0;
                  const gstSlab =
                    item.gstRate !== undefined ? item.gstRate : 18;
                  const stockLevel = item.stock !== undefined ? item.stock : 0;
                  const totalInclusivePrice =
                    basePriceVal * (1 + gstSlab / 100);

                  return (
                    <tr
                      key={item._id}
                      className={`h-16 hover:bg-cream-canvas/10 transition-colors ${editingId === item._id ? "bg-linen-border/30 animate-pulse" : ""}`}
                    >
                      <td className="px-4">
                        <span className="block font-semibold-ledger text-espresso leading-tight">
                          {item.name}
                        </span>
                        <span className="inline-block px-1.5 py-0.5 mt-1 bg-cream-canvas text-bark text-[10px] rounded-[3px] border border-linen-border font-medium-ledger uppercase tracking-wide">
                          {item.category}
                        </span>
                      </td>
                      <td className="px-4 space-y-0.5 font-mono text-[11px] text-espresso tracking-wide">
                        <span className="block uppercase font-bold">
                          SKU: {item.sku}
                        </span>
                        <span className="block text-driftwood">
                          HSN: {item.hsnCode}
                        </span>
                      </td>
                      <td className="px-4 text-right space-y-0.5">
                        <span className="block text-[13px] font-medium-ledger text-bark">
                          ₹
                          {basePriceVal.toLocaleString("en-IN", {
                            minimumFractionDigits: 2,
                          })}{" "}
                          <span className="text-[10px] text-driftwood font-normal">
                            base
                          </span>
                        </span>
                        <span className="block text-[14px] font-bold text-espresso">
                          ₹
                          {totalInclusivePrice.toLocaleString("en-IN", {
                            minimumFractionDigits: 2,
                          })}{" "}
                          <span className="text-[10px] text-burnished-gold font-medium-ledger">
                            inc. tax
                          </span>
                        </span>
                      </td>
                      <td className="px-4 text-center">
                        <span className="inline-flex items-center px-2 py-0.5 bg-linen-border text-espresso text-[11px] font-medium-ledger rounded-[4px] font-mono">
                          {gstSlab}% GST
                        </span>
                      </td>
                      <td className="px-4 text-center">
                        <span
                          className={`text-[13px] font-mono font-bold ${stockLevel <= (item.lowStockAlert || 5) ? "text-terracotta font-bold" : "text-espresso"}`}
                        >
                          {stockLevel} units
                        </span>
                      </td>
                      <td className="px-4">
                        <div className="flex items-center justify-center gap-3">
                          <button
                            type="button"
                            onClick={() => startEditMode(item)}
                            className="text-driftwood hover:text-espresso p-1.5 rounded-md hover:bg-zinc-100 cursor-pointer transition-all"
                            title="Edit Record"
                          >
                            <FileEdit className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleDeleteClick(item._id, item.name)
                            }
                            className="text-driftwood hover:text-terracotta p-1.5 rounded-md hover:bg-zinc-100 cursor-pointer transition-all"
                            title="Delete Record"
                          >
                            <Trash2 className="w-4 h-4" />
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
      </div>
    </div>
  );
}
