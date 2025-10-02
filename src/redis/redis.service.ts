import { Inject, Injectable } from '@nestjs/common';
import Redis from 'ioredis';

@Injectable()
export class RedisService {
    constructor(@Inject('REDIS_CLIENT') private readonly client: Redis) { }

    /** Save value with expiry (TTL in seconds) */
    async set(key: string, value: any, ttlSeconds?: number) {
        const payload = JSON.stringify(value);
        if (ttlSeconds) {
            await this.client.set(key, payload, 'EX', ttlSeconds);
        } else {
            await this.client.set(key, payload);
        }
    }

    async get<T = any>(key: string): Promise<T | null> {
        const raw = await this.client.get(key);
        return raw ? JSON.parse(raw) : null;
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
