import { Controller, Get, Put, Body } from '@nestjs/common';
import { UsersService } from './users.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UpdateAshaWorkerDto } from './dto/update-asha-worker.dto';
import { UpdateEmergencyContactDto } from './dto/update-emergency-contact.dto';
import type { UserDocument } from './schemas/user.schema';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  async getProfile(@CurrentUser() user: UserDocument) {
    return this.usersService.findById(user._id.toString());
  }

  @Put('me')
  async updateProfile(
    @CurrentUser() user: UserDocument,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.usersService.updateProfile(user._id.toString(), dto);
  }

  @Put('me/asha-worker')
  async updateAshaWorker(
    @CurrentUser() user: UserDocument,
    @Body() dto: UpdateAshaWorkerDto,
  ) {
    return this.usersService.updateAshaWorker(user._id.toString(), dto);
  }

  @Put('me/emergency-contact')
  async updateEmergencyContact(
    @CurrentUser() user: UserDocument,
    @Body() dto: UpdateEmergencyContactDto,
  ) {
    return this.usersService.updateEmergencyContact(user._id.toString(), dto);
  }
}
