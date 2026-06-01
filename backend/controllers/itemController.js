import Item from "../models/itemModel.js";

export const createItem = async (req, res) => {
  try {
    const { name, sku, price, hsnCode, stock } = req.body;
    const item = await Item.create({ name, sku, price, hsnCode, stock });
    res.status(201).json(item);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getItems = async (req, res) => {
  try {
    const items = await Item.find({});
    res.status(200).json(items);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
