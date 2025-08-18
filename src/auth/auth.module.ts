import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { EmailModule } from 'src/email/email.module';
import { RedisModule } from 'src/redis/redis.module';

@Module({
  imports: [JwtModule.register({
    global: true,
    secret: process.env.JWT_SECRET || 'default_secret',
    signOptions: { expiresIn: process.env.JWT_EXPIRATION || '1h' },
  }), PassportModule.register({ defaultStrategy: 'jwt' }), EmailModule, RedisModule],
  providers: [AuthService],
  controllers: [AuthController]
})
export class AuthModule { }
