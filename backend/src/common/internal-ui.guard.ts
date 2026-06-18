import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class InternalUiGuard implements CanActivate {
  constructor(private readonly configService: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const allowedOrigin = this.configService.get<string>(
      'INTERNAL_UI_ORIGIN',
      'http://localhost:5173',
    );

    const origin = request.headers.origin as string | undefined;
    const referer = request.headers.referer as string | undefined;

    const isAllowedOrigin = origin === allowedOrigin;
    const isAllowedReferer = !!referer && referer.startsWith(allowedOrigin);

    if (!isAllowedOrigin && !isAllowedReferer) {
      throw new ForbiddenException({
        code: 'INTERNAL_UI_ONLY',
        message: 'Write endpoints are restricted to the internal UI.',
      });
    }

    return true;
  }
}
