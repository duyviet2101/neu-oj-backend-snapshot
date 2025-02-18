import { ErrorDetailDto } from '@/common/dto/error-detail.dto';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ErrorDto {
  @ApiProperty()
  timestamp: string;
  @ApiProperty()
  statusCode: number;
  @ApiProperty()
  error: string;
  @ApiPropertyOptional()
  errorCode?: string;
  @ApiProperty()
  message: string;
  @ApiPropertyOptional({ type: ErrorDetailDto, isArray: true })
  details?: ErrorDetailDto[];

  stack?: string;

  trace?: Error | unknown;
}
