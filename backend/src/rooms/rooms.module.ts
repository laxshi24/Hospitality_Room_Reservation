import { Module } from '@nestjs/common';
import { RoomTypesController } from './room-types.controller.js';
import { RoomsController } from './rooms.controller.js';

@Module({ controllers: [RoomTypesController, RoomsController] })
export class RoomsModule {}
