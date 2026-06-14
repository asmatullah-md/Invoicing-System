import { useState, useEffect } from "react";
import API from "../api/axiosInstance";
import {
  Search,
  PlusCircle,
  FileEdit,
  Trash2,
  XCircle,
} from "lucide-react";

export default function Items() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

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
      category: category,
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
      {/* Content Header */}
      <div className="border-b border-linen-border pb-5">
        <span className="text-[12px] uppercase font-medium-ledger tracking-caption-wide text-driftwood block mb-1">
          Stock Registry
        </span>
        <h1 className="text-[36px] font-semibold-ledger tracking-display-tight text-espresso">
          Items Catalog
        </h1>
        <p className="text-[14px] text-bark mt-1">
          Manage product inventory metrics, map structural HSN/SAC profiles, and
          audit fiscal GST tax rates.
        </p>
      </div>

      {/* Main Grid Layout Partition */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Left Input Form Panel */}
        <div className="bg-pure-paper border border-linen-border rounded-[8px] p-6 space-y-5 shadow-ledger-sm">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-[16px] font-semibold-ledger text-espresso tracking-heading-tight flex items-center gap-2">
                <PlusCircle className="w-4 h-4 text-driftwood" />
                {editingId ? "Update Item Record" : "Catalog New Item"}
              </h3>
              <p className="text-[12px] text-driftwood mt-0.5">
                Ensure fields conform to internal database validation indices.
              </p>
            </div>
            {editingId && (
              <button
                onClick={cancelEditMode}
                className="text-[11px] font-medium-ledger text-terracotta hover:underline cursor-pointer flex items-center gap-1"
              >
                <XCircle className="w-3 h-3" /> Cancel
              </button>
            )}
          </div>

          {formError && (
            <div className="p-3 bg-cream-canvas border-l-2 border-terracotta rounded-[4px]">
              <p className="text-[12px] text-espresso font-medium-ledger">
                {formError}
              </p>
            </div>
          )}

          {formSuccess && (
            <div className="p-3 bg-linen-border/40 border-l-2 border-espresso rounded-[4px]">
              <p className="text-[12px] text-espresso font-medium-ledger">
                {formSuccess}
              </p>
            </div>
          )}

          <form onSubmit={handleFormSubmit} className="space-y-4">
            <div>
              <label className="block text-[11px] font-medium-ledger text-espresso tracking-caption-wide uppercase mb-1.5">
                Item / Service Name Label
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-10 px-3 text-[13px] text-espresso bg-pure-paper border border-linen-border rounded-[8px] focus:outline-none focus:border-burnished-gold transition-colors"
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
                  className="w-full h-10 px-3 text-[13px] text-espresso bg-pure-paper border border-linen-border rounded-[8px] focus:outline-none focus:border-burnished-gold transition-colors font-mono uppercase"
                  placeholder="TP-X1C"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium-ledger text-espresso tracking-caption-wide uppercase mb-1.5">
                  HSN / SAC Code
                </label>
                <input
                  type="text"
                  required
                  value={hsnCode}
                  onChange={(e) => setHsnCode(e.target.value)}
                  className="w-full h-10 px-3 text-[13px] text-espresso bg-pure-paper border border-linen-border rounded-[8px] focus:outline-none focus:border-burnished-gold transition-colors font-mono"
                  placeholder="84713010"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-medium-ledger text-espresso tracking-caption-wide uppercase mb-1.5">
                  Base Category
                </label>
                <input
                  type="text"
                  required
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full h-10 px-3 text-[13px] text-espresso bg-pure-paper border border-linen-border rounded-[8px] focus:outline-none focus:border-burnished-gold transition-colors"
                  placeholder="e.g. Hardware"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium-ledger text-espresso tracking-caption-wide uppercase mb-1.5">
                  Base Price (INR)
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  step="0.01"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full h-10 px-3 text-[13px] text-espresso bg-pure-paper border border-linen-border rounded-[8px] focus:outline-none focus:border-burnished-gold transition-colors"
                  placeholder="145000.00"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-medium-ledger text-espresso tracking-caption-wide uppercase mb-1.5">
                  GST Rate Slab
                </label>
                <select
                  value={gstRate}
                  onChange={(e) => setGstRate(Number(e.target.value))}
                  className="w-full h-10 px-2 text-[13px] text-espresso bg-pure-paper border border-linen-border rounded-[8px] focus:outline-none focus:border-burnished-gold transition-colors font-medium-ledger"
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
                  Initial Stock Level
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className="w-full h-10 px-3 text-[13px] text-espresso bg-pure-paper border border-linen-border rounded-[8px] focus:outline-none focus:border-burnished-gold transition-colors"
                  placeholder="10"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-10 bg-amber-signal hover:bg-burnished-gold text-espresso font-medium-ledger text-[15px] rounded-[8px] shadow-ledger-cta focus:outline-none transition-all flex items-center justify-center cursor-pointer"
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

        {/* Right Ledger Table Column View */}
        <div className="lg:col-span-2 space-y-4">
          <div className="relative">
            <Search
              className="absolute left-3 top-3 w-4 h-4 text-driftwood"
              strokeWidth={1.75}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-10 pl-9 pr-4 text-[13px] text-espresso bg-pure-paper border border-linen-border rounded-[8px] focus:outline-none focus:border-burnished-gold transition-colors"
              placeholder="Search catalog array by Item Label, SKU identifier, or HSN map..."
            />
          </div>

          <div className="overflow-hidden border border-linen-border rounded-[8px] bg-pure-paper shadow-ledger-sm">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-cream-canvas border-b border-linen-border text-[11px] font-medium-ledger uppercase tracking-caption-wide text-espresso h-10">
                  <th className="px-4 py-2">Product Details</th>
                  <th className="px-4 py-2">HSN / SKU</th>
                  <th className="px-4 py-2 text-right">Pricing Structure</th>
                  <th className="px-4 py-2 text-center">Tax Slab</th>
                  <th className="px-4 py-2 text-center">Stock Inventory</th>
                  <th className="px-4 py-2 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-linen-border text-[13px]">
                {loading ? (
                  <tr>
                    <td
                      colSpan="6"
                      className="text-center p-8 text-driftwood animate-pulse"
                    >
                      Synchronizing Master Stock Ledger...
                    </td>
                  </tr>
                ) : filteredItems.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="text-center p-8 text-driftwood">
                      No stock units cataloged under this profile partition.
                    </td>
                  </tr>
                ) : (
                  filteredItems.map((item) => {
                    const basePriceVal = item.price || 0;
                    const gstSlab =
                      item.gstRate !== undefined ? item.gstRate : 18;
                    const stockLevel =
                      item.stock !== undefined ? item.stock : 0;

                    // 💸 Compute Total Inclusive Final Price via Statutory Multipliers
                    const totalInclusivePrice =
                      basePriceVal * (1 + gstSlab / 100);

                    return (
                      <tr
                        key={item._id}
                        className={`h-16 hover:bg-cream-canvas/30 transition-colors ${editingId === item._id ? "bg-honey-wash/20" : ""}`}
                      >
                        <td className="px-4 py-2">
                          <span className="block font-semibold-ledger text-espresso leading-tight">
                            {item.name}
                          </span>
                          <span className="inline-block px-1.5 py-0.5 mt-1 bg-cream-canvas text-bark text-[10px] rounded-[3px] border border-linen-border font-medium-ledger">
                            {item.category}
                          </span>
                        </td>
                        <td className="px-4 py-2 space-y-0.5">
                          <span className="block font-mono text-[11px] text-espresso tracking-wider uppercase">
                            SKU: {item.sku}
                          </span>
                          <span className="block font-mono text-[11px] text-driftwood">
                            HSN: {item.hsnCode}
                          </span>
                        </td>
                        <td className="px-4 py-2 text-right space-y-0.5">
                          {/* Top Metric: Base Value Label */}
                          <span className="block text-[13px] font-medium-ledger text-bark">
                            ₹
                            {basePriceVal.toLocaleString("en-IN", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}{" "}
                            <span className="text-[10px] text-driftwood font-regular">
                              base
                            </span>
                          </span>
                          {/* Bottom Metric: Total Price Inclusive of GST Slab */}
                          <span className="block text-[14px] font-semibold-ledger text-espresso">
                            ₹
                            {totalInclusivePrice.toLocaleString("en-IN", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}{" "}
                            <span className="text-[10px] text-burnished-gold font-medium-ledger">
                              inc. tax
                            </span>
                          </span>
                        </td>
                        <td className="px-4 py-2 text-center">
                          <span className="inline-flex items-center gap-0.5 px-2 py-0.5 bg-linen-border text-espresso text-[11px] font-medium-ledger rounded-[4px]">
                            {gstSlab}% GST
                          </span>
                        </td>
                        <td className="px-4 py-2 text-center">
                          <span
                            className={`text-[13px] font-medium-ledger ${stockLevel <= (item.lowStockAlert || 5) ? "text-terracotta font-semibold-ledger" : "text-espresso"}`}
                          >
                            {stockLevel} units
                          </span>
                        </td>
                        <td className="px-4 py-2">
                          <div className="flex items-center justify-center gap-3">
                            <button
                              onClick={() => startEditMode(item)}
                              className="text-driftwood hover:text-espresso transition-colors cursor-pointer"
                              title="Edit Record"
                            >
                              <FileEdit
                                className="w-4 h-4"
                                strokeWidth={1.75}
                              />
                            </button>
                            <button
                              onClick={() =>
                                handleDeleteClick(item._id, item.name)
                              }
                              className="text-driftwood hover:text-terracotta transition-colors cursor-pointer"
                              title="Delete Record"
                            >
                              <Trash2 className="w-4 h-4" strokeWidth={1.75} />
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
    </div>
  );
}
