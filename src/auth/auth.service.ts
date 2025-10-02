import { InjectQueue } from '@nestjs/bullmq';
import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Queue } from 'bullmq';
import { EmailTemplates } from 'src/constants';
import { CreateUserDto } from 'src/dto/create-user.dto';
import { SigninDto } from 'src/dto/sign-in.dto';
import { VerifyOtp } from 'src/dto/verify-otp';
import { EmailService } from 'src/email/email.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { RedisService } from 'src/redis/redis.service';
import { hashPassword, verifyPassword } from 'src/utils/argon';
import { generateOtp } from 'src/utils/generate-otp';

@Injectable()
export class AuthService {
    constructor(
        private prisma: PrismaService,
        private readonly jwt: JwtService,
        private readonly redis: RedisService,
        private readonly emailService: EmailService,
        @InjectQueue('email-queue') private readonly emailQueue: Queue,
    ) { }

    async register(data: CreateUserDto) {
        const userExists = await this.prisma.user.findUnique({
            where: { email: data.email }
        })
        if (userExists) throw new BadRequestException('Email already registered');

        const hashedPassword = await hashPassword(data.password)
        const otp = await generateOtp()

        const newUser = await this.prisma.user.create({
            data: {
                email: data.email,
                firstName: data.firstName,
                lastName: data.lastName,
                password: hashedPassword,
                role: data.role

            }
        })

        await this.redis.set(`otp:${newUser.email}`, otp, 600);

        await this.emailQueue.add('send-email', {
            message_id: EmailTemplates.OTP,
            email_address: newUser.email,
            subject: 'Your OTP Code',
            content: { otp, name: `${newUser.firstName} ${newUser.lastName}` }
        })

        return {
            message: 'User registered successfully. Please check your email for the OTP.',
            user: {
                id: newUser.id,
                email: newUser.email,
                firstName: newUser.firstName,
                lastName: newUser.lastName,
            }
        };
    }

    async login(dto: SigninDto) {
        const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
        if (!user || !user.isVerified)
            throw new UnauthorizedException('Account not verified');

        const isPasswordValid = await verifyPassword(dto.password, user.password);
        if (!isPasswordValid) throw new UnauthorizedException('Invalid credentials');

        const payload = { sub: user.id, role: user.role };
        const token = await this.jwt.signAsync(payload);

        return { message: 'User successfully logged in', accessToken: token };
    }

    async verifyOtp(dto: VerifyOtp) {
        const cachedOtp = await this.redis.get(`otp:${dto.email}`);
        if (!cachedOtp || cachedOtp !== dto.otp) {
            throw new BadRequestException('Invalid or expired OTP');
        }

        const user = await this.prisma.user.update({
            where: { email: dto.email },
            data: { isVerified: true }
        });

        await this.redis.del(`otp:${dto.email}`);

        await this.emailQueue.add('send-email', {
            message_id: EmailTemplates.WELCOME,
            email_address: user.email,
            subject: 'Welcome to Medi-Sure',
            content: {
                name: `${user.firstName} ${user.lastName}`,
                loginUrl: ''
            }
        });
        return {
            message: 'Account verified successfully'
        };
    }

    async resendOtp(email: string) {
        const user = await this.prisma.user.findUnique({
            where: { email }
        })

        if (!user || user.isVerified) {
            throw new BadRequestException('User not found or already verified');
        }

        const cachedOtp = await this.redis.get(`otp:${email}`);
        if (cachedOtp) {
            await this.emailQueue.add('send-email', {
                message_id: EmailTemplates.OTP,
                email_address: user.email,
                subject: 'Your OTP Code',
                content: { cachedOtp, name: `${user.firstName} ${user.lastName}` }
            });
            return { message: 'OTP resent successfully' };
        }

        const otp = await generateOtp();
        await this.redis.set(`otp:${email}`, otp, 600);

        await this.emailQueue.add('send-email', {
            message_id: EmailTemplates.OTP,
            email_address: user.email,
            subject: 'Your OTP Code',
            content: { otp, name: `${user.firstName} ${user.lastName}` }
        });

        return { message: 'OTP resent successfully' };
    }
}
