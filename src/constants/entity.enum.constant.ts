export enum LanguageEnum {
  JAVA = 'java',
  PYTHON = 'python',
  C = 'c',
  CPP = 'cpp',
  R = 'r',
}

export enum RoleShareProblemEnum {
  VIEW = 'view',
  EDIT = 'edit',
}

export enum StatusProblemEnum {
  DRAFT = 'draft',
  PUBLIC = 'public',
  PRIVATE = 'private',
}

export enum StatusContestEnum {
  DRAFT = 'draft',
  PUBLIC = 'public',
  PRIVATE = 'private',
  PUBLIC_WITH_PASSWORD = 'public_with_password',
}

export enum RoleShareContestEnum {
  VIEW = 'view',
  EDIT = 'edit',
}

export enum StatusTestCaseSubmissionEnum {
  PENDING = 'pending',
  PASS = 'pass',
  FAIL = 'fail',
}

export enum StatusSubmissionEnum {
  IN_QUEUE = 'in_queue',
  PROCESSING = 'processing',
  ACCEPTED = 'accepted',
  WRONG_ANSWER = 'wrong_answer',
  TIME_LIMIT_EXCEEDED = 'time_limit_exceeded',
  COMPILATION_ERROR = 'compilation_error',
  RUNTIME_ERROR_SIGSEGV = 'runtime_error_sigsegv',
  RUNTIME_ERROR_SIGXFSZ = 'runtime_error_sigxfsz',
  RUNTIME_ERROR_SIGFPE = 'runtime_error_sigfpe',
  RUNTIME_ERROR_SIGABRT = 'runtime_error_sigabrt',
  RUNTIME_ERROR_NZEC = 'runtime_error_nzec',
  RUNTIME_ERROR_OTHER = 'runtime_error_other',
  INTERNAL_ERROR = 'internal_error',
  EXEC_FORMAT_ERROR = 'exec_format_error',
}

export enum ReasonTestCaseSubmissionEnum {
  InQueue = 1,
  Processing = 2,
  Accepted = 3,
  WrongAnswer = 4,
  TimeLimitExceeded = 5,
  CompilationError = 6,
  RuntimeError_SIGSEGV = 7,
  RuntimeError_SIGXFSZ = 8,
  RuntimeError_SIGFPE = 9,
  RuntimeError_SIGABRT = 10,
  RuntimeError_NZEC = 11,
  RuntimeError_Other = 12,
  InternalError = 13,
  ExecFormatError = 14,
}

export enum AccountStatusEnum {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
}
