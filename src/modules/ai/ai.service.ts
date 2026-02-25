import { Injectable } from '@nestjs/common';
import { ProblemOrchestratorService } from './services/problem-orchestrator.service';
import { ProblemGeneratorService } from './services/problem-generator.service';
import { ProblemCriticService } from './services/problem-critic.service';
import {
  ProgrammingProblem,
  GenerationConfig,
  RevisionInput,
} from './interfaces/ai-generation.interface';

/**
 * Main AI Service - Entry point cho tất cả AI operations
 * Export các methods để Problem Module sử dụng
 */
@Injectable()
export class AIService {
  constructor(private readonly orchestrator: ProblemOrchestratorService) {}

  async generateProblem(
    topic: string,
    config?: GenerationConfig,
  ): Promise<ProgrammingProblem> {
    return this.orchestrator.generateProblemWithRefinement(topic, config);
  }
}
