export enum ErrorCode {
  // Common Validation
  V000 = 'validation_error',

  // Validation
  V001 = 'user_validation_is_empty',
  V002 = 'user_validation_is_invalid',

  // Error
  E001 = 'user_error_username_or_email_exists',
  E002 = 'user_error_not_found',
  E003 = 'user_error_email_exists',
}
