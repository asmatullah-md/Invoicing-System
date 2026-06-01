import Invoice from "../models/invoiceModel.js";
import Customer from "../models/customerModel.js";

export const createInvoice = async (req, res) => {
  try {
    const { customerID, items, taxRate, businessRate } = req.body;

    const lastInvoice = await Invoice.findOne(
      {},
      {},
      { sort: { invoiceNo: -1 } },
    );
    const invoiceNo = lastInvoice ? lastInvoice.invoiceNo + 1 : 1001;

    const customer = await Customer.findById(customerID);
    if (!customer) {
      return res.status(404).json({ message: "Customer not found" });
    }
    const subtotal = items.reduce(
      (acc, current) => acc + current.priceAtPurchase * current.quantity,
      0,
    );
    const taxAMout = parseFloat(((subtotal * taxRate) / 100).toFixed(2));
    const isLocalState =
      customer.state.toLowerCase() === businessRate.toLowerCase();
    const taxDetails = {
      cgst: isLocalState ? taxAmount / 2 : 0,
      sgst: isLocalState ? taxAmount / 2 : 0,
      igst: !isLocalState ? taxAmount : 0,
    };

    const invoice = await Invoice.create({
      invoiceNo,
      customerID,
      items,
      taxRate,
      taxDetails,
      totalAmount,
    });
    res.status(201).json(invoice);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
export const getInvoices = async (req, res) => {
  try {
    const invoices = await Invoice.find().populate("customerID", "name gstin");
    res.status(200).json(invoices);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
