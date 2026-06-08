import PDFDOcument from "pdfkit";
import QRCode from "qrcode";

export const generateInvoicePDF = (invoice) => {
  return new Promise(async (resolve, reject) => {
    try {
      const doc = new PDFDOcument({ size: "A4", margin: 40 });
      let buffers = [];
      doc.on("data", (chunk) => buffers.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(buffers)));
      doc.on("error", (err) => reject(err));

      doc
        .fillColor("#1A365D")
        .fontSize(20)
        .text("TAX INVOICE", { align: "right" });
      doc
        .fillColor("#333333")
        .fontSize(10)
        .text("Ultimate Coder PVT LTD", 40, 40);
      doc.text("GSTIN: 19AAAAA0000A1Z5");
      doc.text("Corporate Office: 16A, Park Street , Kolkata");
      doc.moveDown(2);
      // 🧾 2. Render Meta Billing Rows
      const topOffset = doc.y;
      doc.font("Helvetica-Bold").text("Billed To:", 40, topOffset);
      doc.font("Helvetica").text(invoice.customer.name);
      doc.text(`GSTIN: ${invoice.customer.gstin}`);
      doc.text(`State: ${invoice.customer.state}`);

      doc.font("Helvetica-Bold").text(`Invoice No: ${invoice.invoiceNumber}`, 400, topOffset);
      doc.font("Helvetica").text(`Date: ${new Date(invoice.createdAt).toLocaleDateString()}`);
      doc.text(`Due Date: ${new Date(invoice.dueDate).toLocaleDateString()}`);
      doc.text(`Status: ${invoice.status}`);
      doc.moveDown(3);

      // 📊 3. Compile Table Header Structure
      let tableY = doc.y;
      doc.rect(40, tableY, 515, 20).fill("#1A365D");
      doc.fillColor("#FFFFFF").font("Helvetica-Bold").fontSize(9);
      doc.text("Item Details", 45, tableY + 6, { width: 180 });
      doc.text("HSN", 230, tableY + 6, { width: 50 });
      doc.text("Qty", 290, tableY + 6, { width: 30, align: "right" });
      doc.text("Rate", 330, tableY + 6, { width: 50, align: "right" });
      doc.text("GST %", 390, tableY + 6, { width: 40, align: "right" });
      doc.text("Total", 480, tableY + 6, { width: 70, align: "right" });
      tableY += 20;

      // 📦 4. Render Line-Item Content Array
      doc.fillColor("#333333").font("Helvetica");
      for (const item of invoice.items) {
        doc.text(item.name, 45, tableY + 6, { width: 180 });
        doc.text(item.hsnCode, 230, tableY + 6, { width: 50 });
        doc.text(item.quantity.toString(), 290, tableY + 6, { width: 30, align: "right" });
        doc.text(item.price.toFixed(2), 330, tableY + 6, { width: 50, align: "right" });
        doc.text(`${item.gstRate}%`, 390, tableY + 6, { width: 40, align: "right" });
        doc.text(item.totalAmount.toFixed(2), 480, tableY + 6, { width: 70, align: "right" });
        
        tableY += 22;
        doc.moveTo(40, tableY).lineTo(555, tableY).lineWidth(0.5).stroke("#E2E8F0");
      }
      doc.moveDown(2);
      const upiString = `upi://pay?pa=mdafnannaushad@okicici&pn=Ultimate Coder&am=${invoice.summary.grandTotal}&tr=${invoice.invoiceNumber}&cu=INR`;
      const qrCodeBase64 = await QRCode.toDataURL(upiString, { margin: 1, width: 100 });
      
      const summaryY = doc.y + 10;
      doc.image(qrCodeBase64, 40, summaryY, { width: 90 });
      doc.fontSize(8).fillColor("#718096").text("Scan with any UPI App to Pay", 40, summaryY + 95);

      // 💰 6. Compile Financial Calculation Summaries
      doc.fontSize(10).fillColor("#333333").font("Helvetica-Bold");
      doc.text("Sub-Total (Taxable):", 340, summaryY);
      doc.font("Helvetica").text(`Rs. ${invoice.summary.totalTaxableAmount.toFixed(2)}`, 480, summaryY, { align: "right" });

      let currentTaxY = summaryY + 15;
      if (invoice.summary.totalCGST > 0) {
        doc.font("Helvetica-Bold").text("CGST:", 340, currentTaxY);
        doc.font("Helvetica").text(`Rs. ${invoice.summary.totalCGST.toFixed(2)}`, 480, currentTaxY, { align: "right" });
        currentTaxY += 15;
        doc.font("Helvetica-Bold").text("SGST:", 340, currentTaxY);
        doc.font("Helvetica").text(`Rs. ${invoice.summary.totalSGST.toFixed(2)}`, 480, currentTaxY, { align: "right" });
        currentTaxY += 15;
      } else {
        doc.font("Helvetica-Bold").text("IGST:", 340, currentTaxY);
        doc.font("Helvetica").text(`Rs. ${invoice.summary.totalIGST.toFixed(2)}`, 480, currentTaxY, { align: "right" });
        currentTaxY += 15;
      }

      doc.rect(340, currentTaxY, 215, 22).fill("#EDF2F7");
      doc.fillColor("#1A365D").font("Helvetica-Bold").text("Grand Total:", 345, currentTaxY + 6);
      doc.text(`Rs. ${invoice.summary.grandTotal.toFixed(2)}`, 480, currentTaxY + 6, { align: "right" });

      doc.end();
    } catch (error) {
        reject(error);
    }
  });
};
