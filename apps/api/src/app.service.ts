import { ListProductsQuery } from '@acme/shared';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHello() {
    const listProductsQuery: ListProductsQuery = {
      limit: 1,
      page: 1,
      sort: 'createdAt',
      search: '',
    };

    return listProductsQuery;
  }
}
