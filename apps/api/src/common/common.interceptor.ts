import _ from 'lodash';
import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { InjectConnection } from '@nestjs/sequelize';
import { Sequelize } from 'sequelize-typescript';
import { catchError, concatMap } from 'rxjs';

import { ApiRequest } from './common.interface';

@Injectable()
export class DbTransactionInterceptor implements NestInterceptor {
  constructor(@InjectConnection() private readonly sequelize: Sequelize) {}

  async intercept(ctx: ExecutionContext, next: CallHandler) {
    const request = ctx.switchToHttp().getRequest<ApiRequest>();

    const dbTransaction = await this.sequelize.transaction();

    _.set(request, 'db.transaction', dbTransaction);

    return next.handle().pipe(
      catchError(async (err) => {
        await dbTransaction.rollback();

        throw err;
      }),
      // Holds the response until the commit succeeds, unlike an async `tap`.
      concatMap(async (value) => {
        await dbTransaction.commit();

        return value;
      }),
    );
  }
}
