import redis from "./shared/redis.js";

const testRedis = async () => {
  try {
    await redis.set("test:key", "Hello Upstash");

    const result = await redis.get("test:key");

    console.log("Connection successful!");
    console.log("Retrieved:", result);

    await redis.del("test:key");

    process.exit(0);
  } catch (error) {
    console.error("Connection failed:", error);
    process.exit(1);
  }
};

testRedis();