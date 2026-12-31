
import redis from "../shared/redis.js";

const RATE_LIMIT = 20;
const WINDOW_SECONDS = 60;

export const rateLimitByUser = async (req, res, next) => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        message: "User authentication required",
      });
    }

    const key = `user-${userId}`;

    const count = await redis.incr(key);


    if (count === 1) {
      await redis.expire(key, WINDOW_SECONDS);
    }

    if (count > RATE_LIMIT) {
      return res.status(429).json({
        message: "Too many requests. Please try again after 60 seconds.",
        limit: RATE_LIMIT,
        currentCount: count,
      });
    }

    next();

  } catch (error) {
    console.error("Rate limiter error:", error);

    return res.status(503).json({
      message: "Rate limiting service temporarily unavailable",
    });
  }
};
