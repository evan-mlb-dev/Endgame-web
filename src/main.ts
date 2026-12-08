import { bootstrapApplication } from '@angular/platform-browser';
import { inject } from '@vercel/analytics';
import { injectSpeedInsights } from '@vercel/speed-insights';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { environment } from './environments/environment';

const mode = environment.production ? 'production' : 'development';
inject({ mode });
injectSpeedInsights({ debug: !environment.production });

bootstrapApplication(App, appConfig).catch((err) => console.error(err));
