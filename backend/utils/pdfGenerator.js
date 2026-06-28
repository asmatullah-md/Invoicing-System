import PDFDocument from "pdfkit";
import QRCode from "qrcode";

export const generateInvoicePDF = async (invoiceData) => {
  return new Promise(async (resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 50 });
      let buffers = [];
      doc.on("data", buffers.push.bind(buffers));
      doc.on("end", () => resolve(Buffer.concat(buffers)));

      // Extract corporate configuration metadata parameters
      const config = invoiceData.metaConfig || {
        companyName: "Ultimate Coder PVT LTD",
        gstin: "19AAAAA0000A1Z5",
        address: "16A, Park Street, Kolkata",
        upiVpa: "mdafnannaushad@okicici"
      };

      // Header Layout Render Block
      doc.fontSize(20).text(config.companyName, { bold: true });
      doc.fontSize(10).text(`GSTIN: ${config.gstin}`);
      doc.text(config.address);
      doc.moveDown();

      doc.text(`Invoice Number: ${invoiceData.invoiceNumber}`);
      doc.text(`Customer Target: ${invoiceData.customer.name}`);
      doc.text(`Grand Total: Rs. ${invoiceData.summary.grandTotal}`);
      doc.moveDown();

      // 💳 ENHANCEMENT: NCPI Compliant Dynamic UPI URI String Construction
      const encodedCompName = encodeURIComponent(config.companyName);
      const upiString = `upi://pay?pa=${config.upiVpa}&pn=${encodedCompName}&am=${invoiceData.summary.grandTotal}&cu=INR`;
      
      // Transform raw text to temporary base64 image data-string
      const qrCodeBase64 = await QRCode.toDataURL(upiString, { margin: 1, width: 120 });
      
      doc.text("Scan to Settle Balances Instantly via UPI:", 50, 600);
      doc.image(qrCodeBase64, 50, 620, { width: 100 });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
};