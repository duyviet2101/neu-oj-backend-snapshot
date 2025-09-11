import { Injectable, InternalServerErrorException } from '@nestjs/common';
import * as Minio from 'minio';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class FilesService {
  private minioClient: Minio.Client;
  private bucketName = 'neuoj';

  constructor(private readonly configService: ConfigService) {
    this.minioClient = new Minio.Client({
      endPoint: this.configService.get<string>('app.minioEndpoint'),
      port: this.configService.get<number>('app.minioPort'),
      useSSL: false,
      accessKey: this.configService.get<string>('app.minioAccessKey'),
      secretKey: this.configService.get<string>('app.minioSecretKey'),
    });
  }

  async uploadFile(file: Express.Multer.File) {
    try {
      const fileName = `${Date.now()}-${file.originalname}`;
      await this.minioClient.putObject(
        this.bucketName,
        fileName,
        file.buffer,
        file.size,
      );
      return {
        url: await this.getFileUrl(fileName),
      };
    } catch (error) {
      console.error('Error uploading file to MinIO:', error);
      throw new InternalServerErrorException('Failed to upload file');
    }
  }

  async getFileUrl(fileName: string): Promise<string> {
    return `${this.configService.get<string>(`app.minioPublicUrl`)}/${this.bucketName}/${fileName}`;
  }

  // Đặt bucket policy thành public (chạy 1 lần khi setup)
  async setupPublicBucket() {
    const policy = {
      Version: '2012-10-17',
      Statement: [
        {
          Effect: 'Allow',
          Principal: { AWS: ['*'] },
          Action: ['s3:GetObject'],
          Resource: [`arn:aws:s3:::${this.bucketName}/*`],
        },
      ],
    };

    await this.minioClient.setBucketPolicy(
      this.bucketName,
      JSON.stringify(policy),
    );
  }
}
