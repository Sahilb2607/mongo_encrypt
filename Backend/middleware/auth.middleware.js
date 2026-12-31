import redis from "../shared/redis.js";

export const authenticateUser = async (req, res, next) => {
  try {
    
    const sessionId = req.cookies?.session;

    if (!sessionId) {
      return res.status(401).json({
        message: "Please login first",
      });
    }
    const sessionData = await redis.get(
      `session:${sessionId}`
    );

    if (!sessionData) {
      res.clearCookie("session", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite:
          process.env.NODE_ENV === "production"
            ? "none"
            : "lax",
        path: "/",
      });

      return res.status(401).json({
        message: "Session expired. Please login again.",
      });
    }

    const session = sessionData;

    if (
      !session.userId ||
      !session.profile ||
      !session.profile.name ||
      !session.profile.email ||
      !session.profile.phone ||
      !session.profile.city
    ) {
      return res.status(401).json({
        message: "Invalid session. Please login again.",
      });
    }

    req.user = {
      userId: session.userId,
      encryptedProfile: session.profile,
    };

    next();

  } catch (error) {
    console.error("Authentication middleware error:", error);

    return res.status(500).json({
      message: "Authentication failed",
    });
  }
};