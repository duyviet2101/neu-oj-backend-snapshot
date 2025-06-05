import { Test, TestingModule } from '@nestjs/testing';
import { AdministratorProblemsService } from './administrator-problems.service';

describe('AdministratorProblemsService', () => {
  let service: AdministratorProblemsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [AdministratorProblemsService],
    }).compile();

    service = module.get<AdministratorProblemsService>(
      AdministratorProblemsService,
    );
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
