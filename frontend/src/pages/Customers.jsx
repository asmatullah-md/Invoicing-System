import { useState, useEffect } from "react";
import API from "../api/axiosInstance";
import {
  Users,
  Search,
  UserPlus,
  FileEdit,
  Trash2,
  CheckCircle2,
  XCircle,
  Plus
} from "lucide-react";

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form Panel Visibility Controls - Defaults true so it's ready at the top
  const [showFormPanel, setShowFormPanel] = useState(true);

  // Registration Form States
  const [name, setName] = useState("");
  const [gstin, setGstin] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  // 🔄 Editing Control State Tracker
  const [editingId, setEditingId] = useState(null);

  // Interface Operations States
  const [searchQuery, setSearchQuery] = useState("");
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Synchronize Customer Profiles Ledger Array from Database
  const fetchCustomers = async () => {
    try {
      const { data } = await API.get("/customers");
      setCustomers(Array.isArray(data) ? data : data.customers || []);
    } catch (error) {
      console.error("Error pulling client accounts ledger:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  // Handle Form Submission: Dispatches to POST or PUT depending on mode
  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    setFormSuccess("");
    setIsSubmitting(true);

    try {
      if (editingId) {
        // ✏️ EXECUTE UPDATE: Hits PUT /api/customers/:id
        await API.put(`/customers/${editingId}`, {
          name: name.trim(),
          gstin: gstin.trim().toUpperCase(),
          email: email.trim(),
          phone: phone.trim(),
        });
        setFormSuccess("Customer configuration updated cleanly in database ledger.");
        setEditingId(null);
        setShowFormPanel(false); // Collapse form after a successful edit
      } else {
        // ➕ EXECUTE CREATION: Hits POST /api/customers
        await API.post("/customers", {
          name: name.trim(),
          gstin: gstin.trim().toUpperCase(),
          email: email.trim(),
          phone: phone.trim(),
        });
        setFormSuccess("Customer profile minted cleanly to database ledger.");
      }

      setName("");
      setGstin("");
      setEmail("");
      setPhone("");
      fetchCustomers();
    } catch (err) {
      setFormError(
        err.response?.data?.message ||
          "Validation failure on statutory inputs.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // 🔄 Load entity data row into input forms for correction modifications
  const startEditMode = (customer) => {
    setFormError("");
    setFormSuccess("");
    setEditingId(customer._id);
    setName(customer.name);
    setGstin(customer.gstin);
    setEmail(customer.email || "");
    setPhone(customer.phone || "");
    setShowFormPanel(true);
    
    // Smooth scroll straight up to focus the active form fields container
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // ❌ Reset and discard active modification states
  const cancelEditMode = () => {
    setEditingId(null);
    setName("");
    setGstin("");
    setEmail("");
    setPhone("");
    setFormError("");
  };

  // 🗑️ Handle Record Deletion Pipeline: Hits DELETE /api/customers/:id
  const handleDeleteClick = async (id, entityName) => {
    if (!window.confirm(`Are you sure you want to permanently delete "${entityName}" from database records?`)) {
      return;
    }

    try {
      await API.delete(`/customers/${id}`);
      setFormSuccess("Customer ledger profile dropped successfully.");
      if (editingId === id) cancelEditMode();
      fetchCustomers();
    } catch (err) {
      setFormError(
        err.response?.data?.message ||
          "Internal server rejection on deletion route.",
      );
    }
  };

  const filteredCustomers = customers.filter(
    (customer) =>
      customer.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      customer.gstin?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      customer.email?.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  return (
    <div className="space-y-8">
      {/* Page Layout Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-linen-border pb-5 gap-4">
        <div>
          <span className="text-[12px] uppercase font-medium-ledger tracking-caption-wide text-driftwood block mb-1">
            Relationship Directory
          </span>
          <h1 className="text-[36px] font-semibold-ledger tracking-display-tight text-espresso">
            Customer Management
          </h1>
          <p className="text-[14px] text-bark mt-1">
            Register new corporate profiles, configure legal GSTIN data parameters, and audit client account lines.
          </p>
        </div>
        
        {!showFormPanel && (
          <button
            type="button"
            onClick={() => { cancelEditMode(); setShowFormPanel(true); }}
            className="h-11 px-5 bg-espresso hover:bg-burnished-gold text-pure-paper text-[13px] font-medium-ledger tracking-wide rounded-[8px] transition-all shadow-md flex items-center gap-2 cursor-pointer transform active:scale-98"
          >
            <UserPlus className="w-4 h-4" /> Open Registration Form
          </button>
        )}
      </div>

      {/* Operation Status Feedback Banners */}
      {formError && (
        <div className="p-4 bg-red-50 text-red-800 border-l-2 border-terracotta rounded-[4px] text-[13px] font-medium-ledger">
          ⚠️ {formError}
        </div>
      )}
      {formSuccess && (
        <div className="p-4 bg-green-50 text-green-800 border-l-2 border-espresso rounded-[4px] text-[13px] font-medium-ledger flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-espresso" /> {formSuccess}
        </div>
      )}

      {/* 🔄 1x1 STACK REVERSED INTERFACE FLOW */}
      <div className="space-y-8">
        
        {/* ROW BLOCK 1: Full-Width Intake Profile Panel Form (NOW PLACED SECURELY ABOVE) */}
        {showFormPanel && (
          <div className="bg-pure-paper border border-linen-border rounded-[8px] p-6 shadow-ledger-sm w-full animate-fadeIn">
            <div className="flex justify-between items-center border-b border-linen-border pb-3 mb-5">
              <div>
                <h3 className="text-base font-semibold-ledger text-espresso tracking-heading-tight flex items-center gap-2">
                  <UserPlus className="w-4 h-4 text-driftwood" />
                  {editingId ? "Modify Registered Corporate Profile" : "Register Fresh Corporate Account"}
                </h3>
                <p className="text-[12px] text-driftwood mt-0.5">Provide clean statutory parameters for tax ledger compilation.</p>
              </div>
              <button
                type="button"
                onClick={() => { cancelEditMode(); setShowFormPanel(false); }}
                className="text-xs font-semibold-ledger text-espresso bg-linen-border/60 hover:bg-linen-border px-3 h-8 rounded-[6px] transition-all flex items-center gap-1 cursor-pointer"
              >
                <XCircle className="w-3.5 h-3.5" /> Close Panel
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-[11px] font-medium-ledger text-espresso tracking-caption-wide uppercase mb-1.5">
                    Legal Entity Business Name
                  </label>
                  <input
                    type="text" required value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full h-10 px-3 text-[13px] text-espresso bg-pure-paper border border-linen-border rounded-[8px] focus:outline-none focus:border-burnished-gold"
                    placeholder="Acme Enterprise Private Limited"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium-ledger text-espresso tracking-caption-wide uppercase mb-1.5">
                    Corporate GSTIN / Tax Identification Key
                  </label>
                  <input
                    type="text" required value={gstin}
                    onChange={(e) => setGstin(e.target.value)}
                    maxLength={15}
                    className="w-full h-10 px-3 text-[13px] text-espresso bg-pure-paper border border-linen-border rounded-[8px] focus:outline-none focus:border-burnished-gold font-mono tracking-wider uppercase"
                    placeholder="19AAPCA1234F1ZA"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium-ledger text-espresso tracking-caption-wide uppercase mb-1.5">
                    Accounts Payable Notification Email
                  </label>
                  <input
                    type="email" required value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full h-10 px-3 text-[13px] text-espresso bg-pure-paper border border-linen-border rounded-[8px] focus:outline-none focus:border-burnished-gold"
                    placeholder="billing@acme.com"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium-ledger text-espresso tracking-caption-wide uppercase mb-1.5">
                    Primary Contact Routing Number
                  </label>
                  <input
                    type="text" required value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full h-10 px-3 text-[13px] text-espresso bg-pure-paper border border-linen-border rounded-[8px] focus:outline-none focus:border-burnished-gold"
                    placeholder="9876543210"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                {editingId && (
                  <button
                    type="button"
                    onClick={cancelEditMode}
                    className="h-11 px-5 border border-linen-border text-espresso font-medium-ledger text-xs uppercase tracking-wider rounded-[8px] hover:bg-zinc-50 cursor-pointer transition-colors"
                  >
                    Discard Edit
                  </button>
                )}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="h-11 px-8 bg-espresso hover:bg-burnished-gold text-pure-paper font-semibold-ledger text-xs uppercase tracking-wider rounded-[8px] shadow-md transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? "Writing Records..." : editingId ? "Save Account Configurations" : "Mint Profile to Database"}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Control Search Configuration Bar */}
        <div className="flex flex-col sm:flex-row gap-4 items-center bg-cream-canvas/20 p-4 border border-linen-border rounded-[8px] w-full">
          <div className="relative w-full sm:max-w-md">
            <Search className="absolute left-3 top-3 w-4 h-4 text-driftwood" strokeWidth={1.75} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-10 pl-9 pr-4 text-[13px] text-espresso bg-pure-paper border border-linen-border rounded-[8px] focus:outline-none focus:border-burnished-gold font-medium-ledger transition-all placeholder:text-bark/50 shadow-ledger-sm"
              placeholder="Filter master directory by Name, Email, or GSTIN..."
            />
          </div>
        </div>

        {/* ROW BLOCK 2: Full-Width Client Ledger Directory Table (NOW PLACED SECURELY BELOW) */}
        <div className="overflow-hidden border border-linen-border rounded-[8px] bg-pure-paper shadow-ledger-sm w-full">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-cream-canvas border-b border-linen-border text-[11px] font-medium-ledger uppercase tracking-caption-wide text-espresso h-11">
                <th className="px-4 w-[35%]">Corporate Entity</th>
                <th className="px-4 w-[20%]">Statutory GSTIN</th>
                <th className="px-4 w-[30%]">Contact Routing</th>
                <th className="px-4 text-center w-[15%]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-linen-border text-[13px] text-espresso">
              {loading ? (
                <tr><td colSpan="4" className="text-center py-12 text-driftwood animate-pulse font-medium-ledger">Syncing Client Master Data...</td></tr>
              ) : filteredCustomers.length === 0 ? (
                <tr><td colSpan="4" className="text-center py-12 text-driftwood font-medium-ledger">No matching company profiles registered inside this partition yet.</td></tr>
              ) : (
                filteredCustomers.map((customer) => (
                  <tr key={customer._id} className={`h-14 hover:bg-cream-canvas/10 transition-colors ${editingId === customer._id ? "bg-linen-border/30 animate-pulse" : ""}`}>
                    <td className="px-4">
                      <span className="block font-semibold-ledger text-espresso leading-tight">{customer.name}</span>
                      <span className="block text-[11px] text-driftwood mt-0.5 font-mono uppercase">ID: {customer._id.substring(18)}</span>
                    </td>
                    <td className="px-4 font-mono tracking-wide text-espresso font-semibold">
                      {customer.gstin}
                    </td>
                    <td className="px-4">
                      <span className="block text-bark font-medium-ledger">{customer.email}</span>
                      <span className="block text-[11px] text-driftwood mt-0.5 font-mono">{customer.phone}</span>
                    </td>
                    <td className="px-4">
                      <div className="flex items-center justify-center gap-3">
                        <button
                          type="button"
                          onClick={() => startEditMode(customer)}
                          className="text-driftwood hover:text-espresso p-1.5 rounded-md hover:bg-zinc-100 cursor-pointer transition-all"
                          title="Edit Profile"
                        >
                          <FileEdit className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteClick(customer._id, customer.name)}
                          className="text-driftwood hover:text-terracotta p-1.5 rounded-md hover:bg-zinc-100 cursor-pointer transition-all"
                          title="Delete Profile"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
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