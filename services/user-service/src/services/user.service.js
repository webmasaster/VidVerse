import { User } from "../models/user.model.js";

const getUserById = async (userId) => {
  const user = await User.findById(userId)
    .select("_id username fullname email avatar")
    .lean();

  return user;
};

export {
  getUserById,
};