import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'node:path';
import { AppModule } from './web.module';
import { registerJogosRadar } from './jogos-radar';
import { centralGiroMiddleware } from './central-giro';
import { ContentService } from './content.service';
import { farolSlotsMiddleware } from './farol-slots';
import { rotaJogosMiddleware } from './rota-jogos';
import { universoGiroMiddleware } from './universo-giro';
import { mapaSlotsMiddleware } from './mapa-slots';
import { searchPolicy } from './seo';
import { exploraGifsMiddleware } from './explora-gifs';
import { localAssetPath, marketFor, safeAdvertisementHref } from './market';

export async function createApp() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { logger: ['error', 'warn'] });
  app.disable('x-powered-by');
  app.useStaticAssets(join(process.cwd(), 'public'), { maxAge: '1h', index: false });
  app.setBaseViewsDir(join(process.cwd(), 'views'));
  app.setViewEngine('ejs');
  app.getHttpAdapter().getInstance().locals.marketFor = marketFor;
  app.getHttpAdapter().getInstance().locals.safeAdvertisementHref = safeAdvertisementHref;
  app.getHttpAdapter().getInstance().locals.localAssetPath = localAssetPath;
  app.getHttpAdapter().getInstance().locals.fallbackImage = '/images/editorial-fallback.svg';
  app.use((_req: unknown, res: { setHeader: (key: string, value: string) => void }, next: () => void) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Cache-Control', 'no-store');
    next();
  });
  app.use(searchPolicy);
  app.use(exploraGifsMiddleware(app.get(ContentService)));
  registerJogosRadar(app);
  app.use(centralGiroMiddleware(app.get(ContentService)));
  app.use(farolSlotsMiddleware(app.get(ContentService)));
  app.use(rotaJogosMiddleware(app.get(ContentService)));
  app.use(universoGiroMiddleware(app.get(ContentService)));
  app.use(mapaSlotsMiddleware(app.get(ContentService)));
  await app.init();
  return app;
}

if (require.main === module) {
  createApp().then(app => app.listen(Number(process.env.PORT || process.env.NITRO_PORT || 3000), process.env.HOST || process.env.NITRO_HOST || '127.0.0.1'));
}
