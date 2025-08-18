import { Inject, Injectable } from '@nestjs/common';
import Redis from 'ioredis';

@Injectable()
export class RedisService {
    constructor(@Inject('REDIS_CLIENT') private readonly client: Redis) { }

    /** Save value with expiry (TTL in seconds) */
    async set(key: string, value: string, ttlSeconds?: number) {
        if (ttlSeconds) {
            await this.client.set(key, value, 'EX', ttlSeconds);
        } else {
            await this.client.set(key, value);
        }
    }

    /** Get value */
    async get(key: string): Promise<string | null> {
        return this.client.get(key);
    }

    /** Delete key */
    async del(key: string) {
        return this.client.del(key);
    }

    /** Check if key exists */
    async exists(key: string): Promise<boolean> {
        return (await this.client.exists(key)) === 1;
    }

    /** Increment counter */
    async incr(key: string): Promise<number> {
        return this.client.incr(key);
    }

    /** Set expiry for key */
    async expire(key: string, seconds: number) {
        return this.client.expire(key, seconds);
    }

    /** Get time-to-live (how many seconds left before deletion) */
    async ttl(key: string): Promise<number> {
        return this.client.ttl(key);
    }
}
