import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { ChatPromptTemplate } from '@langchain/core/prompts';
import { JsonOutputParser } from '@langchain/core/output_parsers';
import {
  ProgrammingProblem,
  RevisionInput,
} from '../interfaces/ai-generation.interface';
import {
  GENERATOR_SYSTEM_PROMPT,
  GENERATOR_USER_PROMPT,
} from '../prompts/problem-generation.prompts';

@Injectable()
export class ProblemGeneratorService {
  private readonly logger = new Logger(ProblemGeneratorService.name);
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
      temperature: 0.7,
      apiKey,
    });
  }

  private initializePrompt() {
    this.promptTemplate = ChatPromptTemplate.fromMessages([
      ['system', GENERATOR_SYSTEM_PROMPT],
      ['human', '{user_input}'],
    ]);
  }

  async generateFromTopic(topic: string): Promise<ProgrammingProblem> {
    this.logger.log(`Generating problem from topic: ${topic}`);

    const userInput = GENERATOR_USER_PROMPT({ topic });
    const chain = this.promptTemplate
      .pipe(this.llm)
      .pipe(new JsonOutputParser());

    try {
      const result = await chain.invoke({ user_input: userInput });
      this.logger.log('Problem generated successfully');
      return this.validateAndNormalizeProblem(result);
    } catch (error) {
      this.logger.error('Error generating problem', error);
      throw error;
    }
  }

  async reviseFromFeedback(input: RevisionInput): Promise<ProgrammingProblem> {
    this.logger.log(`Revising problem: ${input.originalProblem.name}`);

    const userInput = GENERATOR_USER_PROMPT({
      topic: input.topic,
      oldProblem: JSON.stringify(input.originalProblem, null, 2),
      feedback: input.feedback,
    });

    const chain = this.promptTemplate
      .pipe(this.llm)
      .pipe(new JsonOutputParser());

    try {
      const result = await chain.invoke({ user_input: userInput });
      this.logger.log('Problem revised successfully');
      return this.validateAndNormalizeProblem(result);
    } catch (error) {
      this.logger.error('Error revising problem', error);
      throw error;
    }
  }

  private validateAndNormalizeProblem(data: any): ProgrammingProblem {
    const required = [
      'name',
      'problemStatement',
      'inputFormat',
      'outputFormat',
    ];
    for (const field of required) {
      if (!data[field]) {
        throw new Error(`Missing required field: ${field}`);
      }
    }

    return {
      name: data.name,
      problemStatement: data.problemStatement,
      inputFormat: data.inputFormat,
      outputFormat: data.outputFormat,
      constraints: data.constraints || '',
      note: data.note || '',
      difficulty: this.normalizeDifficulty(data.difficulty),
      tags: Array.isArray(data.tags) ? data.tags : [],
      languages: Array.isArray(data.languages)
        ? data.languages
        : ['cpp', 'java', 'python'],
      multipleFiles: data.multipleFiles || {},
      status: 'draft',
    };
  }

  private normalizeDifficulty(difficulty: string): 'easy' | 'medium' | 'hard' {
    const normalized = difficulty?.toLowerCase();
    if (['easy', 'medium', 'hard'].includes(normalized)) {
      return normalized as 'easy' | 'medium' | 'hard';
    }
    return 'medium';
  }
}
