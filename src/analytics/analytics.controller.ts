import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@Controller('api/analytics')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AnalyticsController {
  constructor(private readonly service: AnalyticsService) {}

  @Get('summary')
  @Roles('ADMIN_FISCAL', 'AGENT_FISCAL', 'ENTREPRISE')
  summary(@Query('period') period?: string) {
    return this.service.summary(period);
  }

  @Get('monthly')
  @Roles('ADMIN_FISCAL', 'AGENT_FISCAL', 'ENTREPRISE')
  monthly(@Query('months') months?: string) {
    return this.service.monthly(Number(months || 6));
  }

  @Get('sector')
  @Roles('ADMIN_FISCAL', 'AGENT_FISCAL', 'ENTREPRISE')
  sector() {
    return this.service.sector();
  }

  @Get('tax-compliance')
  @Roles('ADMIN_FISCAL', 'AGENT_FISCAL', 'ENTREPRISE')
  taxCompliance() {
    return this.service.taxCompliance();
  }

  @Get('cashflow')
  @Roles('ADMIN_FISCAL', 'AGENT_FISCAL', 'ENTREPRISE')
  cashflow(@Query('weeks') weeks?: string) {
    return this.service.cashflow(Number(weeks || 4));
  }

  @Get('top-enterprises')
  @Roles('ADMIN_FISCAL', 'AGENT_FISCAL', 'ENTREPRISE')
  topEnterprises() {
    return this.service.topEnterprises();
  }

  @Get('alerts')
  @Roles('ADMIN_FISCAL', 'AGENT_FISCAL', 'ENTREPRISE')
  alerts() {
    return this.service.alerts();
  }
}
