export interface AIProblemResponse {
  name: string;
  problemStatement: string;
  inputFormat: string;
  outputFormat: string;
  constraints: string;
  note?: string;
}

export interface AIGenerateProblemResDto {
  slug: string;
  _id: string;
  name: string;
  difficulty: string;
}
