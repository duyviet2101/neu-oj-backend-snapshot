import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { ChatPromptTemplate } from '@langchain/core/prompts';
import { JsonOutputParser } from '@langchain/core/output_parsers';
import {
  ProgrammingProblem,
  ProgrammingCritic,
} from '../interfaces/ai-generation.interface';
import { CRITIC_SYSTEM_PROMPT } from '../prompts/problem-generation.prompts';

@Injectable()
export class ProblemCriticService {
  private readonly logger = new Logger(ProblemCriticService.name);
  private llm: ChatGoogleGenerativeAI;
  private promptTemplate: ChatPromptTemplate;

  constructor(private configService: ConfigService) {
    this.initializeLLM();
    this.initializePrompt();
  }

  private initializeLLM() {
    const apiKey = this.configService.get<string>('GOOGLE_API_KEY');
    if (!apiKey) {
      throw new Error('GOOGLE_API_KEY is not configured');
    }

    this.llm = new ChatGoogleGenerativeAI({
      model: 'gemini-3-flash-preview',
      temperature: 0,
      apiKey,
    });
  }

  private initializePrompt() {
    this.promptTemplate = ChatPromptTemplate.fromMessages([
      ['system', CRITIC_SYSTEM_PROMPT],
      ['human', '{problem_text}'],
    ]);
  }

  async reviewProblem(problem: ProgrammingProblem): Promise<ProgrammingCritic> {
    this.logger.log(`Reviewing problem: ${problem.name}`);

    const problemText = JSON.stringify(problem, null, 2);
    const chain = this.promptTemplate
      .pipe(this.llm)
      .pipe(new JsonOutputParser());

    try {
      const result = await chain.invoke({ problem_text: problemText });
      const criticResult = this.validateCriticResult(result);
      this.logger.log(`Review completed: ${criticResult.status}`);
      return criticResult;
    } catch (error) {
      this.logger.error('Error reviewing problem', error);
      throw error;
    }
  }

  private validateCriticResult(data: any): ProgrammingCritic {
    if (!data.status || !['Approved', 'Rejected'].includes(data.status)) {
      throw new Error('Invalid critic status');
    }

    return {
      status: data.status as 'Approved' | 'Rejected',
      feedback: data.feedback || '',
    };
  }
}
