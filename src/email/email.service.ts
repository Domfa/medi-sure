import { MailerService } from '@nestjs-modules/mailer';
import { Injectable } from '@nestjs/common';
import { SendEmailNotificationDto } from 'src/dto/send-email-notification';

@Injectable()
export class EmailService {
    constructor(private readonly mailerService: MailerService) { }

    async sendEmail(dto: SendEmailNotificationDto) {
        return this.mailerService.sendMail({
            to: dto.email_address,
            subject: dto.subject,
            template: dto.message_id,
            context: dto.content,
        });
    }
}
