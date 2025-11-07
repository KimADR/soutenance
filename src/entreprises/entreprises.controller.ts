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
import { EntreprisesService } from './entreprises.service';
import {
  CreateEntrepriseDto,
  UpdateEntrepriseDto,
} from './dto/create-entreprise.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@Controller('api/entreprises')
@UseGuards(JwtAuthGuard, RolesGuard)
export class EntreprisesController {
  constructor(private readonly service: EntreprisesService) {}

  @Get()
  @Roles('ADMIN_FISCAL', 'AGENT_FISCAL', 'ENTREPRISE')
  findAll() {
    return this.service.findAll();
  }

  @Post()
  @Roles('ADMIN_FISCAL')
  create(@Body() dto: CreateEntrepriseDto) {
    return this.service.create(dto);
  }

  @Get(':id')
  @Roles('ADMIN_FISCAL', 'AGENT_FISCAL', 'ENTREPRISE')
  findOne(@Param('id') id: string) {
    return this.service.findOne(Number(id));
  }

  @Put(':id')
  @Roles('ADMIN_FISCAL')
  update(@Param('id') id: string, @Body() dto: UpdateEntrepriseDto) {
    return this.service.update(Number(id), dto);
  }

  @Delete(':id')
  @Roles('ADMIN_FISCAL')
  async remove(@Param('id') id: string) {
    await this.service.remove(Number(id));
    return { ok: true };
  }
}
