import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { RedisModule } from './redis/redis.module';
import { PassportModule } from '@nestjs/passport';
import { JwtModule } from '@nestjs/jwt';
import { JwtStrategy } from './strategies/jwt.strategy';
import { EmailModule } from './email/email.module';
import Redis from 'ioredis';
import { BullModule } from '@nestjs/bullmq';
import { WalletsModule } from './wallets/wallets.module';
import { TransactionsModule } from './transactions/transactions.module';

@Module({
  imports: [PassportModule.register({ defaultStrategy: 'jwt' }),
  JwtModule.register({
    secret: process.env.JWT_SECRET,
    signOptions: { expiresIn: '1h' },
  }),
  BullModule.forRoot({
    connection: {
      host: 'localhost',
      port: 6379,
    },
  }), PrismaModule, AuthModule, RedisModule, EmailModule, WalletsModule, TransactionsModule],
  controllers: [],
  providers: [JwtStrategy, RedisModule],
})
export class AppModule { }
