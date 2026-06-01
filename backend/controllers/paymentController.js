import Payment from "../models/paymentModel.js";
import Invoice from "../models/invoiceModel.js";

export const recordPayment = async (req,res)=>{
    try {
        const {invoiceID,amountPaid,paymentMethod,referenceNumber} = req.body;

        const invoice = await Invoice.findById(invoiceID);
        if(!invoice) return res.status(404).json({message:'Invoice not found'});

        const pastPayments = await Payment.find({invoiceID});
        const totalPaidBefore = pastPayments.reduce((sum,p)=>sum+p.amountPaid,0);
        const totalPaidUpdated = totalPaidBefore + parseFloat(amountPaid);

        const payment = await Payment.create({invopiceID,amountPaid,paymentMethod,referenceNumber})

        if(totalPaidUpdated>= invoice.totalAmount){
            invoice.status = 'Paid';
        }else if(totalPaidUpdated>0){
            invoice.status = 'Partially Paid';
        }
        await invoice.save();
        res.status(201).json(payment);
    } catch (error) {
       res.status(500).json({ message: error.message }); 
    }
}