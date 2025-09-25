import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { EmailService } from '../email/email.service';
import { SendEmailNotificationDto } from 'src/dto/send-email-notification';

@Processor('email-queue')
export class EmailProcessor extends WorkerHost {
    constructor(private readonly emailService: EmailService) {
        super();
    }

    async process(job: Job<SendEmailNotificationDto>): Promise<any> {
        console.log('[EmailProcessor] Received job:', job.id, job.data);
        try {
            const result = await this.emailService.sendEmail(job.data);
            return result;
        } catch (err) {
            console.error('[EmailProcessor] Job failed:', job.id, err);
            throw err;
        }
    }
}
