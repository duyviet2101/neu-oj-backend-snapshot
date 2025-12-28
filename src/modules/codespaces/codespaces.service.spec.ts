import { Test, TestingModule } from '@nestjs/testing';
import { CodespacesService } from './codespaces.service';

describe('CodespacesService', () => {
  let service: CodespacesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [CodespacesService],
    }).compile();

    service = module.get<CodespacesService>(CodespacesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
