import { Controller, Post, Get, Body, Query, Param } from '@nestjs/common';
import { ScreeningsService } from './screenings.service';
import { CreateScreeningDto } from './dto/create-screening.dto';
import { ListScreeningsQueryDto } from './dto/list-screenings-query.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { UserDocument } from '../users/schemas/user.schema';

@Controller('screenings')
export class ScreeningsController {
  constructor(private readonly screeningsService: ScreeningsService) {}

  @Post()
  async create(
    @CurrentUser() user: UserDocument,
    @Body() dto: CreateScreeningDto,
  ) {
    return this.screeningsService.create(
      user._id.toString(),
      dto,
      user,
    );
  }

  @Get('trends')
  async getTrends(@CurrentUser() user: UserDocument) {
    return this.screeningsService.getTrends(user._id.toString());
  }

  @Get()
  async findAll(
    @CurrentUser() user: UserDocument,
    @Query() query: ListScreeningsQueryDto,
  ) {
    return this.screeningsService.findAllByUser(
      user._id.toString(),
      query.offset ?? 0,
      query.limit ?? 20,
    );
  }

  @Get(':id')
  async findOne(
    @CurrentUser() user: UserDocument,
    @Param('id') id: string,
  ) {
    return this.screeningsService.findById(id, user._id.toString());
  }
}
