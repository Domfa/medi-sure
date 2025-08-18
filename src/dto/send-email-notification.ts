import { IsEmail, IsEnum, IsNotEmpty, IsObject, IsString } from 'class-validator';
import { EmailTemplates } from 'src/constants/index';

export class SendEmailNotificationDto {
    @IsEnum(EmailTemplates)
    message_id: EmailTemplates;

    @IsEmail()
    email_address: string;

    @IsString()
    @IsNotEmpty()
    subject: string;

    @IsObject()
    @IsNotEmpty()
    content: { [key: string]: any };
}
