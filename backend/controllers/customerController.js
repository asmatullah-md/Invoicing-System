import Customer from "../models/customerModel.js";

// @desc    Add a new customer
// @route   POST /api/customers
export const createCustomer = async (req, res) => {
  try {
    const {
      name,
      gstin,
      email,
      phone,
      billingAddress,
      shippingAddress,
    } = req.body;

    if (!name || !gstin) {
      return res.status(400).json({
        message:
          "Core validation failure: Name and GSTIN parameters are mandatory.",
      });
    }

    // Check for duplicate GSTIN
    const customerExists = await Customer.findByGstin(
      gstin.toUpperCase().trim()
    );

    if (customerExists) {
      return res.status(400).json({
        message:
          "A corporate account matching this GSTIN identity profile already exists.",
      });
    }

    // Default billing address
    const validatedBilling = {
      street: billingAddress?.street || "Not Configured",
      city: billingAddress?.city || "Not Configured",
      state: billingAddress?.state || "Not Configured",
      zipCode: billingAddress?.zipCode || "000000",
    };

    // Default shipping address
    const validatedShipping = {
      street: shippingAddress?.street || "Not Configured",
      city: shippingAddress?.city || "Not Configured",
      state: shippingAddress?.state || "Not Configured",
      zipCode: shippingAddress?.zipCode || "000000",
    };

    const customerData = {
      name: name.trim(),
      gstin: gstin.toUpperCase().trim(),
      email: email?.toLowerCase().trim() || "",
      phone: phone?.trim() || "",
      billingAddress: validatedBilling,
      shippingAddress: validatedShipping,
    };

    const customerId = await Customer.create(customerData);

    const customer = await Customer.findById(customerId);

    return res.status(201).json(customer);
  } catch (error) {
    console.error("❌ Customer creation error:", error);

    return res.status(500).json({
      message: `Database Write Rejection: ${error.message}`,
    });
  }
};


// @desc    Get all customers
// @route   GET /api/customers
export const getCustomers = async (req, res) => {
  try {
    const { search, state } = req.query;

    let customers = await Customer.findAll();

    // Search by name or GSTIN
    if (search) {
      const searchText = search.toLowerCase();

      customers = customers.filter(
        (customer) =>
          customer.name?.toLowerCase().includes(searchText) ||
          customer.gstin?.toLowerCase().includes(searchText)
      );
    }

    // Filter by billing state
    if (state) {
      const stateText = state.toLowerCase();

      customers = customers.filter((customer) =>
        customer.billingAddress?.state
          ?.toLowerCase()
          .includes(stateText)
      );
    }

    return res.status(200).json(customers);
  } catch (error) {
    console.error("❌ Get customers error:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};


// @desc    Get customer by ID
// @route   GET /api/customers/:id
export const getCustomerById = async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id);

    if (!customer) {
      return res.status(404).json({
        message: "Customer profile not found.",
      });
    }

    return res.status(200).json(customer);
  } catch (error) {
    console.error("❌ Get customer error:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};


// @desc    Update customer
// @route   PUT /api/customers/:id
export const updateCustomer = async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id);

    if (!customer) {
      return res.status(404).json({
        message: "Customer profile not found.",
      });
    }

    // Keep existing data if new data is not provided
    const updatedData = {
      name: req.body.name ?? customer.name,
      gstin: req.body.gstin ?? customer.gstin,
      email: req.body.email ?? customer.email,
      phone: req.body.phone ?? customer.phone,

      billingAddress: {
        street:
          req.body.billingAddress?.street ??
          customer.billingAddress.street,

        city:
          req.body.billingAddress?.city ??
          customer.billingAddress.city,

        state:
          req.body.billingAddress?.state ??
          customer.billingAddress.state,

        zipCode:
          req.body.billingAddress?.zipCode ??
          customer.billingAddress.zipCode,
      },

      shippingAddress: {
        street:
          req.body.shippingAddress?.street ??
          customer.shippingAddress.street,

        city:
          req.body.shippingAddress?.city ??
          customer.shippingAddress.city,

        state:
          req.body.shippingAddress?.state ??
          customer.shippingAddress.state,

        zipCode:
          req.body.shippingAddress?.zipCode ??
          customer.shippingAddress.zipCode,
      },
    };

    // Normalize values
    updatedData.name = updatedData.name.trim();

    updatedData.gstin = updatedData.gstin
      .toUpperCase()
      .trim();

    updatedData.email = updatedData.email
      ? updatedData.email.toLowerCase().trim()
      : "";

    updatedData.phone = updatedData.phone
      ? updatedData.phone.trim()
      : "";

    await Customer.update(req.params.id, updatedData);

    const updatedCustomer = await Customer.findById(req.params.id);

    return res.status(200).json(updatedCustomer);
  } catch (error) {
    console.error("❌ Update customer error:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};


// @desc    Delete customer
// @route   DELETE /api/customers/:id
export const deleteCustomer = async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id);

    if (!customer) {
      return res.status(404).json({
        message: "Customer profile not found.",
      });
    }

    await Customer.delete(req.params.id);

    return res.status(200).json({
      message: "Customer profile deleted successfully.",
    });
  } catch (error) {
    console.error("❌ Delete customer error:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};