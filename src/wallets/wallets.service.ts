import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { RedisService } from 'src/redis/redis.service';
import { Decimal } from '@prisma/client/runtime/library';

@Injectable()
export class WalletsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly redis: RedisService,
    ) { }

    private cacheKey(walletId: string) {
        return `wallet:balance:${walletId}`;
    }

    async createWallet(ownerId: string, currency = 'NGN') {
        const wallet = await this.prisma.wallet.create({
            data: { ownerId, currency },
        });

        // Store both balance & reserved in cache
        const cached = {
            balance: wallet.balance.toString(),
            reserved: wallet.reserved.toString(),
        };

        await this.redis.set(this.cacheKey(wallet.id), JSON.stringify(cached), 30);

        return wallet;
    }

    async getWallet(walletId: string) {
        const cached = await this.redis.get(this.cacheKey(walletId));

        if (cached) {
            const parsed = JSON.parse(cached) as { balance: string; reserved: string };
            const balance = new Decimal(parsed.balance);
            const reserved = new Decimal(parsed.reserved);

            return {
                id: walletId,
                balance,
                reserved,
                available: balance.minus(reserved),
                source: 'cache',
            };
        }

        const wallet = await this.prisma.wallet.findUnique({
            where: { id: walletId },
            include: { ledger: { take: 10, orderBy: { createdAt: 'desc' } } },
        });

        if (!wallet) throw new NotFoundException('Wallet not found');

        await this.redis.set(
            this.cacheKey(wallet.id),
            JSON.stringify({
                balance: wallet.balance.toString(),
                reserved: wallet.reserved.toString(),
            }),
            30,
        );

        return {
            ...wallet,
            available: wallet.balance.minus(wallet.reserved),
            source: 'db',
        };
    }

    async getWalletByUser(userId: string) {
        const wallet = await this.prisma.wallet.findFirst({
            where: { ownerId: userId },
        });

        if (!wallet) throw new NotFoundException('User wallet not found');
        return wallet;
    }

    async getLedger(walletId: string) {
        return this.prisma.ledgerEntry.findMany({
            where: { walletId },
            orderBy: { createdAt: 'desc' },
            take: 20,
        });
    }
}
