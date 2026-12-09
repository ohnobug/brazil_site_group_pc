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
import { serialReadingMiddleware } from './serial-reading';
import { cineJogoraMiddleware } from './cinejogora.com';
import { jogoNovaMiddleware } from './jogonova';
import { cineTelaVivaMiddleware } from './cinetelaviva';
import { brazilPortalsMiddleware } from './brazil-portals';
import { benchmarkSitesMiddleware } from './benchmark-sites';
import { indonesiaCompatibilityMiddleware } from './indonesia-compatibility';
import { indonesiaPortalsMiddleware } from './indonesia-portals';
import { regionPortalsMiddleware } from './region-portals';
import { regionCompatibilityMiddleware } from './region-compatibility';
import { siteContactMiddleware } from './site-contact';

export async function createApp() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { logger: ['error', 'warn'] });
  app.disable('x-powered-by');
  app.useStaticAssets(join(process.cwd(), 'public'), { maxAge: '1h', index: false });
  app.setBaseViewsDir(join(process.cwd(), 'views'));
  app.setViewEngine('ejs');
  app.use((_req: unknown, res: { setHeader: (key: string, value: string) => void }, next: () => void) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Cache-Control', 'no-store');
    next();
  });
  app.use(searchPolicy);
  app.use(siteContactMiddleware(app.get(ContentService)));
  app.use(regionPortalsMiddleware(app.get(ContentService)));
  app.use(regionCompatibilityMiddleware);
  app.use(indonesiaPortalsMiddleware(app.get(ContentService)));
  app.use(indonesiaCompatibilityMiddleware);
  app.use(benchmarkSitesMiddleware(app.get(ContentService)));
  app.use(brazilPortalsMiddleware(app.get(ContentService)));
  app.use(cineTelaVivaMiddleware(app.get(ContentService)));
  app.use(cineJogoraMiddleware(app.get(ContentService)));
  app.use(jogoNovaMiddleware(app.get(ContentService)));
  app.use(serialReadingMiddleware(app.get(ContentService)));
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
