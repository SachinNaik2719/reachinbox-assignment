import redis from "../config/redis";

export async function acquireHourlySlot(
  senderId: number,
  hourlyLimit: number
): Promise<boolean> {
  const key = `email-rate:${senderId}:${new Date()
    .toISOString()
    .slice(0, 13)}`;

  const count = await redis.incr(key);

  if (count === 1) {
    await redis.expire(key, 3600);
  }

  if (count > hourlyLimit) {
    await redis.decr(key);
    return false;
  }

  return true;
}

export async function getHourlyRetryDelay(
  senderId: number
): Promise<number> {
  const key = `email-rate:${senderId}:${new Date()
    .toISOString()
    .slice(0, 13)}`;

  const ttl = await redis.ttl(key);

  if (ttl <= 0) {
    return 1000;
  }

  // Wait until the current hourly window expires.
  return (ttl + 1) * 1000;
}

export async function acquireSendSlot(
  senderId: number,
  delayMs: number
): Promise<number> {
  const key = `email-send-slot:${senderId}`;

  const now = Date.now();

  const current = await redis.get(key);

  const lastReserved = Number(current || 0);

  const nextSendTime = Math.max(
    now,
    lastReserved
  );

  const reservedTime =
    nextSendTime + delayMs;

  await redis.set(
    key,
    reservedTime.toString(),
    "PX",
    Math.max(delayMs + 10000, 60000)
  );

  return nextSendTime;
}