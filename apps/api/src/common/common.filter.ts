import _ from 'lodash';
import { HttpAdapterHost } from '@nestjs/core';
import {
  Logger,
  Catch,
  ExceptionFilter as NestExceptionFilter,
  ArgumentsHost,
  HttpStatus,
  HttpException,
} from '@nestjs/common';
import { FastifyAdapter } from '@nestjs/platform-fastify';
import { UniqueConstraintError } from 'sequelize';
import { isString } from 'tipe-apa';

import { CommonService } from './common.service';

@Catch()
export class ExceptionFilter implements NestExceptionFilter<
  HttpException | Error
> {
  private readonly logger = new Logger(ExceptionFilter.name);

  constructor(
    private readonly httpAdapterHost: HttpAdapterHost<FastifyAdapter>,
    private readonly commonService: CommonService,
  ) {}

  public catch(exception: HttpException | Error, host: ArgumentsHost) {
    const httpHost = host.switchToHttp();
    const { httpAdapter } = this.httpAdapterHost;

    let errStatus: HttpStatus = _.defaultTo(
      _.get(exception, 'status'),
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
    let errData: string | object = _.defaultTo(
      _.get(exception, 'data'),
      'Oops! Something unexpected occurred.',
    );

    if (exception instanceof HttpException) {
      errStatus = exception.getStatus();
      errData = _.get(
        _.omit(exception.getResponse() as object, ['statusCode', 'error']),
        'message',
        exception.message,
      );
    } else if (exception instanceof UniqueConstraintError) {
      const fields = _.keys(exception.fields).map(_.lowerCase).join(', ');

      errStatus = HttpStatus.UNPROCESSABLE_ENTITY;
      errData = `${_.upperFirst(fields)} already exists!`;
    } else {
      this.logger.error(exception.message, exception.stack, exception.name);
    }

    if (isString(errData)) {
      errData = {
        message: errData,
      };
    }

    return httpAdapter.reply(
      httpHost.getResponse(),
      this.commonService.successTimestamp({
        success: false,
        data: errData,
      }),
      errStatus,
    );
  }
}
