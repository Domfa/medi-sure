import { ApiProperty } from "@nestjs/swagger";

export class CreateUserDto {

  @ApiProperty({
    description: 'The first name of the user',
    example: 'John',
  })
  firstName: string;

  @ApiProperty({
    description: 'The last name of the user',
    example: 'Doe',
  })
  lastName: string;

  @ApiProperty({
    description: 'The email address of the user',
    example: 'johndoe@gmail.com',
  })
  email: string;

  @ApiProperty()
  password: string;

  @ApiProperty({
    description: 'The role of the user',
    example: 'POLICYHOLDER',
    enum: ['POLICYHOLDER', 'INSURER', 'PROVIDER', 'ADMIN'],
  })
  role: 'POLICYHOLDER' | 'INSURER' | 'PROVIDER' | 'ADMIN';
}