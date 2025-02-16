import { IsString, ValidateIf } from 'class-validator';
import { registerAs } from '@nestjs/config';
import { DatabaseConfig } from '@/database/config/database-config.type';
import validateConfig from '@/utils/validate-config';

class EnvironmentVariablesValidator {
  @ValidateIf((envValues) => envValues.MONGO_URI)
  @IsString()
  MONGO_URI: string;
}

export default registerAs<DatabaseConfig>('database', () => {
  validateConfig(process.env, EnvironmentVariablesValidator);

  return {
    uri: process.env.MONGO_URI,
  };
});
