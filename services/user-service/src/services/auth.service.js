import jwt from "jsonwebtoken";
import { User } from "../models/user.model.js";

const generateAccessToken = (user) => {
  return jwt.sign(
    {
      _id: user._id.toString(),
      email: user.email,
      username: user.username,
      fullname: user.fullname,
    },
    process.env.ACCESS_TOKEN_SECRET,
    {
      expiresIn: process.env.ACCESS_TOKEN_EXPIRY,
    }
  );
};

const generateRefreshToken = (user) => {
  return jwt.sign(
    {
      _id: user._id.toString(),
    },
    process.env.REFRESH_TOKEN_SECRET,
    {
      expiresIn: process.env.REFRESH_TOKEN_EXPIRY,
    }
  );
};

const generateAccessAndRefreshTokens = async (userId) => {
  const user = await User.findById(userId);

  if (!user) {
    const error = new Error(
      "User not found while generating tokens"
    );

    error.statusCode = 404;

    throw error;
  }

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  user.refreshToken = refreshToken;

  await user.save({
    validateBeforeSave: false,
  });

  return {
    accessToken,
    refreshToken,
  };
};

const login = async ({ email, username, password }) => {
  if (!email && !username) {
    const error = new Error(
      "Username or email is required"
    );

    error.statusCode = 400;

    throw error;
  }

  const user = await User.findOne({
    $or: [{ username }, { email }],
  });

  if (!user) {
    const error = new Error("User not found");

    error.statusCode = 404;

    throw error;
  }

  const isPasswordValid =
    await user.isPasswordCorrect(password);

  if (!isPasswordValid) {
    const error = new Error(
      "Invalid user credentials"
    );

    error.statusCode = 401;

    throw error;
  }

  const {
    accessToken,
    refreshToken,
  } = await generateAccessAndRefreshTokens(
    user._id
  );

  const loggedInUser = await User.findById(
    user._id
  ).select("-password -refreshToken");

  return {
    user: loggedInUser,
    accessToken,
    refreshToken,
  };
};

export {
  login,
  generateAccessAndRefreshTokens,
};