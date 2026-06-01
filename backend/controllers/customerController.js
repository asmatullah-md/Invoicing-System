import Customer from "../models/customerModel.js";

// @desc    Add a new customer with nested address layout
// @route   POST /api/customers
export const createCustomer = async (req, res) => {
  try {
    const { name, gstin, email, phone, billingAddress, shippingAddress } =
      req.body;

    // Check for duplicate GSTIN records
    const customerExists = await Customer.findOne({
      gstin: gstin.toUpperCase(),
    });
    if (customerExists) {
      return res
        .status(400)
        .json({ message: "A customer with this GSTIN already exists." });
    }

    const customer = await Customer.create({
      name,
      gstin: gstin.toUpperCase(),
      email,
      phone,
      billingAddress,
      shippingAddress,
    });

    res.status(201).json(customer);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


export const getCustomers = async (req, res) => {
  try {
    // Correctly extract filters from URL query string (req.query) instead of req.body
    const { search, state } = req.query;
    let query = {};

    // Apply regex search against Name or GSTIN
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { gstin: { $regex: search, $options: "i" } },
      ];
    }

    // Filter by the state within the nested billing profile object
    if (state) {
      query["billingAddress.state"] = { $regex: state, $options: "i" };
    }

    const customers = await Customer.find(query).sort({ createdAt: -1 });
    res.status(200).json(customers);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getCustomerById = async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id);
    if (!customer) {
      return res.status(404).json({ message: "Customer profile not found." });
    }
    res.status(200).json(customer);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateCustomer = async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id);
    if (!customer) {
      return res.status(404).json({ message: "Customer profile not found." });
    }

    const updatedCustomer = await Customer.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true },
    );

    res.status(200).json(updatedCustomer);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteCustomer = async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id);
    if (!customer) {
      return res.status(404).json({ message: "Customer profile not found." });
    }

    await customer.deleteOne();
    res.status(200).json({ message: "Customer profile deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
