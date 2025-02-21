export enum ErrorCode {
  // Common Validation
  V000 = 'validation_error',

  // Validation
  V001 = 'user_validation_is_empty',
  V002 = 'user_validation_is_invalid',

  PROBLEM_NOT_FOUND = 'problem_not_found',
  PROBLEM_ALREADY_EXISTS = 'problem_already_exists',

  // Error
  E001 = 'user_error_username_or_email_exists',
  E002 = 'user_error_not_found',
  E003 = 'user_error_email_exists',
}
