import Food from "../models/Food.js";
import Restaurant from "../models/Restaurant.js";

// [PUBLIC - TV1] Lấy danh sách món ăn
export const getFoods = async (req, res) => {
  try {
    const { q = "", category = "", restaurantId = "", popular = "" } = req.query;
    const filter = {};
    if (q.trim()) {
      filter.$or = [
        { name: { $regex: q.trim(), $options: "i" } },
        { desc: { $regex: q.trim(), $options: "i" } },
        { category: { $regex: q.trim(), $options: "i" } },
      ];
    }
    if (category && category !== "All") {
      filter.category = { $regex: `^${category}$`, $options: "i" };
    }
    if (restaurantId) filter.restaurantId = restaurantId;
    if (popular === "true") filter.popular = true;

    const docs = await Food.find(filter);
    const data = docs.map((d) => ({ ...d.toObject(), id: d._id }));
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// [RESTAURANT - TV2] Lấy toàn bộ món ăn & danh sách danh mục của quán đang đăng nhập
export const getMyFoods = async (req, res) => {
  try {
    const restaurant = await Restaurant.findOne({ ownerId: req.user._id });
    if (!restaurant) {
      return res.status(404).json({ success: false, message: "Bạn chưa có nhà hàng." });
    }

    const foods = await Food.find({ restaurantId: restaurant._id }).sort({ createdAt: -1 });
    const categories = [...new Set(foods.map((f) => f.category).filter(Boolean))];

    res.json({
      success: true,
      data: foods.map((f) => ({ ...f.toObject(), id: f._id })),
      categories,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// [RESTAURANT - TV2] Thêm món ăn mới
export const createFood = async (req, res) => {
  try {
    const restaurant = await Restaurant.findOne({ ownerId: req.user._id });
    if (!restaurant) {
      return res.status(404).json({ success: false, message: "Bạn chưa đăng ký nhà hàng." });
    }

    const { name, category, price, desc = "", image = "", popular = false, isAvailable = true } = req.body;
    if (!name?.trim() || !category?.trim() || Number(price) <= 0) {
      return res.status(400).json({
        success: false,
        message: "Tên món, danh mục không được để trống và giá phải lớn hơn 0.",
      });
    }

    const created = await Food.create({
      restaurantId: restaurant._id,
      name: name.trim(),
      category: category.trim(),
      price: Number(price),
      desc: desc.trim(),
      image: image.trim(),
      popular: Boolean(popular),
      isAvailable: Boolean(isAvailable),
    });

    res.status(201).json({ success: true, data: { ...created.toObject(), id: created._id } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// [RESTAURANT - TV2] Cập nhật thông tin món ăn
export const updateFood = async (req, res) => {
  try {
    const restaurant = await Restaurant.findOne({ ownerId: req.user._id });
    if (!restaurant) {
      return res.status(404).json({ success: false, message: "Bạn chưa đăng ký nhà hàng." });
    }

    const food = await Food.findOne({ _id: req.params.id, restaurantId: restaurant._id });
    if (!food) {
      return res.status(404).json({ success: false, message: "Không tìm thấy món ăn thuộc quán của bạn." });
    }

    const { name, category, price, desc, image, popular, isAvailable } = req.body;
    if (name !== undefined) {
      if (!name.trim()) return res.status(400).json({ success: false, message: "Tên món không được để trống." });
      food.name = name.trim();
    }
    if (category !== undefined) {
      if (!category.trim()) return res.status(400).json({ success: false, message: "Danh mục không được để trống." });
      food.category = category.trim();
    }
    if (price !== undefined) {
      if (Number(price) <= 0) return res.status(400).json({ success: false, message: "Giá món phải lớn hơn 0." });
      food.price = Number(price);
    }
    if (desc !== undefined) food.desc = desc.trim();
    if (image !== undefined) food.image = image.trim();
    if (popular !== undefined) food.popular = Boolean(popular);
    if (isAvailable !== undefined) food.isAvailable = Boolean(isAvailable);

    await food.save();
    res.json({ success: true, data: { ...food.toObject(), id: food._id } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// [RESTAURANT - TV2] Bật/tắt nhanh trạng thái phục vụ của món ăn
export const toggleFoodAvailability = async (req, res) => {
  try {
    const restaurant = await Restaurant.findOne({ ownerId: req.user._id });
    if (!restaurant) {
      return res.status(404).json({ success: false, message: "Bạn chưa đăng ký nhà hàng." });
    }

    const food = await Food.findOne({ _id: req.params.id, restaurantId: restaurant._id });
    if (!food) {
      return res.status(404).json({ success: false, message: "Không tìm thấy món ăn." });
    }

    food.isAvailable = req.body.isAvailable !== undefined ? Boolean(req.body.isAvailable) : !food.isAvailable;
    await food.save();

    res.json({ success: true, data: { ...food.toObject(), id: food._id } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// [RESTAURANT - TV2] Xóa món ăn
export const deleteFood = async (req, res) => {
  try {
    const restaurant = await Restaurant.findOne({ ownerId: req.user._id });
    if (!restaurant) {
      return res.status(404).json({ success: false, message: "Bạn chưa đăng ký nhà hàng." });
    }

    const deleted = await Food.findOneAndDelete({ _id: req.params.id, restaurantId: restaurant._id });
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Không tìm thấy món ăn để xóa." });
    }

    res.json({ success: true, message: "Đã xóa món ăn thành công." });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// [RESTAURANT - TV2] Đổi tên hàng loạt một danh mục của quán
export const renameCategory = async (req, res) => {
  try {
    const restaurant = await Restaurant.findOne({ ownerId: req.user._id });
    if (!restaurant) {
      return res.status(404).json({ success: false, message: "Bạn chưa đăng ký nhà hàng." });
    }

    const { oldCategory, newCategory } = req.body;
    if (!oldCategory?.trim() || !newCategory?.trim()) {
      return res.status(400).json({ success: false, message: "Vui lòng nhập tên danh mục cũ và mới." });
    }

    await Food.updateMany(
      { restaurantId: restaurant._id, category: oldCategory.trim() },
      { $set: { category: newCategory.trim() } }
    );

    res.json({ success: true, message: "Đã cập nhật tên danh mục." });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};