import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { ErrorHandlerMiddleware } from './middlewares/ErrorHandlerMiddleware.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api');
  app.enableCors({
    origin: true,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: false,
      transform: true,
    }),
  );
  app.useGlobalFilters(new ErrorHandlerMiddleware());
  const httpAdapter = app.getHttpAdapter();
  httpAdapter.get('/favicon.ico', (_req: unknown, res: { status: (code: number) => { end: () => void } }) => {
    res.status(204).end();
  });
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
