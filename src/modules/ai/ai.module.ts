import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AIService } from './ai.service';
import { ProblemGeneratorService } from './services/problem-generator.service';
import { ProblemCriticService } from './services/problem-critic.service';
import { ProblemOrchestratorService } from './services/problem-orchestrator.service';

@Module({
  imports: [ConfigModule],
  providers: [
    AIService,
    ProblemGeneratorService,
    ProblemCriticService,
    ProblemOrchestratorService,
  ],
  exports: [AIService],
})
export class AIModule {}
