import { Module } from '@nestjs/common';
import { ReservationsModule } from '../reservations/reservations.module.js';
import { ReportsController } from './reports.controller.js';

@Module({
  imports: [ReservationsModule],
  controllers: [ReportsController],
})
export class ReportsModule {}
