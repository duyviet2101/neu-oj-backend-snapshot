import { Controller, Get } from '@nestjs/common';
import { StatisticsService } from '@/modules/statistics/statistics.service';

@Controller('statistics')
export class StatisticsController {
  constructor(private readonly statisticsService: StatisticsService) {}

  @Get()
  getStatistics() {
    return this.statisticsService.getStatistics();
  }
}
