import { ApiProperty } from "@nestjs/swagger";

export class VerifyOtp {
    @ApiProperty({
        description: 'Email of the user',
        example: 'johndoe@email.com'
    })
    email: string;

    @ApiProperty({
        description: 'One Time Password sent to the user',
        example: '123456'
    })
    otp: string;
}