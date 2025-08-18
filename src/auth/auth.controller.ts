import { Body, Controller, Post } from '@nestjs/common';
import { CreateUserDto } from 'src/dto/create-user.dto';
import { AuthService } from './auth.service';
import { VerifyOtp } from 'src/dto/verify-otp';
import { SigninDto } from 'src/dto/sign-in.dto';

@Controller('auth')
export class AuthController {
    constructor(
        private readonly authService: AuthService
    ) { }

    @Post('register')
    async register(@Body() createUserDto: CreateUserDto) {
        return this.authService.register(createUserDto);
    }

    @Post('verify-otp')
    async verifyOtp(@Body() verifyOtpDto: VerifyOtp) {
        return this.authService.verifyOtp(verifyOtpDto);
    }

    @Post('login')
    async login(@Body() signinDto: SigninDto) {
        return this.authService.login(signinDto);
    }

    @Post('resend-otp')
    async resendOtp(@Body('email') email: string) {
        return this.authService.resendOtp(email);
    }
}
