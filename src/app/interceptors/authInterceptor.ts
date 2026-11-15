import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Session } from '@app/models/session';
import { AuthService } from '@app/services/authService';
import { catchError, throwError } from 'rxjs';

function isTokenExpired(token: string): boolean {
  try {
    const payloadBase64 = token.split('.')[1];
    if (!payloadBase64) return true;

    const decodedPayload = JSON.parse(
      atob(payloadBase64.replace(/-/g, '+').replace(/_/g, '/')),
    );

    if (!decodedPayload.exp) return false;

    const currentTime = Math.floor(Date.now() / 1000);
    return decodedPayload.exp < currentTime;
  } catch {
    return true;
  }
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const rawJson = localStorage.getItem('userSession');

  if (rawJson) {
    const session: Session | null = Session.fromRawJson(rawJson);
    const token = session?.token;

    if (token) {
      const authService = inject(AuthService);

      if (isTokenExpired(token)) {
        authService.logout();
        return next(req);
      }

      const authReq = req.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`,
        },
      });
      return next(authReq).pipe(
        catchError((error: unknown) => {
          if (
            error instanceof HttpErrorResponse &&
            (error.status === 401 || error.status === 403)
          ) {
            authService.logout();
          }
          return throwError(() => error);
        }),
      );
    }
  }

  return next(req);
};
