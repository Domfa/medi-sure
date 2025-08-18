import { ApiProperty } from "@nestjs/swagger";

export class SigninDto {
    @ApiProperty({
        description: 'Email address of the user',
        example: 'johndoe@gmail.com',
    })
    email: string;

    @ApiProperty({
        description: 'Password of the user',
        example: 'password123',
    })
    password: string;
}