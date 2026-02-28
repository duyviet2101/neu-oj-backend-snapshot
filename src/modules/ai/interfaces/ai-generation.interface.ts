export interface ProgrammingProblem {
  name: string;
  problemStatement: string;
  inputFormat: string;
  outputFormat: string;
  constraints: string;
  note?: string;
  tags?: string[];
}

export interface ProgrammingCritic {
  status: 'Approved' | 'Rejected';
  feedback: string;
}

export interface GenerationState {
  topic: string;
  problem: ProgrammingProblem | null;
  criticResult: ProgrammingCritic | null;
  iteration: number;
}

export interface GenerationConfig {
  maxIterations?: number;
  temperature?: number;
  model?: string;
}

export interface RevisionInput {
  originalProblem: ProgrammingProblem;
  feedback: string;
  topic: string;
}
