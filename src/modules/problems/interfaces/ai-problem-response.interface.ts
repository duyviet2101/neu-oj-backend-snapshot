export interface AIProblemResponse {
  name: string;
  problemStatement: string;
  inputFormat: string;
  outputFormat: string;
  constraints: string;
  note?: string;

  difficulty: 'easy' | 'medium' | 'hard';

  tags?: string[];
  languages?: string[];
}
