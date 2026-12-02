import { IsEmail, IsOptional, IsString, Matches } from 'class-validator';

export class CreateUserDto {
  @IsString()
  name!: string;

  @IsEmail()
  email!: string;

  @IsString()
  password!: string;

  @IsString()
  @Matches(/^9\d{9}$/, {
    message: 'PhoneNumber must contain 10 digits and start with 9',
  })
  PhoneNumber!: string;

  @IsString()
  address!: string;

  @IsOptional()
  @IsString()
  profilePicture?: string;
}
