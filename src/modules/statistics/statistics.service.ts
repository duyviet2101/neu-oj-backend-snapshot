import { Injectable } from '@nestjs/common';
import { catchError, firstValueFrom } from 'rxjs';
import { HttpService } from '@nestjs/axios';

@Injectable()
export class StatisticsService {
  constructor(private readonly httpService: HttpService) {}

  async makeJudgeApiCall(
    endpoint: string,
    method: 'get' | 'post',
    data?: any,
    config?: any,
    timeout: number = 600000,
  ): Promise<any> {
    try {
      let response;

      const requestConfig = {
        ...config,
        timeout,
      };

      if (method === 'get') {
        response = await firstValueFrom(
          this.httpService.get(endpoint, requestConfig).pipe(
            catchError((error) => {
              throw error;
            }),
          ),
        );
      } else {
        response = await firstValueFrom(
          this.httpService.post(endpoint, data, requestConfig).pipe(
            catchError((error) => {
              throw error;
            }),
          ),
        );
      }
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  async getStatistics(): Promise<any> {
    const res = await this.makeJudgeApiCall('/statistics', 'get');

    res.languages = res.languages.filter((lang) => !!lang?.language?.name);

    return res;
  }
}
