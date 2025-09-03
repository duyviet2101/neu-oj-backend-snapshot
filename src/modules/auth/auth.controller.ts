import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { AuthService } from '@/modules/auth/auth.service';
import { LoginReqDto } from '@/modules/auth/dto/login.req.dto';
import { LoginResDto } from '@/modules/auth/dto/login.res.dto';
import { RegisterReqDto } from '@/modules/auth/dto/register.req.dto';
import { RegisterResDto } from '@/modules/auth/dto/register.res.dto';
import { Public } from '@/decorators/public.decorator';
import { RefreshReqDto } from '@/modules/auth/dto/refresh.req.dto';
import { LoginMSReqDto } from '@/modules/auth/dto/login-ms.req.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('/email/login')
  async login(@Body() userLogin: LoginReqDto): Promise<LoginResDto> {
    return await this.authService.login(userLogin);
  }

  @Public()
  @Post('/email/register')
  async register(
    @Body() userRegister: RegisterReqDto,
  ): Promise<RegisterResDto> {
    return await this.authService.register(userRegister);
  }

  @Public()
  @Post('refresh')
  async refresh(@Body() dto: RefreshReqDto): Promise<RegisterResDto> {
    return await this.authService.refreshToken(dto);
  }

  @Public()
  @Post('/microsoft/login')
  @HttpCode(200)
  async loginMicrosoft(@Body() dto: LoginMSReqDto): Promise<LoginResDto> {
    return await this.authService.loginMicrosoft(dto);
  }
}
