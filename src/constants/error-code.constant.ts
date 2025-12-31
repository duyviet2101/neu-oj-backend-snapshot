export enum ErrorCode {
  // Common Validation
  V000 = 'validation_error',

  // Validation
  V001 = 'user_validation_is_empty',
  V002 = 'user_validation_is_invalid',

  PROBLEM_NOT_FOUND = 'problem_not_found',
  PROBLEM_USED_IN_CONTEST = 'problem_used_in_contest',

  TEST_CASE_NOT_FOUND = 'test_case_not_found',

  CONTEST_NOT_FOUND = 'contest_not_found',
  PROBLEM_ALREADY_ADDED = 'problem_already_added',

  SUBMISSION_NOT_FOUND = 'submission_not_found',

  USER_ALREADY_SHARED = 'user_already_shared',
  CANNOT_REMOVE_OWNER = 'cannot_remove_owner',

  TAG_ALREADY_EXISTS = 'tag_already_exists',
  TAG_NOT_FOUND = 'tag_not_found',
  TAG_IN_USE_CANNOT_DELETE = 'tag_in_use_cannot_delete',

  CODESPACE_NOT_FOUND = 'codespace_not_found',
  // Error
  E001 = 'user_error_username_or_email_exists',
  E002 = 'user_error_not_found',
  E003 = 'user_error_email_exists',

  // Session
  SESSION_INVALIDATED = 'session_invalidated_by_new_login',
  SESSION_EXPIRED = 'session_expired_or_invalid',
}
