import { Module, ValidationPipe } from '@nestjs/common';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { AuthModule } from './auth/auth.module.js';
import { DatabaseErrorFilter } from './database/database-error.filter.js';
import { DatabaseModule } from './database/database.module.js';
import { GuestsModule } from './guests/guests.module.js';
import { ReportsModule } from './reports/reports.module.js';
import { ReservationsModule } from './reservations/reservations.module.js';
import { RoomsModule } from './rooms/rooms.module.js';

@Module({
  imports: [
    DatabaseModule,
    AuthModule,
    RoomsModule,
    GuestsModule,
    ReservationsModule,
    ReportsModule,
  ],
  providers: [
    {
      // Checks every request body and rejects fields we did not ask for.
      provide: APP_PIPE,
      useValue: new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        stopAtFirstError: true, // one message per field
      }),
    },
    { provide: APP_FILTER, useClass: DatabaseErrorFilter },
  ],
})
export class AppModule {}
