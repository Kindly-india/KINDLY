import { Module } from '@nestjs/common';
import { EmailModule } from '../email/email.module';
import { EventReminderService } from './event-reminder.service';

@Module({
  imports: [EmailModule],
  providers: [EventReminderService],
})
export class RemindersModule {}
