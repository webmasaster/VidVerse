import { Router } from "express";
import { getUser } from "../grpc/user.client.js";
import { login } from "../grpc/user.client.js";

const router = Router();

router.post("/login", async (req, res) => {
  try {
    const {
      email,
      username,
      password,
    } = req.body;

    if (!password || (!email && !username)) {
      return res.status(400).json({
        success: false,
        message: "Username/email and password are required",
      });
    }

    const result = await login({
      email,
      username,
      password,
    });

    res
  .cookie("accessToken", result.access_token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
  })
  .cookie("refreshToken", result.refresh_token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
  });

    return res.status(200).json({
      success: true,
      data: result.user,
    });
  } catch (error) {
    console.error("Login failed:", error);

    if (error.code === 5) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (error.code === 16) {
      return res.status(401).json({
        success: false,
        message: "Invalid user credentials",
      });
    }

    if (error.code === 3) {
      return res.status(400).json({
        success: false,
        message: error.details,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

router.get("/:userId", async (req, res) => {
  try {
    const user = await getUser(req.params.userId);

    return res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    console.error("Get user failed:", error);

    if (error.code === 5) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

export default router;