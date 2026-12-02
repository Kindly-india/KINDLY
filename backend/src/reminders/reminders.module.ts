import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { EmailModule } from '../email/email.module';
import { EventReminderService } from './event-reminder.service';

@Module({
  imports: [ScheduleModule.forRoot(), EmailModule],
  providers: [EventReminderService],
})
export class RemindersModule {}
