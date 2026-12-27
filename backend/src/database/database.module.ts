import { Global, Inject, Module, OnApplicationShutdown } from '@nestjs/common';
import pg from 'pg';
import { env } from '../env.js';

// Keep DATE columns as 'YYYY-MM-DD' text. By default pg turns them into
// JavaScript Date objects, which can move a day because of the timezone.
pg.types.setTypeParser(pg.types.builtins.DATE, (value) => value);

@Global()
@Module({
  providers: [
    {
      provide: pg.Pool,
      useFactory: () =>
        new pg.Pool({
          host: env('DB_HOST'),
          port: Number(env('DB_PORT')),
          user: env('POSTGRES_USER'),
          password: env('POSTGRES_PASSWORD'),
          database: env('POSTGRES_DB'),
        }),
    },
  ],
  exports: [pg.Pool],
})
export class DatabaseModule implements OnApplicationShutdown {
  constructor(@Inject(pg.Pool) private readonly pool: pg.Pool) {}

  async onApplicationShutdown() {
    await this.pool.end();
  }
}
