import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { CreateUserDto, UpdateUserDto } from './dto/create-user.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@Controller('api/users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(private readonly service: UsersService) {}

  @Get()
  @Roles('ADMIN_FISCAL')
  list() {
    return this.service.list();
  }

  @Post()
  @Roles('ADMIN_FISCAL')
  create(@Body() dto: CreateUserDto) {
    return this.service.create(dto);
  }

  @Get(':id')
  @Roles('ADMIN_FISCAL')
  get(@Param('id') id: string) {
    return this.service.get(Number(id));
  }

  @Put(':id')
  @Roles('ADMIN_FISCAL')
  update(@Param('id') id: string, @Body() dto: UpdateUserDto) {
    return this.service.update(Number(id), dto);
  }

  @Delete(':id')
  @Roles('ADMIN_FISCAL')
  async remove(@Param('id') id: string) {
    await this.service.remove(Number(id));
    return { ok: true };
  }
}
