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
} from "lucide-react";

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);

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
        setFormSuccess(
          "Customer configuration updated cleanly in database ledger.",
        );
        setEditingId(null);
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
  };

  // ❌ Reset and discard active modification states
  const cancelEditMode = () => {
    setEditingId(null);
    setName("");
    setGstin("");
    setEmail("");
    setPhone("");
  };

  // 🗑️ Handle Record Deletion Pipeline: Hits DELETE /api/customers/:id
  const handleDeleteClick = async (id, entityName) => {
    if (
      !window.confirm(
        `Are you sure you want to permanently delete "${entityName}" from database records?`,
      )
    ) {
      return;
    }

    try {
      await API.delete(`/customers/${id}`);
      setFormSuccess("Customer ledger profile dropped successfully.");
      // Clear editing trackers if active row is deleted
      if (editingId === id) cancelEditMode();
      fetchCustomers();
    } catch (err) {
      setFormError(
        err.response?.data?.message ||
          "Internal server rejection on deletion route.",
      );
    }
  };

  // Filter accounts list array dynamically based on search strings
  const filteredCustomers = customers.filter(
    (customer) =>
      customer.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      customer.gstin?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      customer.email?.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  return (
    <div className="space-y-8">
      {/* Page Layout Header */}
      <div className="border-b border-linen-border pb-5">
        <span className="text-[12px] uppercase font-medium-ledger tracking-caption-wide text-driftwood block mb-1">
          Relationship Directory
        </span>
        <h1 className="text-[36px] font-semibold-ledger tracking-display-tight text-espresso">
          Customer Management
        </h1>
        <p className="text-[14px] text-bark mt-1">
          Register new corporate profiles, configure legal GSTIN data
          parameters, and audit client account lines.
        </p>
      </div>

      {/* Main Splitting Layout Framework Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* COLUMN 1: Pure Paper Intake Registration & Edit Card */}
        <div className="bg-pure-paper border border-linen-border rounded-[8px] p-6 space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-[16px] font-semibold-ledger text-espresso tracking-heading-tight flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-driftwood" />
                {editingId ? "Update Client Profile" : "Mint Client Profile"}
              </h3>
              <p className="text-[12px] text-driftwood mt-0.5">
                {editingId
                  ? "Modify existing data registers."
                  : "Append a fresh business entity account."}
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
            <div className="p-3 bg-linen-border/40 border-l-2 border-espresso rounded-[4px] flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-espresso" />
              <p className="text-[12px] text-espresso font-medium-ledger">
                {formSuccess}
              </p>
            </div>
          )}

          <form onSubmit={handleFormSubmit} className="space-y-3.5">
            <div>
              <label className="block text-[11px] font-medium-ledger text-espresso tracking-caption-wide uppercase mb-1">
                Legal Entity Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-9 px-3 text-[13px] text-espresso bg-pure-paper border border-linen-border rounded-[8px] focus:outline-none focus:border-burnished-gold transition-colors"
                placeholder="Acme Enterprise Private Limited"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium-ledger text-espresso tracking-caption-wide uppercase mb-1">
                Corporate GSTIN (Tax ID)
              </label>
              <input
                type="text"
                required
                value={gstin}
                onChange={(e) => setGstin(e.target.value)}
                maxLength={15}
                className="w-full h-9 px-3 text-[13px] text-espresso bg-pure-paper border border-linen-border rounded-[8px] focus:outline-none focus:border-burnished-gold transition-colors font-mono tracking-wider"
                placeholder="27AAPCA1234F1A5"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium-ledger text-espresso tracking-caption-wide uppercase mb-1">
                Accounts Payable Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-9 px-3 text-[13px] text-espresso bg-pure-paper border border-linen-border rounded-[8px] focus:outline-none focus:border-burnished-gold transition-colors"
                placeholder="billing@acme.com"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium-ledger text-espresso tracking-caption-wide uppercase mb-1">
                Primary Contact Number
              </label>
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full h-9 px-3 text-[13px] text-espresso bg-pure-paper border border-linen-border rounded-[8px] focus:outline-none focus:border-burnished-gold transition-colors"
                placeholder="9876543210"
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-9 bg-amber-signal hover:bg-burnished-gold text-espresso font-medium-ledger text-[14px] rounded-[8px] shadow-ledger-cta focus:outline-none transition-all flex items-center justify-center cursor-pointer"
              >
                {isSubmitting
                  ? "Writing Record..."
                  : editingId
                    ? "Save Configurations"
                    : "Register Entity Account"}
              </button>
            </div>
          </form>
        </div>

        {/* COLUMN 2 & 3: Filterable Ledger Table Display Card */}
        <div className="lg:col-span-2 space-y-4">
          {/* Symmetrical Search Control Input */}
          <div className="relative">
            <Search
              className="absolute left-3 top-2.5 w-4 h-4 text-driftwood"
              strokeWidth={1.75}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-9 pl-9 pr-4 text-[13px] text-espresso bg-pure-paper border border-linen-border rounded-[8px] focus:outline-none focus:border-burnished-gold transition-colors"
              placeholder="Search directory profiles by Name, Email signature, or GSTIN tag..."
            />
          </div>

          <div className="overflow-hidden border border-linen-border rounded-[8px] bg-pure-paper shadow-ledger-sm">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-cream-canvas border-b border-linen-border text-[11px] font-medium-ledger uppercase tracking-caption-wide text-espresso h-9">
                  <th className="px-4">Corporate Entity</th>
                  <th className="px-4">Statutory GSTIN</th>
                  <th className="px-4">Contact Routing</th>
                  <th className="px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-linen-border text-[13px]">
                {loading ? (
                  <tr>
                    <td
                      colSpan="4"
                      className="text-center p-8 text-driftwood animate-pulse"
                    >
                      Syncing Client Master Data...
                    </td>
                  </tr>
                ) : filteredCustomers.length === 0 ? (
                  <tr>
                    <td colSpan="4" className="text-center p-8 text-driftwood">
                      No matching company profiles registered inside this
                      partition yet.
                    </td>
                  </tr>
                ) : (
                  filteredCustomers.map((customer) => (
                    <tr
                      key={customer._id}
                      className={`h-12 hover:bg-cream-canvas/30 transition-colors ${editingId === customer._id ? "bg-honey-wash/20" : ""}`}
                    >
                      <td className="px-4">
                        <span className="block font-semibold-ledger text-espresso leading-tight">
                          {customer.name}
                        </span>
                        <span className="block text-[11px] text-driftwood mt-0.5">
                          ID: {customer._id.substring(18).toUpperCase()}
                        </span>
                      </td>
                      <td className="px-4 font-mono tracking-wide text-espresso">
                        {customer.gstin}
                      </td>
                      <td className="px-4 space-y-0.5">
                        <span className="block text-bark">
                          {customer.email}
                        </span>
                        <span className="block text-[11px] text-driftwood">
                          {customer.phone}
                        </span>
                      </td>
                      <td className="px-4">
                        <div className="flex items-center justify-center gap-2.5">
                          {/* ✅ Edit Action Trigger */}
                          <button
                            onClick={() => startEditMode(customer)}
                            className="text-driftwood hover:text-espresso transition-colors cursor-pointer"
                            title="Edit Record"
                          >
                            <FileEdit className="w-3.5 h-3.5" strokeWidth={2} />
                          </button>
                          {/* ✅ Delete Action Trigger */}
                          <button
                            onClick={() =>
                              handleDeleteClick(customer._id, customer.name)
                            }
                            className="text-driftwood hover:text-terracotta transition-colors cursor-pointer"
                            title="Delete Record"
                          >
                            <Trash2 className="w-3.5 h-3.5" strokeWidth={2} />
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
    </div>
  );
}
