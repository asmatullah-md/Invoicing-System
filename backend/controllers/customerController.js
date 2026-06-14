import Customer from "../models/customerModel.js";

// @desc    Add a new customer with nested address layout safeguards
// @route   POST /api/customers
export const createCustomer = async (req, res) => {
  try {
    const { name, gstin, email, phone, billingAddress, shippingAddress } = req.body;

    if (!name || !gstin) {
      return res.status(400).json({ message: "Core validation failure: Name and GSTIN parameters are mandatory." });
    }

    // Check for duplicate GSTIN records safely
    const customerExists = await Customer.findOne({
      gstin: gstin.toUpperCase(),
    });
    if (customerExists) {
      return res
        .status(400)
        .json({ message: "A corporate account matching this GSTIN identity profile already exists." });
    }

    // ✅ FIX: Compute clean fallback defaults if structural parameters are missing from client forms
    const validatedBilling = {
      street: billingAddress?.street || "Not Configured",
      city: billingAddress?.city || "Not Configured",
      state: billingAddress?.state || "Not Configured",
      zipCode: billingAddress?.zipCode || "000000"
    };

    const validatedShipping = {
      street: shippingAddress?.street || "Not Configured",
      city: shippingAddress?.city || "Not Configured",
      state: shippingAddress?.state || "Not Configured",
      zipCode: shippingAddress?.zipCode || "000000"
    };

    // Commit cleanly configured mapping directly to database engines
    const customer = await Customer.create({
      name: name.trim(),
      gstin: gstin.toUpperCase().trim(),
      email: email?.toLowerCase().trim() || "",
      phone: phone?.trim() || "",
      billingAddress: validatedBilling,
      shippingAddress: validatedShipping,
    });

    return res.status(201).json(customer);
  } catch (error) {
    console.error("❌ Customer creation structural failure:", error);
    return res.status(500).json({ message: `Database Write Rejection: ${error.message}` });
  }
};

export const getCustomers = async (req, res) => {
  try {
    const { search, state } = req.query;
    let query = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { gstin: { $regex: search, $options: "i" } },
      ];
    }

    if (state) {
      query["billingAddress.state"] = { $regex: state, $options: "i" };
    }

    const customers = await Customer.find(query).sort({ createdAt: -1 });
    return res.status(200).json(customers);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getCustomerById = async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id);
    if (!customer) {
      return res.status(404).json({ message: "Customer profile not found." });
    }
    return res.status(200).json(customer);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const updateCustomer = async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id);
    if (!customer) {
      return res.status(404).json({ message: "Customer profile not found." });
    }

    // Use $set operator safely to preserve unchanged structural address keys
    const updatedCustomer = await Customer.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true },
    );

    return res.status(200).json(updatedCustomer);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const deleteCustomer = async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id);
    if (!customer) {
      return res.status(404).json({ message: "Customer profile not found." });
    }

    await customer.deleteOne();
    return res.status(200).json({ message: "Customer profile deleted successfully." });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};