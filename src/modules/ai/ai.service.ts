import { Injectable } from '@nestjs/common';
import { ProblemOrchestratorService } from './services/problem-orchestrator.service';
import {
  ProgrammingProblem,
  GenerationConfig,
} from './interfaces/ai-generation.interface';
import { ProblemGeneratorService } from './services/problem-generator.service';

/**
 * Main AI Service - Entry point cho tất cả AI operations
 * Export các methods để Problem Module sử dụng
 */
@Injectable()
export class AIService {
  constructor(
    private readonly orchestrator: ProblemOrchestratorService,
    private readonly problemGeneratorService: ProblemGeneratorService,
  ) {}

  async generateProblem(
    topic: string,
    config?: GenerationConfig,
  ): Promise<ProgrammingProblem> {
    return this.orchestrator.generateProblemWithRefinement(topic, config);
  }

  async refineProblem(input: {
    currentProblem: string;
    conversationHistory: { role: string; content: string }[];
    prompt: string;
  }): Promise<ProgrammingProblem> {
    // Dùng lại reviseFromFeedback có sẵn
    return this.problemGeneratorService.reviseFromFeedback({
      originalProblem: JSON.parse(input.currentProblem),
      feedback: input.prompt,
      topic: input.prompt,
    });
  }
}
