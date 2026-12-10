import { Body, Controller, Get, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ZodValidationPipe } from '../../../shared/pipes/zod-validation.pipe';
import { AuthenticatedUser } from '../../../shared/security/authenticated-user.interface';
import { CurrentUser } from '../../../shared/security/decorators/current-user.decorator';
import { Public } from '../../../shared/security/decorators/public.decorator';
import { AuthService } from '../../application/use-cases/auth.service';
import {
  ForgotPasswordDto,
  forgotPasswordSchema,
  LoginDto,
  loginSchema,
  RefreshTokenDto,
  refreshTokenSchema,
  RegisterDto,
  registerSchema,
  ResetPasswordDto,
  resetPasswordSchema,
  SecurityQuestionDto,
  securityQuestionSchema,
} from './dto/auth.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body(new ZodValidationPipe(loginSchema)) dto: LoginDto) {
    return this.authService.login(dto.email, dto.password);
  }

  @Public()
  @Post('register')
  register(@Body(new ZodValidationPipe(registerSchema)) dto: RegisterDto) {
    return this.authService.register(
      dto.email,
      dto.password,
      dto.securityQuestion,
      dto.securityAnswer,
    );
  }

  @Public()
  @Post('security-question')
  @HttpCode(HttpStatus.OK)
  getSecurityQuestion(
    @Body(new ZodValidationPipe(securityQuestionSchema)) dto: SecurityQuestionDto,
  ) {
    return this.authService.getSecurityQuestion(dto.email);
  }

  @Public()
  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  forgotPassword(@Body(new ZodValidationPipe(forgotPasswordSchema)) dto: ForgotPasswordDto) {
    return this.authService.forgotPassword(dto.email, dto.securityAnswer);
  }

  @Public()
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  resetPassword(@Body(new ZodValidationPipe(resetPasswordSchema)) dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto.token, dto.newPassword);
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  refresh(@Body(new ZodValidationPipe(refreshTokenSchema)) dto: RefreshTokenDto) {
    return this.authService.refresh(dto.refreshToken);
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(@CurrentUser() user: AuthenticatedUser): Promise<void> {
    await this.authService.logout(user.userId);
  }

  @Get('me')
  me(@CurrentUser() user: AuthenticatedUser) {
    return this.authService.getProfile(user.userId);
  }
}
