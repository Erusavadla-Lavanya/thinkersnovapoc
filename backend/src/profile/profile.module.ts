import { Module } from '@nestjs/common';
import { ProfileController } from './profile.controller';
import { ProfileService } from './profile.service';
import { SensitiveDataController } from './sensitive-data.controller';
import { SensitiveDataService } from './sensitive-data.service';

@Module({
  controllers: [ProfileController, SensitiveDataController],
  providers: [ProfileService, SensitiveDataService],
})
export class ProfileModule {}
