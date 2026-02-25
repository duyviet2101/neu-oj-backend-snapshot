import { Injectable, Logger } from '@nestjs/common';
import { ProblemGeneratorService } from './problem-generator.service';
import { ProblemCriticService } from './problem-critic.service';
import {
  ProgrammingProblem,
  GenerationState,
  GenerationConfig,
} from '../interfaces/ai-generation.interface';

@Injectable()
export class ProblemOrchestratorService {
  private readonly logger = new Logger(ProblemOrchestratorService.name);

  constructor(
    private generatorService: ProblemGeneratorService,
    private criticService: ProblemCriticService,
  ) {}

  async generateProblemWithRefinement(
    topic: string,
    config: GenerationConfig = {},
  ): Promise<ProgrammingProblem> {
    const maxIterations = config.maxIterations || 3;

    const state: GenerationState = {
      topic,
      problem: null,
      criticResult: null,
      iteration: 0,
    };

    this.logger.log(`Starting problem generation for topic: ${topic}`);

    while (state.iteration < maxIterations) {
      state.iteration++;
      this.logger.log(`Iteration ${state.iteration}/${maxIterations}`);

      if (state.criticResult === null) {
        state.problem = await this.generatorService.generateFromTopic(topic);
      } else {
        state.problem = await this.generatorService.reviseFromFeedback({
          originalProblem: state.problem!,
          feedback: state.criticResult.feedback,
          topic,
        });
      }

      this.logger.log('--- Generated Problem ---');
      this.logger.log(JSON.stringify(state.problem, null, 2));

      state.criticResult = await this.criticService.reviewProblem(
        state.problem,
      );

      this.logger.log('--- Critic Feedback ---');
      this.logger.log(`Status: ${state.criticResult.status}`);
      this.logger.log(`Feedback: ${state.criticResult.feedback}`);

      if (state.criticResult.status === 'Approved') {
        this.logger.log('Problem approved! Ending refinement loop.');
        break;
      }

      this.logger.log('Problem rejected. Revising...');
    }

    if (state.criticResult?.status !== 'Approved') {
      this.logger.warn('Max iterations reached without approval');
    }

    return state.problem!;
  }

  /**
   * Generate Problem đơn giản (không có refinement loop)
   * Dùng khi muốn nhanh hoặc đã có feedback manual
   */
  async generateProblemSimple(topic: string): Promise<ProgrammingProblem> {
    return this.generatorService.generateFromTopic(topic);
  }

  /**
   * Review Problem manually
   * TÁI SỬ DỤNG cho chức năng "AI Review existing problem"
   */
  async reviewExistingProblem(problem: ProgrammingProblem) {
    return this.criticService.reviewProblem(problem);
  }
}
