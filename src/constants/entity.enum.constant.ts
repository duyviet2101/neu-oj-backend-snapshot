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

export enum ExamineeAccessModeEnum {
  FREE_ACCESS = 'free_access',
  RESTRICTED_ACCESS = 'restricted_access',
}

export enum StatusSubmissionEnum {
  InQueue = 1,
  Processing = 2,
  Accepted = 3,
  WrongAnswer = 4,
  Error = 5,
}

export enum StatusTestCaseSubmissionEnum {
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

export enum LoginTypeEnum {
  EMAIL = 'email',
  MICROSOFT = 'microsoft',
}

export enum TypeTestCaseSubmission {
  DEFAULT = 'default',
  CUSTOM_INPUT = 'custom_input',
  DEFINED = 'defined',
}

export enum ActionTypeEnum {
  TAB_SWITCH = 'tab_switch',
  EXIT_FULLSCREEN = 'exit_fullscreen',
  WINDOW_SWITCH = 'window_switch',
  PAGE_NAVIGATION = 'page_navigation',
}

export enum ReportCategoryEnum {
  UI_BUG = 'ui-bug',
  FUNCTIONALITY = 'functionality',
  PERFORMANCE = 'performance',
  SECURITY = 'security',
  DATA_ERROR = 'data-error',
  LOGIN_ISSUE = 'login-issue',
  SUBMISSION_ERROR = 'submission-error',
  CONTEST_ISSUE = 'contest-issue',
  MOBILE_ISSUE = 'mobile-issue',
  OTHER = 'other',
}

export enum ReportPriorityEnum {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical',
}

export enum ReportStatusEnum {
  PENDING = 'pending',
  IN_PROGRESS = 'in_progress',
  RESOLVED = 'resolved',
  CLOSED = 'closed',
  REJECTED = 'rejected',
}

export enum ProblemDifficultyEnum {
  EASY = 'easy',
  MEDIUM = 'medium',
  HARD = 'hard',
}

export enum StatusCodespaceEnum {
  PRIVATE = 'private',
  PUBLIC = 'public',
  PUBLIC_WITH_PASSWORD = 'public_with_password',
}

export enum RoleShareCodespaceEnum {
  OWNER = 'owner',
  EDITOR = 'editor',
  VIEWER = 'viewer',
}

export const AdminList = [
  '68b906f6d4906bc71f3fca52',
  '68420b3230ecc92739868536',
  '6821be1d43c18d97821b9f2a',
  '68269f03dc450f521fd3c819',
];
