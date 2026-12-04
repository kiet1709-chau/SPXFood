const toPublicUser = (user) => ({
  _id: user._id,
  displayName: user.displayName,
  email: user.email,
  phone: user.phone,
  address: user.address || "",
  avatarUrl: user.avatarUrl,
  avatarId: user.avatarId,
  role: user.role,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

export const authMe = async (req, res) => {
  try {
    return res.status(200).json({
      user: toPublicUser(req.user),
    });
  } catch (error) {
    console.error("Lỗi khi gọi authMe", error);
    return res.status(500).json({ message: "Lỗi hệ thống" });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const address = req.body?.address;

    if (typeof address !== "string") {
      return res.status(400).json({ message: "Địa chỉ không hợp lệ." });
    }

    req.user.address = address.trim();
    const user = await req.user.save();

    return res.status(200).json({ user: toPublicUser(user) });
  } catch (error) {
    console.error("Lỗi khi cập nhật thông tin cá nhân", error);
    return res.status(500).json({ message: "Lỗi hệ thống" });
  }
};
