import { pool } from "../config/db.js";

export const getDashboardAnalytics = async (req, res) => {
  try {
    // --------------------------------------------------
    // 1. Revenue and Tax Totals
    // --------------------------------------------------

    const [metricRows] = await pool.query(`
      SELECT
        COALESCE(SUM(total_taxable_amount), 0) AS totalTaxable,
        COALESCE(SUM(total_cgst), 0) AS totalCGST,
        COALESCE(SUM(total_sgst), 0) AS totalSGST,
        COALESCE(SUM(total_igst), 0) AS totalIGST,
        COALESCE(SUM(total_gst), 0) AS totalGST,
        COALESCE(SUM(grand_total), 0) AS totalRevenue
      FROM invoices
      WHERE status <> 'Cancelled'
    `);

    const stats = metricRows[0] || {
      totalRevenue: 0,
      totalTaxable: 0,
      totalCGST: 0,
      totalSGST: 0,
      totalIGST: 0,
      totalGST: 0,
    };


    // --------------------------------------------------
    // 2. Total Captured Payments
    // --------------------------------------------------

    const [paymentRows] = await pool.query(`
      SELECT
        COALESCE(SUM(amount_paid), 0) AS totalCollectedFunds
      FROM payments
      WHERE status = 'Captured'
    `);

    const totalCollectedFunds = Number(
      paymentRows[0]?.totalCollectedFunds || 0
    );


    // --------------------------------------------------
    // 3. Accounts Receivable
    // --------------------------------------------------

    const totalOutstandingReceivables = Math.max(
      0,
      Number(stats.totalRevenue) - totalCollectedFunds
    );


    // --------------------------------------------------
    // 4. Low Stock Items
    // --------------------------------------------------

    const [lowStockRows] = await pool.query(`
      SELECT COUNT(*) AS lowStockCount
      FROM items
      WHERE stock <= low_stock_alert
    `);

    const lowStockCount = Number(
      lowStockRows[0]?.lowStockCount || 0
    );


    // --------------------------------------------------
    // 5. Six-Month Revenue Trend
    // --------------------------------------------------

    const [trendRows] = await pool.query(`
      SELECT
        YEAR(created_at) AS year,
        MONTH(created_at) AS month,
        COALESCE(SUM(grand_total), 0) AS revenue
      FROM invoices
      WHERE
        status <> 'Cancelled'
        AND created_at >= DATE_FORMAT(
          DATE_SUB(CURDATE(), INTERVAL 5 MONTH),
          '%Y-%m-01'
        )
      GROUP BY
        YEAR(created_at),
        MONTH(created_at)
      ORDER BY
        YEAR(created_at),
        MONTH(created_at)
    `);


    // --------------------------------------------------
    // 6. Month Names
    // --------------------------------------------------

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


    const monthlyTrends = trendRows.map((item) => ({
      name: `${monthNames[Number(item.month) - 1]} ${item.year}`,
      Revenue: Number(Number(item.revenue).toFixed(2)),
    }));


    // --------------------------------------------------
    // 7. Final Dashboard Response
    // --------------------------------------------------

    return res.status(200).json({
      success: true,

      kpis: {
        totalRevenue: Number(
          Number(stats.totalRevenue).toFixed(2)
        ),

        accountsReceivable: Number(
          totalOutstandingReceivables.toFixed(2)
        ),

        taxLiability: Number(
          Number(stats.totalGST).toFixed(2)
        ),

        lowStockItems: lowStockCount,

        breakdown: {
          cgst: Number(
            Number(stats.totalCGST).toFixed(2)
          ),

          sgst: Number(
            Number(stats.totalSGST).toFixed(2)
          ),

          igst: Number(
            Number(stats.totalIGST).toFixed(2)
          ),
        },
      },

      monthlyTrends,
    });

  } catch (error) {
    console.error(
      "❌ Dashboard Analytics Error:",
      error
    );

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};