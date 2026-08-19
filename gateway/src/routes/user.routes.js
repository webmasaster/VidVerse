import { Router } from "express";
import { getUser } from "../grpc/user.client.js";

const router = Router();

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