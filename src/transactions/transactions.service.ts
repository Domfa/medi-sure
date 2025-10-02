import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { RedisService } from 'src/redis/redis.service';
import Decimal from 'decimal.js';

@Injectable()
export class TransactionsService {
    private readonly CACHE_TTL = 30;

    constructor(
        private readonly prisma: PrismaService,
        private readonly redis: RedisService,
    ) { }

    private cacheKey(walletId: string) {
        return `wallet:balance:${walletId}`;
    }

    /** Step 1: Init a draft transaction (idempotency key) */
    async init() {
        const txn = await this.prisma.transaction.create({
            data: { status: 'PENDING', type: 'DRAFT', amount: '0', currency: 'USD' },
        });
        return { transactionId: txn.id };
    }

    /** Step 2: Complete a DEPOSIT transaction */
    async deposit(transactionId: string, toWalletId: string, amountStr: string) {
        const amount = new Decimal(amountStr);
        if (amount.lte(0)) throw new BadRequestException('Amount must be > 0');

        return this.prisma.$transaction(async (tx) => {
            // Find draft
            const draft = await tx.transaction.findUnique({ where: { id: transactionId } });
            if (!draft) throw new BadRequestException('Invalid transactionId');
            if (draft.status === 'COMPLETED') return draft; // idempotent retry

            // Lock wallet
            const rows: any[] = await tx.$queryRaw`SELECT * FROM "Wallet" WHERE id = ${toWalletId} FOR UPDATE`;
            const to = rows[0];
            if (!to) throw new BadRequestException('Wallet not found');

            const newBalance = new Decimal(to.balance).plus(amount);

            await tx.wallet.update({
                where: { id: to.id },
                data: { balance: newBalance.toString(), version: { increment: 1 } },
            });

            const transaction = await tx.transaction.update({
                where: { id: transactionId },
                data: {
                    type: 'DEPOSIT',
                    amount: amount.toString(),
                    currency: to.currency,
                    toWallet: to.id,
                    status: 'COMPLETED',
                },
            });

            await tx.ledgerEntry.create({
                data: {
                    walletId: to.id,
                    txnId: transaction.id,
                    delta: amount.toString(),
                    balanceAfter: newBalance.toString(),
                },
            });

            // Update cache
            await this.redis.set(
                this.cacheKey(to.id),
                JSON.stringify({ balance: newBalance.toString(), reserved: to.reserved.toString() }),
                this.CACHE_TTL,
            );

            return transaction;
        });
    }

    /** Step 2: Complete a WITHDRAW transaction */
    async withdraw(transactionId: string, fromWalletId: string, amountStr: string) {
        const amount = new Decimal(amountStr);
        if (amount.lte(0)) throw new BadRequestException('Amount must be > 0');

        return this.prisma.$transaction(async (tx) => {
            const draft = await tx.transaction.findUnique({ where: { id: transactionId } });
            if (!draft) throw new BadRequestException('Invalid transactionId');
            if (draft.status === 'COMPLETED') return draft;

            const rows: any[] = await tx.$queryRaw`SELECT * FROM "Wallet" WHERE id = ${fromWalletId} FOR UPDATE`;
            const from = rows[0];
            if (!from) throw new BadRequestException('Wallet not found');

            const balance = new Decimal(from.balance);
            const reserved = new Decimal(from.reserved ?? 0);
            const available = balance.minus(reserved);
            if (available.lt(amount)) throw new BadRequestException('Insufficient funds');

            const newBalance = balance.minus(amount);

            await tx.wallet.update({
                where: { id: from.id },
                data: { balance: newBalance.toString(), version: { increment: 1 } },
            });

            const transaction = await tx.transaction.update({
                where: { id: transactionId },
                data: {
                    type: 'WITHDRAW',
                    amount: amount.toString(),
                    currency: from.currency,
                    fromWallet: from.id,
                    status: 'COMPLETED',
                },
            });

            await tx.ledgerEntry.create({
                data: {
                    walletId: from.id,
                    txnId: transaction.id,
                    delta: amount.neg().toString(),
                    balanceAfter: newBalance.toString(),
                },
            });

            await this.redis.set(
                this.cacheKey(from.id),
                JSON.stringify({ balance: newBalance.toString(), reserved: from.reserved.toString() }),
                this.CACHE_TTL,
            );

            return transaction;
        });
    }

    /** Step 2: Complete a TRANSFER transaction */
    async transfer(transactionId: string, fromWalletId: string, toWalletId: string, amountStr: string) {
        if (fromWalletId === toWalletId) throw new BadRequestException('Cannot transfer to same wallet');

        const amount = new Decimal(amountStr);
        if (amount.lte(0)) throw new BadRequestException('Amount must be > 0');

        const [firstId, secondId] = [fromWalletId, toWalletId].sort();

        return this.prisma.$transaction(async (tx) => {
            const draft = await tx.transaction.findUnique({ where: { id: transactionId } });
            if (!draft) throw new BadRequestException('Invalid transactionId');
            if (draft.status === 'COMPLETED') return draft;

            const firstRows: any[] = await tx.$queryRaw`SELECT * FROM "Wallet" WHERE id = ${firstId} FOR UPDATE`;
            const secondRows: any[] = await tx.$queryRaw`SELECT * FROM "Wallet" WHERE id = ${secondId} FOR UPDATE`;

            const first = firstRows[0];
            const second = secondRows[0];
            const from = first.id === fromWalletId ? first : second;
            const to = first.id === toWalletId ? first : second;

            const fromBalance = new Decimal(from.balance);
            const reserved = new Decimal(from.reserved ?? 0);
            const available = fromBalance.minus(reserved);
            if (available.lt(amount)) throw new BadRequestException('Insufficient funds');

            const newFromBalance = fromBalance.minus(amount);
            const newToBalance = new Decimal(to.balance).plus(amount);

            await tx.wallet.update({ where: { id: from.id }, data: { balance: newFromBalance.toString(), version: { increment: 1 } } });
            await tx.wallet.update({ where: { id: to.id }, data: { balance: newToBalance.toString(), version: { increment: 1 } } });

            const transaction = await tx.transaction.update({
                where: { id: transactionId },
                data: {
                    type: 'TRANSFER',
                    amount: amount.toString(),
                    currency: from.currency,
                    fromWallet: from.id,
                    toWallet: to.id,
                    status: 'COMPLETED',
                },
            });

            await tx.ledgerEntry.createMany({
                data: [
                    { walletId: from.id, txnId: transaction.id, delta: amount.neg().toString(), balanceAfter: newFromBalance.toString() },
                    { walletId: to.id, txnId: transaction.id, delta: amount.toString(), balanceAfter: newToBalance.toString() },
                ],
            });

            await this.redis.set(this.cacheKey(from.id), JSON.stringify({ balance: newFromBalance.toString(), reserved: from.reserved.toString() }), this.CACHE_TTL);
            await this.redis.set(this.cacheKey(to.id), JSON.stringify({ balance: newToBalance.toString(), reserved: to.reserved.toString() }), this.CACHE_TTL);

            return transaction;
        });
    }

    async getTransactionById(id: string) {
        const txn = await this.prisma.transaction.findUnique({
            where: { id },
            include: { from: true, to: true },
        });
        if (!txn) throw new BadRequestException('Transaction not found');
        return txn;
    }
}
