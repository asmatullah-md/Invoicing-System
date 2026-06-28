import { useState, useEffect } from "react";
import API from "../api/axiosInstance";
import {
  Search,
  FileText,
  Download,
  CheckCircle,
  XCircle,
  CreditCard,
  History,
  Bell,
  SlidersHorizontal,
  Plus,
  UserPlus,
  PackagePlus,
  PlusCircle
} from "lucide-react";

export default function InvoiceManagement() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  // 📝 Active Masters Lists for Invoice Generation Dropdowns
  const [masterCustomers, setMasterCustomers] = useState([]);
  const [masterItems, setMasterItems] = useState([]);

  // 🛠️ Main Invoice Creation Form Wizard States
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [selectedItemsList, setSelectedItemsList] = useState([{ productId: "", quantity: 1 }]);
  const [sendEmailNotification, setSendEmailNotification] = useState(false);

  // Quick-Add Modal Toggles
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [showItemModal, setShowItemModal] = useState(false);

  // Dynamic Modals Form States: Customer Add Form
  const [custName, setCustName] = useState("");
  const [custGstin, setCustGstin] = useState("");
  const [custEmail, setCustEmail] = useState("");
  const [custPhone, setCustPhone] = useState("");

  // Dynamic Modals Form States: Item Add Form
  const [itemName, setItemName] = useState("");
  const [itemSku, setItemSku] = useState("");
  const [itemHsn, setItemHsn] = useState("");
  const [itemCategory, setItemCategory] = useState("Pcs");
  const [itemPrice, setItemPrice] = useState("");
  const [itemGstRate, setItemGstRate] = useState(18);
  const [itemStock, setItemStock] = useState("");

  // Interaction Payment Modals States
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

  const fetchDropdownMasters = async () => {
    try {
      const [custRes, itemsRes] = await Promise.all([
        API.get("/customers"),
        API.get("/items")
      ]);
      setMasterCustomers(Array.isArray(custRes.data) ? custRes.data : custRes.data.customers || []);
      setMasterItems(Array.isArray(itemsRes.data) ? itemsRes.data : itemsRes.data.items || []);
    } catch (err) {
      console.error("Error pooling validation master dropdown segments:", err);
    }
  };

  useEffect(() => {
    fetchInvoices();
    fetchDropdownMasters();
  }, []);

  // 📝 Submit Handler for a New Generated Invoice
  const handleCreateInvoiceSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    setActionLoading(true);

    const parsedItemsInput = selectedItemsList.filter(i => i.productId !== "");
    if (parsedItemsInput.length === 0) {
      setErrorMsg("Please map at least one operational item profile to this invoice record.");
      setActionLoading(false);
      return;
    }

    try {
      await API.post("/invoices", {
        customerId: selectedCustomerId,
        itemsInput: parsedItemsInput,
        dueDate,
        sendEmailNotification
      });

      setSuccessMsg("Tax Invoice minted cleanly to database clusters.");
      setShowCreateForm(false);
      setSelectedCustomerId("");
      setDueDate("");
      setSelectedItemsList([{ productId: "", quantity: 1 }]);
      setSendEmailNotification(false);
      fetchInvoices();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to mint legal invoice ledger entry.");
    } finally {
      setActionLoading(false);
    }
  };

  // ➕ Inline Master Creation: Customer
  const handleQuickCustomerSubmit = async (e) => {
    e.preventDefault();
    try {
      const { data } = await API.post("/customers", {
        name: custName.trim(),
        gstin: custGstin.trim().toUpperCase(),
        email: custEmail.trim(),
        phone: custPhone.trim()
      });
      setSuccessMsg("Customer account registered cleanly inline.");
      setMasterCustomers(prev => [...prev, data]);
      setSelectedCustomerId(data._id); // Auto-select created profile
      setShowCustomerModal(false);
      setCustName(""); setCustGstin(""); setCustEmail(""); setCustPhone("");
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Inline customer validation check rejection.");
    }
  };

  // ➕ Inline Master Creation: Item Product Unit
  const handleQuickItemSubmit = async (e) => {
    e.preventDefault();
    try {
      const { data } = await API.post("/items", {
        name: itemName.trim(),
        sku: itemSku.trim().toUpperCase(),
        hsnCode: itemHsn.trim(),
        category: itemCategory,
        price: Number(itemPrice),
        gstRate: Number(itemGstRate),
        stock: Number(itemStock)
      });
      setSuccessMsg("Product unit logged cleanly into system catalog.");
      setMasterItems(prev => [...prev, data]);
      setShowItemModal(false);
      setItemName(""); setItemSku(""); setItemHsn(""); setItemPrice(""); setItemStock("");
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Inline catalog tracking validation rejection.");
    }
  };

  // Row Manipulation helpers inside invoice creation state context arrays
  const addItemRow = () => setSelectedItemsList([...selectedItemsList, { productId: "", quantity: 1 }]);
  const updateItemRowValue = (index, field, value) => {
    const updated = [...selectedItemsList];
    updated[index][field] = value;
    setSelectedItemsList(updated);
  };
  const removeItemRow = (index) => {
    if (selectedItemsList.length === 1) return;
    setSelectedItemsList(selectedItemsList.filter((_, idx) => idx !== index));
  };

  // Native PDF Download and payment handlers
  const handleDownloadPDF = async (id, invoiceNum) => {
    try {
      const response = await API.get(`/invoices/${id}/download`, { responseType: "blob" });
      const fileUrl = window.URL.createObjectURL(new Blob([response.data], { type: "application/pdf" }));
      const downloadAnchor = document.createElement("a");
      downloadAnchor.href = fileUrl;
      downloadAnchor.setAttribute("download", `${invoiceNum}.pdf`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
    } catch (error) {
      setErrorMsg("Failed to stream PDF binary document down.");
    }
  };

  const handleCancelInvoice = async (id) => {
    if (!window.confirm("Are you sure you want to permanently cancel this invoice? This will roll back stock levels automatically.")) return;
    try {
      setActionLoading(true);
      await API.patch(`/invoices/${id}/cancel`);
      setSuccessMsg("Invoice transaction voided cleanly. Inventory numbers reverted.");
      fetchInvoices();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to cancel target invoice ledger entry.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleTriggerReminder = async (id) => {
    try {
      setActionLoading(true);
      await API.post(`/payments/reminder/${id}`);
      setSuccessMsg("Payment reminder notice dispatched directly to registered address.");
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Internal transmission failure on reminder dispatch.");
    } finally {
      setActionLoading(false);
    }
  };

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

  const handleRecordPaymentSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg(""); setSuccessMsg("");
    if (paymentMethod !== "Cash" && !transactionReference.trim()) {
      return setErrorMsg("Electronic payment methods require a transaction reference string.");
    }

    try {
      setActionLoading(true);
      await API.post("/payments/record", {
        invoiceId: activeInvoice._id,
        amountPaid: Number(amountPaid),
        paymentMethod,
        transactionReference: paymentMethod === "Cash" ? undefined : transactionReference.trim(),
        notes: notes.trim(),
        collectedBy: "6a2083cb15983efc20ddf9b7",
      });

      setSuccessMsg(`Collection receipt of ₹${Number(amountPaid).toFixed(2)} posted cleanly.`);
      setShowPaymentForm(false); setAmountPaid(""); setTransactionReference(""); setNotes("");
      fetchInvoices();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Rejection occurred during collection routing.");
    } finally {
      setActionLoading(false);
    }
  };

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
    <div className="space-y-8 relative">
      
      {/* Header View Banner Block Layout */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-linen-border pb-5 gap-4">
        <div>
          <span className="text-[12px] uppercase font-medium-ledger tracking-caption-wide text-driftwood block mb-1">
            Accounts Receivable Ledger
          </span>
          <h1 className="text-[36px] font-semibold-ledger tracking-display-tight text-espresso">
            Invoice Management
          </h1>
          <p className="text-[14px] text-bark mt-1">
            Audit multi-tenant core accounts channels, handle payment processing workflows, and track turnovers.
          </p>
        </div>

        {!showCreateForm && (
          <button
            type="button"
            onClick={() => setShowCreateForm(true)}
            className="h-11 px-5 bg-espresso hover:bg-burnished-gold text-pure-paper text-[13px] font-medium-ledger tracking-wide rounded-[8px] transition-all shadow-md flex items-center gap-2 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" /> Create Tax Invoice
          </button>
        )}
      </div>

      {/* Operation Feedback Alert Hooks */}
      {errorMsg && <div className="p-4 bg-red-50 text-red-800 border-l-2 border-red-600 rounded-[4px] text-[13px] font-medium-ledger">⚠️ {errorMsg}</div>}
      {successMsg && <div className="p-4 bg-green-50 text-green-800 border-l-2 border-green-600 rounded-[4px] text-[13px] font-medium-ledger flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-600" /> {successMsg}</div>}

      {/* 🔄 ON-TOP INVOICE CREATION WORKSPACE PANEL */}
      {showCreateForm && (
        <div className="bg-pure-paper border border-linen-border rounded-[8px] p-6 shadow-ledger-sm w-full animate-fadeIn">
          <div className="flex justify-between items-center border-b border-linen-border pb-3 mb-5">
            <div>
              <h3 className="text-base font-semibold-ledger text-espresso tracking-heading-tight flex items-center gap-2">
                <FileText className="w-4 h-4 text-driftwood" /> Draft Legal Tax Invoice
              </h3>
              <p className="text-[12px] text-driftwood mt-0.5">Compile transactional parameters for system computation.</p>
            </div>
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="text-xs font-semibold-ledger text-espresso bg-linen-border/60 hover:bg-linen-border px-3 h-8 rounded-[6px] transition-all flex items-center gap-1 cursor-pointer"
            >
              <XCircle className="w-3.5 h-3.5" /> Collapse Form
            </button>
          </div>

          <form onSubmit={handleCreateInvoiceSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-end">
              {/* Dropdown Customer Profile Selection Input Field */}
              <div className="space-y-1.5 relative">
                <div className="flex justify-between items-center">
                  <label className="block text-[11px] font-medium-ledger text-espresso tracking-caption-wide uppercase">
                    Select Customer Entity Profile
                  </label>
                  {/* Inline Creation Action Icon */}
                  <button
                    type="button"
                    onClick={() => setShowCustomerModal(true)}
                    className="text-[11px] text-burnished-gold hover:text-espresso font-semibold-ledger flex items-center gap-0.5 cursor-pointer"
                  >
                    <UserPlus className="w-3 h-3" /> Quick-Add Customer
                  </button>
                </div>
                <select
                  required value={selectedCustomerId}
                  onChange={(e) => setSelectedCustomerId(e.target.value)}
                  className="w-full h-10 px-2 text-[13px] text-espresso bg-pure-paper border border-linen-border rounded-[8px] focus:outline-none focus:border-burnished-gold font-medium-ledger"
                >
                  <option value="">-- Choose Corporate Target Account --</option>
                  {masterCustomers.map(c => (
                    <option key={c._id} value={c._id}>{c.name} ({c.gstin})</option>
                  ))}
                </select>
              </div>

              {/* Settlement Due Boundary Calender Selection Box */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-medium-ledger text-espresso tracking-caption-wide uppercase">
                  Statement Settlement Due Date
                </label>
                <input
                  type="date" required value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full h-10 px-3 text-[13px] text-espresso bg-pure-paper border border-linen-border rounded-[8px] focus:outline-none focus:border-burnished-gold"
                />
              </div>
            </div>

            {/* Sub Table Matrix: Product Item Rows Configuration Fields */}
            <div className="space-y-3">
              <div className="flex justify-between items-center border-b border-linen-border/60 pb-2">
                <span className="text-[11px] uppercase font-bold tracking-wider text-driftwood">Line Item Distribution Registry</span>
                <button
                  type="button" onClick={addItemRow}
                  className="text-[11px] font-semibold-ledger bg-espresso text-pure-paper hover:bg-burnished-gold px-3 h-7 rounded-[4px] flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Plus className="w-3 h-3" /> Add Product Row
                </button>
              </div>

              {selectedItemsList.map((itemRow, index) => (
                <div key={index} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center animate-fadeIn">
                  <div className="md:col-span-6 space-y-1">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] uppercase font-bold text-driftwood">Select Item/Asset</span>
                      {index === 0 && (
                        <button
                          type="button" onClick={() => setShowItemModal(true)}
                          className="text-[10px] font-bold text-burnished-gold flex items-center gap-0.5 cursor-pointer"
                        >
                          <PackagePlus className="w-2.5 h-2.5" /> Add New Item
                        </button>
                      )}
                    </div>
                    <select
                      value={itemRow.productId}
                      onChange={(e) => updateItemRowValue(index, "productId", e.target.value)}
                      className="w-full h-9 px-2 text-[13px] text-espresso bg-pure-paper border border-linen-border rounded-[6px] focus:outline-none"
                    >
                      <option value="">-- Choose Product SKU Profile --</option>
                      {masterItems.map(i => (
                        <option key={i._id} value={i._id}>{i.name} (₹{i.price} | {i.gstRate}% GST)</option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-4 space-y-1">
                    <span className="text-[10px] uppercase font-bold text-driftwood block">Quantity Level</span>
                    <input
                      type="number" min="1" value={itemRow.quantity}
                      onChange={(e) => updateItemRowValue(index, "quantity", e.target.value)}
                      className="w-full h-9 px-3 text-[13px] bg-pure-paper border border-linen-border rounded-[6px] focus:outline-none"
                    />
                  </div>

                  <div className="md:col-span-2 text-center pt-4">
                    <button
                      type="button" disabled={selectedItemsList.length === 1}
                      onClick={() => removeItemRow(index)}
                      className="text-[11px] font-medium-ledger text-terracotta hover:underline cursor-pointer disabled:opacity-30"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Email automation notification checkpoint toggle field box */}
            <div className="flex items-center gap-2 p-3 bg-cream-canvas/30 border border-linen-border rounded-[6px]">
              <input
                type="checkbox" id="sendEmailCheckbox" checked={sendEmailNotification}
                onChange={(e) => setSendEmailNotification(e.target.checked)}
                className="w-4 h-4 accent-espresso"
              />
              <label htmlFor="sendEmailCheckbox" className="text-xs font-semibold-ledger text-espresso select-none cursor-pointer">
                Auto-Dispatch GSTR compliant legal invoice copy directly to recipient email gateway via SSL
              </label>
            </div>

            <div className="flex justify-end gap-3 border-t border-linen-border pt-4">
              <button
                type="button" onClick={() => setShowCreateForm(false)}
                className="h-10 px-5 border border-linen-border font-medium-ledger text-xs uppercase tracking-wider rounded-[8px] hover:bg-zinc-50 cursor-pointer"
              >
                Discard Draft
              </button>
              <button
                type="submit" disabled={actionLoading}
                className="h-10 px-8 bg-espresso hover:bg-burnished-gold text-pure-paper font-semibold-ledger text-xs uppercase tracking-wider rounded-[8px] shadow-md disabled:opacity-40 cursor-pointer"
              >
                {actionLoading ? "Processing Record..." : "Compile & Mint Invoice"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Control Filter Configurations Row Banner */}
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between bg-pure-paper border border-linen-border p-4 rounded-[8px] shadow-ledger-sm w-full">
        <div className="relative w-full sm:max-w-md">
          <Search className="absolute left-3 top-3 w-4 h-4 text-driftwood" />
          <input
            type="text" value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-10 pl-9 pr-4 text-[13px] bg-pure-paper border border-linen-border rounded-[8px] text-espresso focus:outline-none focus:border-burnished-gold font-medium-ledger transition-all"
            placeholder="Search roster logs via Ref Code, Customer name, or GSTIN tag..."
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
          <SlidersHorizontal className="w-3.5 h-3.5 text-driftwood" />
          <select
            value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 px-3 text-[13px] bg-pure-paper border border-linen-border rounded-[8px] text-espresso font-semibold-ledger focus:outline-none w-full sm:w-auto"
          >
            <option value="All">All Status Filters</option>
            <option value="Unpaid">Unpaid Statements</option>
            <option value="Partially Paid">Partially Paid Records</option>
            <option value="Paid">Fully Paid Logs</option>
            <option value="Cancelled">Cancelled/Voided Entries</option>
          </select>
        </div>
      </div>

      {/* Dynamic Payment Workspace Forms Drawer Layouts */}
      {showPaymentForm && activeInvoice && (
        <div className="bg-pure-paper border border-linen-border rounded-[8px] p-6 shadow-ledger-sm space-y-4 animate-fadeIn w-full">
          <div className="flex justify-between items-center border-b border-linen-border pb-3">
            <h3 className="font-semibold-ledger text-sm text-espresso uppercase tracking-wider flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-driftwood" /> Capture Installment Collection
            </h3>
            <button
              type="button" onClick={() => setShowPaymentForm(false)}
              className="text-espresso hover:bg-linen-border text-xs font-semibold-ledger bg-linen-border/50 px-3 h-8 rounded-[6px]"
            >
              Close Panel
            </button>
          </div>
          
          <form onSubmit={handleRecordPaymentSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-driftwood uppercase mb-1">Collection Amount (INR)</label>
                <input
                  type="number" required min="1" step="0.01" value={amountPaid}
                  onChange={(e) => setAmountPaid(e.target.value)}
                  className="w-full h-10 px-3 text-[13px] bg-pure-paper border border-linen-border rounded-[8px] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-driftwood uppercase mb-1">Payment Route Method</label>
                <select
                  value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full h-10 px-2 text-[13px] bg-pure-paper border border-linen-border rounded-[8px] font-medium-ledger focus:outline-none"
                >
                  <option value="UPI">UPI Payment Transfer</option>
                  <option value="NEFT">NEFT Bank Settlement</option>
                  <option value="Cash">Cash Ledger Inflow</option>
                </select>
              </div>
              {paymentMethod !== "Cash" && (
                <div>
                  <label className="block text-[11px] font-bold text-driftwood uppercase mb-1">UTR Reference String</label>
                  <input
                    type="text" required value={transactionReference}
                    onChange={(e) => setTransactionReference(e.target.value)}
                    className="w-full h-10 px-3 text-[13px] bg-pure-paper border border-linen-border rounded-[8px] font-mono uppercase focus:outline-none"
                    placeholder="e.g. UPI00129304"
                  />
                </div>
              )}
            </div>
            <div className="flex justify-end">
              <button type="submit" disabled={actionLoading} className="h-10 px-6 bg-espresso text-pure-paper font-semibold-ledger uppercase tracking-wider text-xs rounded-[8px] hover:bg-burnished-gold cursor-pointer">
                Post Receipt Entry
              </button>
            </div>
          </form>
        </div>
      )}

      {showHistory && activeInvoice && (
        <div className="bg-pure-paper border border-linen-border rounded-[8px] p-6 shadow-ledger-sm space-y-4 animate-fadeIn w-full">
          <div className="flex justify-between items-center border-b border-linen-border pb-3">
            <h3 className="font-semibold-ledger text-sm text-espresso uppercase tracking-wider flex items-center gap-2">
              <History className="w-4 h-4 text-driftwood" /> Payment History Audit Trail
            </h3>
            <button type="button" onClick={() => setShowHistory(false)} className="text-xs bg-linen-border/50 px-3 h-8 rounded-[6px] font-semibold-ledger text-espresso">Close Panel</button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-h-[300px] overflow-y-auto">
            {paymentHistory.map((p, i) => (
              <div key={i} className="p-3 bg-cream-canvas/20 border border-linen-border rounded-[8px] space-y-1 text-xs font-mono text-espresso">
                <div className="flex justify-between font-bold font-sans">
                  <span>₹{p.amountPaid}</span>
                  <span className="text-[10px] uppercase text-driftwood">{p.paymentMethod}</span>
                </div>
                {p.transactionReference && <p className="text-[11px] text-bark">UTR: {p.transactionReference}</p>}
                <p className="text-[10px] text-driftwood font-sans pt-1 border-t border-linen-border/60 mt-1">{new Date(p.paymentDate).toLocaleDateString("en-IN")} - {p.status}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Table View Roster Configuration Frame Grid Section */}
      <div className="bg-pure-paper border border-linen-border rounded-[8px] overflow-hidden shadow-ledger-sm w-full">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-cream-canvas border-b border-linen-border text-[11px] font-semibold-ledger uppercase tracking-wider text-espresso h-11">
              <th className="px-4">Invoice Ref / Date</th>
              <th className="px-4">Customer Balance Profile</th>
              <th className="px-4 text-right">Grand Total</th>
              <th className="px-4 text-center">Settlement Status</th>
              <th className="px-4 text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-linen-border text-[13px] text-espresso">
            {loading ? (
              <tr><td colSpan="5" className="text-center py-12 text-driftwood animate-pulse font-medium-ledger">Syncing active matrix ledgers...</td></tr>
            ) : filteredInvoices.length === 0 ? (
              <tr><td colSpan="5" className="text-center py-12 text-driftwood font-medium-ledger">No records found matching layout parameters.</td></tr>
            ) : (
              filteredInvoices.map((inv) => {
                const statusColors = {
                  Paid: "bg-emerald-50 text-emerald-800 border-emerald-200",
                  "Partially Paid": "bg-amber-50 text-amber-800 border-amber-200",
                  Unpaid: "bg-zinc-100 text-zinc-800 border-zinc-200",
                  Cancelled: "bg-red-50 text-red-800 border-red-100",
                }[inv.status] || "bg-zinc-100 text-zinc-800";

                return (
                  <tr key={inv._id} className="hover:bg-cream-canvas/10 h-14 transition-colors">
                    <td className="px-4 font-mono font-semibold tracking-tight">{inv.invoiceNumber}</td>
                    <td className="px-4">
                      <span className="block font-medium-ledger text-espresso">{inv.customer?.name}</span>
                      <span className="block text-[11px] font-mono text-driftwood uppercase mt-0.5">GST: {inv.customer?.gstin}</span>
                    </td>
                    <td className="px-4 text-right font-mono font-bold">₹{inv.summary?.grandTotal?.toLocaleString("en-IN")}</td>
                    <td className="px-4 text-center">
                      <span className={`inline-flex px-2.5 py-0.5 text-xs font-semibold border rounded-full ${statusColors}`}>{inv.status}</span>
                    </td>
                    <td className="px-4">
                      <div className="flex justify-center items-center gap-3">
                        <button type="button" onClick={() => handleDownloadPDF(inv._id, inv.invoiceNumber)} className="text-driftwood hover:text-espresso cursor-pointer"><Download className="w-4 h-4" /></button>
                        {inv.status !== "Cancelled" && inv.status !== "Paid" && (
                          <button type="button" onClick={() => { setActiveInvoice(inv); setShowPaymentForm(true); setShowHistory(false); setAmountPaid(inv.summary?.grandTotal); }} className="text-espresso font-medium-ledger text-xs bg-linen-border/60 hover:bg-linen-border px-2.5 h-7 rounded-md transition-all cursor-pointer">Collect</button>
                        )}
                        <button type="button" onClick={() => handleViewHistory(inv)} className="text-driftwood hover:text-espresso cursor-pointer"><History className="w-4 h-4" /></button>
                        {inv.status !== "Cancelled" && (
                          <button type="button" onClick={() => handleCancelInvoice(inv._id)} className="text-driftwood hover:text-terracotta cursor-pointer"><XCircle className="w-4 h-4" /></button>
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

      {/* 🌟 INLINE POPUP MODAL ARCHITECTURE OVERLAYS */}
      {/* Modal A: Quick Add Customer Form overlay */}
      {activeInvoice === null && showPaymentForm === false && showHistory === false && (
        <InlineCustomerModal 
          onSuccess={() => { fetchInvoices(); }} 
          onClose={() => {}}
        />
      )}
    </div>
  );
}

// ➕ PRIVATE MODAL SUBSYSTEMS COMPONENTS: INLINE QUICK CUSTOMER CREATOR
function InlineCustomerModal({ onSuccess, onClose }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [gstin, setGstin] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [err, setErr] = useState("");

  const submitQuickCustomer = async (e) => {
    e.preventDefault();
    setErr("");
    try {
      await API.post("/customers", { name: name.trim(), gstin: gstin.trim().toUpperCase(), email: email.trim(), phone: phone.trim() });
      onSuccess();
      setOpen(false);
      setName(""); setGstin(""); setEmail(""); setPhone("");
    } catch (error) { setErr(error.response?.data?.message || "Validation Error."); }
  };

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="fixed bottom-6 right-24 bg-espresso text-pure-paper p-3 rounded-full shadow-lg hover:bg-burnished-gold transition-all z-40 flex items-center gap-1.5 text-xs font-semibold-ledger uppercase tracking-wider cursor-pointer"><UserPlus className="w-4 h-4" /> Quick Customer</button>
      {open && (
        <div className="fixed inset-0 bg-espresso/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-pure-paper border border-linen-border rounded-[8px] p-6 max-w-md w-full shadow-2xl relative space-y-4">
            <div className="flex justify-between items-center border-b border-linen-border pb-2">
              <h3 className="font-semibold-ledger text-espresso text-sm uppercase tracking-wider">Quick-Add Customer</h3>
              <button type="button" onClick={() => setOpen(false)} className="text-driftwood hover:text-espresso"><XCircle className="w-4 h-4" /></button>
            </div>
            {err && <p className="text-xs font-semibold text-terracotta">{err}</p>}
            <form onSubmit={submitQuickCustomer} className="space-y-3 text-left">
              <div>
                <label className="block text-[10px] uppercase font-bold text-driftwood mb-1">Company Entity Name</label>
                <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className="w-full h-9 px-3 text-xs border border-linen-border rounded-[6px]" placeholder="Acme Pvt Ltd" />
              </div>
              <div>
                <label className="block text-[10px] uppercase font-bold text-driftwood mb-1">Corporate GSTIN</label>
                <input type="text" required value={gstin} maxLength={15} onChange={(e) => setGstin(e.target.value)} className="w-full h-9 px-3 text-xs border border-linen-border rounded-[6px] font-mono" placeholder="19AAPCA1234F1ZA" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] uppercase font-bold text-driftwood mb-1">Email</label>
                  <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full h-9 px-3 text-xs border border-linen-border rounded-[6px]" placeholder="info@acme.com" />
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-bold text-driftwood mb-1">Phone</label>
                  <input type="text" required value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full h-9 px-3 text-xs border border-linen-border rounded-[6px]" placeholder="9876543210" />
                </div>
              </div>
              <button type="submit" className="w-full h-9 bg-espresso text-pure-paper font-semibold-ledger text-xs uppercase rounded-[6px] hover:bg-burnished-gold">Mint Customer Profile</button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}