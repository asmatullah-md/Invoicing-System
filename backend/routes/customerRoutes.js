import express from "express";
import {
  createCustomer,
  getCustomers,
  getCustomerById,
  updateCustomer,
  deleteCustomer,
} from "../controllers/customerController.js";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";

const router = express.Router();

/**
 * @openapi
 * /api/customers:
 *   post:
 *     summary: Register a fresh Customer profile
 *     tags:
 *       - Customer Management
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - gstin
 *               - email
 *             properties:
 *               name:
 *                 type: string
 *                 example: "Acme Corp"
 *               gstin:
 *                 type: string
 *                 example: "27AAPCA1234F1A5"
 *               email:
 *                 type: string
 *                 example: "accounts@acme.com"
 *               phone:
 *                 type: string
 *                 example: "9876543210"
 *     responses:
 *       201:
 *         description: Customer profile created successfully.
 *       400:
 *         description: Validation failure or profile duplication.
 *       500:
 *         description: Server Error.
 */
router.post(
  "/",
  protect,
  authorizeRoles("Admin", "Manager", "Staff"),
  createCustomer,
);

/**
 * @openapi
 * /api/customers:
 *   get:
 *     summary: Retrieve list of all registered clients
 *     tags:
 *       - Customer Management
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of all customers returned.
 *       500:
 *         description: Server Error.
 */
router.get(
  "/",
  protect,
  authorizeRoles("Admin", "Manager", "Staff", "Accountant"),
  getCustomers,
);

/**
 * @openapi
 * /api/customers/{id}:
 *   get:
 *     summary: Fetch a single customer profile by ID
 *     tags:
 *       - Customer Management
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         example: "6a2083cb15983efc20ddf9b7"
 *     responses:
 *       200:
 *         description: Customer profile details returned.
 *       404:
 *         description: Customer profile not found.
 *       500:
 *         description: Server Error.
 */
router.get(
  "/:id",
  protect,
  authorizeRoles("Admin", "Manager", "Staff", "Accountant"),
  getCustomerById,
);

/**
 * @openapi
 * /api/customers/{id}:
 *   put:
 *     summary: Update an existing Customer profile
 *     tags:
 *       - Customer Management
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         example: "6a2083cb15983efc20ddf9b7"
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: "Acme Corp Updated"
 *               phone:
 *                 type: string
 *                 example: "9999988888"
 *     responses:
 *       200:
 *         description: Customer profile updated successfully.
 *       404:
 *         description: Target profile not found.
 *       500:
 *         description: Server Error.
 */
router.put(
  "/:id",
  protect,
  authorizeRoles("Admin", "Manager", "Staff"),
  updateCustomer,
);

/**
 * @openapi
 * /api/customers/{id}:
 *   delete:
 *     summary: Permanently drop a Customer profile
 *     tags:
 *       - Customer Management
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         example: "6a2083cb15983efc20ddf9b7"
 *     responses:
 *       200:
 *         description: Customer deleted successfully.
 *       404:
 *         description: Target customer entry missing.
 *       500:
 *         description: Server Error.
 */
router.delete(
  "/:id",
  protect,
  authorizeRoles("Admin", "Manager"),
  deleteCustomer,
);

export default router;
