import Invoice from "../models/invoiceModel.js";
import Payment from "../models/paymentModel.js";
import Item from "../models/itemModel.js";

export const getDashboardAnalytics = async (req, res) => {
  try {
    // 1. High-Performance Aggregate Totals for Revenue and Taxes
    const metricsPipeline = await Invoice.aggregate([
      { $match: { status: { $ne: "Cancelled" } } },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: "$summary.grandTotal" },
          totalTaxable: { $sum: "$summary.totalTaxableAmount" },
          totalCGST: { $sum: "$summary.totalCGST" },
          totalSGST: { $sum: "$summary.totalSGST" },
          totalIGST: { $sum: "$summary.totalIGST" },
          totalGST: { $sum: "$summary.totalGST" },
        },
      },
    ]);

    const stats = metricsPipeline[0] || {
      totalRevenue: 0,
      totalTaxable: 0,
      totalCGST: 0,
      totalSGST: 0,
      totalIGST: 0,
      totalGST: 0,
    };

    // 2. Compute Active Accounts Receivable (Outstanding balances)
    const activePayments = await Payment.find({ status: "Captured" });
    const totalCollectedFunds = activePayments.reduce(
      (sum, p) => sum + p.amountPaid,
      0,
    );
    const totalOutstandingReceivables = Math.max(
      0,
      stats.totalRevenue - totalCollectedFunds,
    );

    // 3. Count Low Stock Warning Items Natively
    const lowStockCount = await Item.countDocuments({
      $expr: { $lte: ["$stock", "$lowStockAlert"] },
    });

    // 4. Generate 6-Month Rolling Revenue Trend Analytics Graph
    const halfYearAgo = new Date();
    halfYearAgo.setMonth(halfYearAgo.getMonth() - 5);
    halfYearAgo.setDate(1);

    const trendPipeline = await Invoice.aggregate([
      {
        $match: {
          status: { $ne: "Cancelled" },
          createdAt: { $gte: halfYearAgo },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: "$createdAt" },
            month: { $month: "$createdAt" },
          },
          revenue: { $sum: "$summary.grandTotal" },
        },
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } },
    ]);

    const monthNames = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];
    const monthlyTrends = trendPipeline.map((item) => ({
      name: `${monthNames[item._id.month - 1]} ${item._id.year}`,
      Revenue: Number(item.revenue.toFixed(2)),
    }));

    return res.status(200).json({
      success: true,
      kpis: {
        totalRevenue: Number(stats.totalRevenue.toFixed(2)),
        accountsReceivable: Number(totalOutstandingReceivables.toFixed(2)),
        taxLiability: Number(stats.totalGST.toFixed(2)),
        lowStockItems: lowStockCount,
        breakdown: {
          cgst: Number(stats.totalCGST.toFixed(2)),
          sgst: Number(stats.totalSGST.toFixed(2)),
          igst: Number(stats.totalIGST.toFixed(2)),
        },
      },
      monthlyTrends,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};
